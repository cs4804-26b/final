(() => {
    const colors = { Yes: '#287653', Maybe: '#8a5b00', No: '#687784' };
    const votes = ['Yes', 'Maybe', 'No'];
    const $ = id => document.getElementById(id);
    const fmt = n => Number(n).toLocaleString('en-US');
    const pct = (n, d) => d ? `${(100 * n / d).toFixed(1)}%` : '0%';
    const source = window.WILDLIFE_DATA;

    if (!source || !Array.isArray(source.records)) {
        $('analysis-count').textContent = 'Could not load data/listings.js.';
        return;
    }

    const allRecords = source.records;

    function broadGroup(r) {
        const c = (r.class || '').toLowerCase();
        if (c === 'aves') return 'Birds';
        if (c === 'mammalia') return 'Mammals';
        if (c === 'reptilia') return 'Reptiles';
        if (c === 'actinopteri' || c === 'elasmobranchii') return 'Fish';
        if (c === 'cephalopoda') return 'Aquatic invertebrates';

        const t = (r.productType || '').toLowerCase();
        if (/\bbird|avian\b/.test(t)) return 'Birds';
        if (/\bmammal\b/.test(t)) return 'Mammals';
        if (/\breptile|turtle|snake|lizard\b/.test(t)) return 'Reptiles';
        if (/\bfish|shark\b/.test(t)) return 'Fish';
        if (/\bmollusk|mollusc|crustacean|cephalopod|invertebrate\b/.test(t)) {
            return 'Aquatic invertebrates';
        }
        if (/non-wildlife product|toy|accessory/.test(t)) return 'Animal-related products';
        return 'Other / unclear';
    }

    const groups = [
        'Birds',
        'Mammals',
        'Reptiles',
        'Fish',
        'Aquatic invertebrates',
        'Animal-related products',
        'Other / unclear'
    ];

    const refLabels = {
      'Unresolved name': 'Incomplete or unclear name',
      'No exact match': 'No exact CITES match',
      'Missing name': 'No scientific name provided'
    };
    const refLabel = value => refLabels[value] || value;
    function fillSelect(id, values, firstLabel) {
        const select = $(id);
        values.forEach(value => {
            const option = document.createElement('option');
            option.value = value;
            option.textContent = id === 'filter-ref' ? refLabel(value) : value;
            select.append(option);
        });
    }

    fillSelect('filter-group', groups);
    const refs = [...new Set(allRecords.map(r => r.ref).filter(Boolean))].sort();
    fillSelect('filter-ref', refs);

    let records = allRecords.slice();

    let districtFeatures = [];

    function locationKey(value) {
        return String(value || '')
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/\b(kabupaten administrasi|kota administrasi|kabupaten|kotamadya|kota|kab\.?)\b/g, '')
            .replace(/[.,]/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
    }

    function prepareFeaturesForD3v3(geojson) {
        const features = geojson.features || [];

        features.forEach(feature => {
            const geometry = feature.geometry;
            if (!geometry) return;

            let polygons = [];

            if (geometry.type === 'Polygon') {
                polygons = [geometry.coordinates];
            } else if (geometry.type === 'MultiPolygon') {
                polygons = geometry.coordinates;
            }

            polygons.forEach(polygon => {
                polygon.forEach(ring => ring.reverse());
            });
        });

        return features;
    }

    function svg(id, width, height, title) {
        const root = d3.select(`#${id}`);
        root.selectAll('*').remove();
        return root.append('svg')
            .attr('width', width)
            .attr('height', height)
            .attr('viewBox', `0 0 ${width} ${height}`)
            .attr('role', 'img')
            .attr('aria-label', title);
    }

    function addLegend(containerId) {
        const container = $(containerId);
        container.replaceChildren();
        votes.forEach(vote => {
            const item = document.createElement('span');
            item.className = 'analysis-legend-item';
            const swatch = document.createElement('i');
            swatch.style.backgroundColor = colors[vote];
            item.append(swatch, document.createTextNode(vote));
            container.append(item);
        });
    }

    function stackedBars(id, data, title) {
        const width = 960;
        const left = 225;
        const plotWidth = 680;
        const top = 42;
        const rowHeight = 48;
        const height = Math.max(150, top + data.length * rowHeight + 50);
        const s = svg(id, width, height, title);

        if (!data.length) {
            s.append('text').attr('x', 20).attr('y', 45).text('No records match these filters.');
            return;
        }

        const x = d3.scale.linear().domain([0, 100]).range([0, plotWidth]);

        s.append('g')
            .attr('class', 'axis')
            .attr('transform', `translate(${left},${top - 10})`)
            .call(d3.svg.axis().scale(x).orient('top').ticks(5).tickFormat(d => `${d}%`));

        data.forEach((group, i) => {
            const y = top + i * rowHeight;
            const total = votes.reduce((sum, v) => sum + group.counts[v], 0);
            s.append('text')
                .attr('x', left - 12)
                .attr('y', y + 23)
                .attr('text-anchor', 'end')
                .text(group.name);
            s.append('text')
                .attr('x', 950)
                .attr('y', y + 20)
                .attr('text-anchor', 'end')
                .attr('class', 'seller-profile-n')
                .text(`n=${fmt(total)}`);

            let offset = 0;
            votes.forEach(vote => {
                const count = group.counts[vote];
                const share = total ? 100 * count / total : 0;
                const rect = s.append('rect')
                    .attr('x', left + x(offset))
                    .attr('y', y)
                    .attr('width', Math.max(0, x(share)))
                    .attr('height', 30)
                    .attr('fill', colors[vote]);

                rect.append('title')
                    .text(`${group.name} · ${vote}: ${fmt(count)} records (${pct(count, total)})`);

                if (share >= 9) {
                    s.append('text')
                        .attr('x', left + x(offset + share / 2))
                        .attr('y', y + 20)
                        .attr('text-anchor', 'middle')
                        .attr('class', 'bar-label')
                        .text(`${vote} ${share.toFixed(0)}%`);
                }
                offset += share;
            });
        });


    }

    function renderGroups() {
        const data = groups.map(name => {
            const subset = records.filter(r => broadGroup(r) === name);
            const counts = Object.fromEntries(votes.map(v => [
                v, subset.filter(r => r.vote === v).length
            ]));
            return { name, counts };
        }).filter(d => votes.some(v => d.counts[v] > 0));

        stackedBars('group-chart', data, 'Tertiary vote shares by broad animal group');
    }

    function renderPriceByVote() {
        const rows = records.filter(r =>
            Number.isFinite(r.price) && r.price > 0 &&
            votes.includes(r.vote)
        );

        const width = 960;
        const height = 470;
        const margin = { top: 35, right: 55, bottom: 90, left: 110 };
        const plotBottom = height - margin.bottom;

        const s = svg(
            'price-vote-chart',
            width,
            height,
            'Listing price distributions by human review label'
        );

        if (!rows.length) {
            s.append('text')
                .attr('x', 20)
                .attr('y', 45)
                .text('No records with a listed price match these filters.');
            $('price-vote-note').textContent =
                'No records with a listed price match these filters.';
            return;
        }

        const data = votes.map(label => {
            const prices = rows
                .filter(r => r.vote === label)
                .map(r => r.price)
                .sort((a, b) => a - b);

            if (!prices.length) return null;

            return {
                label,
                n: prices.length,
                p10: d3.quantile(prices, 0.10),
                q1: d3.quantile(prices, 0.25),
                median: d3.quantile(prices, 0.50),
                q3: d3.quantile(prices, 0.75),
                p90: d3.quantile(prices, 0.90)
            };
        }).filter(Boolean);

        const formatPrice = value => {
            if (value >= 1000000) {
                const millions = value / 1000000;
                return `Rp${millions.toFixed(millions < 10 && millions % 1 ? 1 : 0)}m`;
            }
            if (value >= 1000) {
                const thousands = value / 1000;
                return `Rp${thousands.toFixed(thousands < 10 && thousands % 1 ? 1 : 0)}k`;
            }
            return `Rp${Math.round(value)}`;
        };

        if (data.length >= 2) {
            const highest = data.reduce((best, group) =>
                group.median > best.median ? group : best
            );
            const lowest = data.reduce((worst, group) =>
                group.median < worst.median ? group : worst
            );
            const sharedMiddleRange =
                d3.max(data, group => group.q1) <=
                d3.min(data, group => group.q3);

            $('price-vote-note').textContent =
                `Among records with prices, the median is highest for ${highest.label} ` +
                `(${formatPrice(highest.median)}; n=${fmt(highest.n)}) and lowest for ` +
                `${lowest.label} (${formatPrice(lowest.median)}; n=${fmt(lowest.n)}). ` +
                (sharedMiddleRange
                    ? 'The middle half of prices overlaps across the labels shown, so price alone does not cleanly separate them. '
                    : 'The middle-half price ranges do not all share a common overlap. ') +
                'This describes the review labels; it does not determine legality.';
        } else {
            $('price-vote-note').textContent =
                'Only one review-label group has priced records under these filters, so there is no group comparison.';
        }

        const minPrice = d3.min(data, group => group.p10);
        const maxPrice = d3.max(data, group => group.p90);
        const domainMin = minPrice / 1.25;
        const domainMax = maxPrice * 1.25;

        const x = d3.scale.ordinal()
            .domain(data.map(group => group.label))
            .rangePoints([margin.left, width - margin.right], 0.5);

        const y = d3.scale.log()
            .domain([domainMin, domainMax])
            .range([plotBottom, margin.top]);

        let tickValues = d3.range(
            Math.floor(Math.log10(domainMin)),
            Math.ceil(Math.log10(domainMax)) + 1
        )
            .map(power => Math.pow(10, power))
            .filter(value => value >= domainMin && value <= domainMax);

        if (tickValues.length < 2) {
            tickValues = [
                domainMin,
                Math.sqrt(domainMin * domainMax),
                domainMax
            ];
        }

        s.append('g')
            .attr('class', 'axis')
            .attr('transform', `translate(0,${plotBottom})`)
            .call(d3.svg.axis().scale(x).orient('bottom'));

        s.append('g')
            .attr('class', 'axis')
            .attr('transform', `translate(${margin.left},0)`)
            .call(
                d3.svg.axis()
                    .scale(y)
                    .orient('left')
                    .tickValues(tickValues)
                    .tickFormat(formatPrice)
            );

        s.append('text')
            .attr('x', (margin.left + width - margin.right) / 2)
            .attr('y', height - 18)
            .attr('text-anchor', 'middle')
            .text('Human review label');

        s.append('text')
            .attr('transform', `translate(28,${(margin.top + plotBottom) / 2}) rotate(-90)`)
            .attr('text-anchor', 'middle')
            .text('Listing price (Indonesian rupiah, log scale)');

        data.forEach(groupData => {
            const xPos = x(groupData.label);
            const color = colors[groupData.label];
            const mark = s.append('g');

            mark.append('line')
                .attr('x1', xPos)
                .attr('x2', xPos)
                .attr('y1', y(groupData.p10))
                .attr('y2', y(groupData.p90))
                .attr('stroke', color)
                .attr('stroke-width', 3);

            [groupData.p10, groupData.p90].forEach(value => {
                mark.append('line')
                    .attr('x1', xPos - 12)
                    .attr('x2', xPos + 12)
                    .attr('y1', y(value))
                    .attr('y2', y(value))
                    .attr('stroke', color)
                    .attr('stroke-width', 2);
            });

            mark.append('rect')
                .attr('x', xPos - 30)
                .attr('y', y(groupData.q3))
                .attr('width', 60)
                .attr('height', Math.max(3, y(groupData.q1) - y(groupData.q3)))
                .attr('rx', 4)
                .attr('fill', color)
                .attr('fill-opacity', 0.28)
                .attr('stroke', color)
                .attr('stroke-width', 2);

            mark.append('line')
                .attr('x1', xPos - 30)
                .attr('x2', xPos + 30)
                .attr('y1', y(groupData.median))
                .attr('y2', y(groupData.median))
                .attr('stroke', '#173e32')
                .attr('stroke-width', 3);

            mark.append('title')
                .text(
                    `${groupData.label} review label\n` +
                    `Listing records with prices: ${fmt(groupData.n)}\n` +
                    `Median: ${formatPrice(groupData.median)}\n` +
                    `Middle 50%: ${formatPrice(groupData.q1)}–${formatPrice(groupData.q3)}\n` +
                    `10th–90th percentile: ${formatPrice(groupData.p10)}–${formatPrice(groupData.p90)}`
                );

            s.append('text')
                .attr('x', xPos)
                .attr('y', plotBottom + 42)
                .attr('text-anchor', 'middle')
                .attr('font-size', 12)
                .attr('fill', '#54695e')
                .text(`n = ${fmt(groupData.n)}`);
        });
    }

    function renderLocations() {
        const byLocation = new Map();

        records.forEach(r => {
            const location = (r.sellerLocation || 'Unknown').trim() || 'Unknown';
            if (location === 'Unknown' || !votes.includes(r.vote)) return;

            if (!byLocation.has(location)) {
                byLocation.set(location, {
                    Yes: 0,
                    Maybe: 0,
                    No: 0
                });
            }

            byLocation.get(location)[r.vote] += 1;
        });

        const data = [...byLocation.entries()]
            .map(([name, counts]) => ({ name, counts }))
            .sort((a, b) =>
                votes.reduce((sum, v) => sum + b.counts[v], 0) -
                votes.reduce((sum, v) => sum + a.counts[v], 0)
            )
            .slice(0, 12);

        stackedBars(
            'location-chart',
            data,
            'Review-label shares by seller location'
        );
    }

    function renderLocationMap() {
        const container = $('location-map');
        if (!container) return;

        if (!districtFeatures.length) {
            container.textContent = 'Loading district boundaries…';
            return;
        }

        const byDistrict = new Map();

        records.forEach(r => {
            const key = locationKey(r.sellerLocation);
            if (!key || !votes.includes(r.vote)) return;

            if (!byDistrict.has(key)) {
                byDistrict.set(key, { Yes: 0, Maybe: 0, No: 0, total: 0 });
            }

            const count = byDistrict.get(key);
            count[r.vote] += 1;
            count.total += 1;
        });

        const width = 960;
        const height = 520;
        container.textContent = '';
        const s = svg(
            'location-map',
            width,
            height,
            'Map of Indonesian districts with matching seller listing records'
        );

        const matchedCounts = [...byDistrict.values()]
            .map(count => count.total)
            .filter(count => count > 0);

        const shade = d3.scale.quantile()
            .domain(matchedCounts.length ? matchedCounts : [1])
            .range(['#c9e0d0', '#8fc0a2', '#589875', '#2e6f4d', '#14472f']);

        const projection = d3.geo.mercator()
            .center([118, -5.5])
            .scale(1450)
            .translate([width / 2, height / 2]);

        const path = d3.geo.path().projection(projection);

        s.append('defs')
            .append('clipPath')
            .attr('id', 'indonesia-map-clip')
            .append('rect')
            .attr('width', width)
            .attr('height', height);

        const districtLayer = s.append('g')
            .attr('class', 'district-layer')
            .attr('clip-path', 'url(#indonesia-map-clip)');

        districtLayer.selectAll('path')
            .data(districtFeatures)
            .enter()
            .append('path')
            .attr('d', path)
            .attr('fill', feature => {
                const key = locationKey(feature.properties && feature.properties.WADMKK);
                const count = byDistrict.get(key);
                return count ? shade(count.total) : '#f1f0e9';
            })
            .attr('stroke', '#8b9b8e')
            .attr('stroke-width', 0.45)
            .append('title')
            .text(feature => {
                const name = feature.properties && feature.properties.WADMKK
                    ? feature.properties.WADMKK
                    : 'District name unavailable';
                const key = locationKey(name);
                const count = byDistrict.get(key) || { Yes: 0, Maybe: 0, No: 0, total: 0 };

                return `${name}
    ${fmt(count.total)} matched listing records
    Yes: ${fmt(count.Yes)} · Maybe: ${fmt(count.Maybe)} · No: ${fmt(count.No)}`;
            });

        const minZoom = 0.4;

        const zoom = d3.behavior.zoom()
            .scaleExtent([minZoom, 8])
            .on('zoom', function () {
                districtLayer.attr(
                    'transform',
                    `translate(${d3.event.translate}) scale(${d3.event.scale})`
                );
            });

        s.call(zoom);

        $('map-zoom-in').onclick = () => {
            zoom.scale(Math.min(zoom.scale() * 1.5, 8)).event(s);
        };

        $('map-zoom-out').onclick = () => {
            zoom.scale(Math.max(zoom.scale() / 1.5, minZoom)).event(s);
        };

        $('map-reset').onclick = () => {
            zoom.scale(1).translate([0, 0]).event(s);
        };
    }

    function sellerBand(r) {
        const n = Number(r.sellerRecords);
        if (n === 1) return '1 listing';
        if (n >= 2 && n <= 5) return '2–5 listings';
        if (n >= 6 && n <= 10) return '6–10 listings';
        if (n >= 11) return '11+ listings';
        return 'Unknown';
    }

    function ratingBand(r) {
        if (r.sellerRating === null || r.sellerRating === undefined || r.sellerRating === '') {
            return 'Unknown rating';
        }

        const n = Number(r.sellerRating);
        if (!Number.isFinite(n)) return 'Unknown rating';
        if (n < 4) return 'Below 4.0';
        if (n < 4.5) return '4.0–4.4';
        if (n < 4.8) return '4.5–4.7';
        return '4.8–5.0';
    }

    function numericBand(r, key, ranges, unknownLabel) {
        const raw = r[key];

        if (raw === null || raw === undefined || raw === '') {
            return unknownLabel;
        }

        const value = Number(raw);
        if (!Number.isFinite(value)) return unknownLabel;

        for (const [max, label] of ranges) {
            if (value <= max) return label;
        }

        return ranges[ranges.length - 1][1];
    }

    function sellerReviewBand(r) {
        return numericBand(r, 'sellerReviewCount', [
            [9, '0–9'],
            [99, '10–99'],
            [999, '100–999'],
            [Infinity, '1,000+']
        ], 'Unknown');
    }

    function sellerSalesBand(r) {
        return numericBand(r, 'sellerTotalSold', [
            [99, '0–99'],
            [999, '100–999'],
            [9999, '1,000–9,999'],
            [Infinity, '10,000+']
        ], 'Unknown');
    }

    function renderSellerBands(chartId, getBand, order, title) {
        const data = order.map(name => {
            const subset = records.filter(r => getBand(r) === name);
            const counts = Object.fromEntries(votes.map(v => [
                v, subset.filter(r => r.vote === v).length
            ]));
            return { name, counts };
        }).filter(d => votes.some(v => d.counts[v] > 0));

        stackedBars(chartId, data, title);
    }

    function renderSellerActivity() {
        const order = [
            '1 listing',
            '2–5 listings',
            '6–10 listings',
            '11+ listings',
            'Unknown'
        ];

        const data = order.map(name => {
            const subset = records.filter(r =>
                sellerBand(r) === name && votes.includes(r.vote)
            );
            const counts = Object.fromEntries(votes.map(vote => [
                vote,
                subset.filter(r => r.vote === vote).length
            ]));
            return { name, counts };
        }).filter(group =>
            votes.some(vote => group.counts[vote] > 0)
        );

        stackedBars(
            'seller-volume-chart',
            data,
            'Review-label shares by observed seller listing count'
        );

        const total = group => votes.reduce(
            (sum, vote) => sum + group.counts[vote],
            0
        );
        const yesShare = group => group.counts.Yes / total(group);

        if (data.length < 2) {
            $('seller-volume-takeaway').textContent =
                'At least two activity groups need records to compare their labels.';
            return;
        }

        const highest = data.reduce((best, group) =>
            yesShare(group) > yesShare(best) ? group : best
        );
        const lowest = data.reduce((worst, group) =>
            yesShare(group) < yesShare(worst) ? group : worst
        );

        $('seller-volume-takeaway').textContent =
            `The Yes share is highest for ${highest.name} ` +
            `(${pct(highest.counts.Yes, total(highest))}) and lowest for ` +
            `${lowest.name} (${pct(lowest.counts.Yes, total(lowest))}). ` +
            'These are listing records grouped by observed seller activity.';
    }

    function renderSellerAttributesHeatmap() {
        const dimensions = [
            {
                title: 'SELLER RATING',
                band: ratingBand,
                order: ['Below 4.0', '4.0–4.4', '4.5–4.7', '4.8–5.0', 'Unknown rating']
            },
            {
                title: 'SELLER SHOP REVIEW COUNT',
                band: sellerReviewBand,
                order: ['0–9', '10–99', '100–999', '1,000+', 'Unknown']
            },
            {
                title: 'SELLER-REPORTED SALES',
                band: sellerSalesBand,
                order: ['0–99', '100–999', '1,000–9,999', '10,000+', 'Unknown']
            }
        ].map(dimension => ({
            ...dimension,
            rows: dimension.order.map(name => {
                const subset = records.filter(r =>
                    dimension.band(r) === name && votes.includes(r.vote)
                );
                const counts = Object.fromEntries(votes.map(vote => [
                    vote,
                    subset.filter(r => r.vote === vote).length
                ]));
                return { name, counts, total: subset.length };
            }).filter(row => row.total > 0)
        })).filter(dimension => dimension.rows.length > 0);

        const width = 960;
        const left = 330;
        const cellWidth = 150;
        const gap = 14;
        const rowHeight = 38;
        const groupHeaderHeight = 28;
        const top = 55;
        const height = top + dimensions.reduce(
            (sum, dimension) =>
                sum + groupHeaderHeight + dimension.rows.length * rowHeight + 12,
            0
        ) + 20;

        const s = svg(
            'seller-attributes-heatmap',
            width,
            height,
            'Heatmap of review-label shares by seller rating, shop review count, and reported sales'
        );

        if (!dimensions.length) {
            s.append('text')
                .attr('x', 20)
                .attr('y', 45)
                .text('No records match these filters.');
            return;
        }

        votes.forEach((vote, index) => {
            const x = left + index * (cellWidth + gap);

            s.append('text')
                .attr('x', x + cellWidth / 2)
                .attr('y', 32)
                .attr('text-anchor', 'middle')
                .attr('font-weight', '700')
                .attr('fill', colors[vote])
                .text(vote);
        });

        let y = top;

        dimensions.forEach(dimension => {
            s.append('text')
                .attr('x', 18)
                .attr('y', y + 16)
                .attr('class', 'heatmap-group-title')
                .text(dimension.title);

            y += groupHeaderHeight;

            dimension.rows.forEach(row => {
                s.append('text')
                    .attr('x', left - 14)
                    .attr('y', y + 20)
                    .attr('text-anchor', 'end')
                    .text(row.name);

                s.append('text')
                    .attr('x', 940)
                    .attr('y', y + 20)
                    .attr('text-anchor', 'end')
                    .attr('class', 'seller-profile-n')
                    .text(`n=${fmt(row.total)}`);

                votes.forEach((vote, index) => {
                    const x = left + index * (cellWidth + gap);
                    const count = row.counts[vote];
                    const share = count / row.total;
                    const fill = d3.interpolateRgb(
                        '#f4f2ec',
                        colors[vote]
                    )(Math.min(1, share / 0.65));

                    const cell = s.append('rect')
                        .attr('x', x)
                        .attr('y', y)
                        .attr('width', cellWidth)
                        .attr('height', 30)
                        .attr('rx', 5)
                        .attr('fill', fill);

                    cell.append('title')
                        .text(
                            `${dimension.title} · ${row.name} · ${vote}: ` +
                            `${pct(count, row.total)} ` +
                            `(${fmt(count)} of ${fmt(row.total)} records)`
                        );

                    s.append('text')
                        .attr('x', x + cellWidth / 2)
                        .attr('y', y + 20)
                        .attr('text-anchor', 'middle')
                        .attr('font-weight', '650')
                        .attr('fill', share >= 0.45 ? '#ffffff' : '#203b32')
                        .text(pct(count, row.total));
                });

                y += rowHeight;
            });

            y += 12;
        });
    }

    function initSellerStory() {
        const main = document.querySelector('.seller-page');
        const header = document.querySelector('.top');
        const nextButton = $('story-float-next');
        const previousButton = $('story-float-prev');

        if (!main || !header || !nextButton || !previousButton) return;

        const sections = [...main.querySelectorAll(':scope > section.seller-story-section')];
        const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

        function setHeaderHeight() {
            main.style.setProperty(
                '--story-header-height',
                `${header.getBoundingClientRect().height}px`
            );
        }

        setHeaderHeight();
        window.addEventListener('resize', setHeaderHeight);
        if ('ResizeObserver' in window) {
            new ResizeObserver(setHeaderHeight).observe(header);
        }

        main.classList.add('story-floating', 'seller-story-ready');

        if (!reduceMotion && 'IntersectionObserver' in window) {
            const revealObserver = new IntersectionObserver(entries => {
                entries.forEach(entry => {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add('story-visible');
                    revealObserver.unobserve(entry.target);
                });
            }, { threshold: 0.08 });

            sections.forEach(section => revealObserver.observe(section));
        } else {
            sections.forEach(section => section.classList.add('story-visible'));
        }

        document.querySelectorAll('.seller-stats [data-count]').forEach(counter => {
            const total = Number(counter.dataset.count);
            if (!total || reduceMotion || !('IntersectionObserver' in window)) return;

            counter.textContent = '0';
            const observer = new IntersectionObserver(([entry]) => {
                if (!entry.isIntersecting) return;
                observer.disconnect();

                const start = performance.now();
                function frame(now) {
                    const progress = Math.min(1, (now - start) / 900);
                    counter.textContent = fmt(Math.round(total * progress * (2 - progress)));
                    if (progress < 1) requestAnimationFrame(frame);
                }

                requestAnimationFrame(frame);
            }, { threshold: 0.35 });

            observer.observe(counter);
        });

        let scheduled = false;

        function updateNavigation() {
            scheduled = false;
            const threshold = header.getBoundingClientRect().bottom + 12;
            let currentIndex = 0;

            sections.forEach((section, index) => {
                if (section.getBoundingClientRect().top <= threshold) currentIndex = index;
            });

            const previous = sections[currentIndex - 1];
            const following = sections[currentIndex + 1];

            previousButton.hidden = !previous;
            if (previous) previousButton.href = `#${previous.id}`;

            nextButton.hidden = !following;
            if (following) {
                nextButton.href = `#${following.id}`;
                const heading = following.querySelector('h1, h2');
                nextButton.setAttribute(
                    'aria-label',
                    `Go to ${heading ? heading.textContent : 'next section'}`
                );
            }
        }

        function scheduleNavigation() {
            if (scheduled) return;
            scheduled = true;
            requestAnimationFrame(updateNavigation);
        }

        window.addEventListener('scroll', scheduleNavigation, { passive: true });
        window.addEventListener('resize', scheduleNavigation);
        updateNavigation();
    }


    function applyFilters() {
        const group = $('filter-group').value;
        const live = $('filter-live').value;
        const ref = $('filter-ref').value;

        records = allRecords.filter(r =>
            (group === 'All' || broadGroup(r) === group) &&
            (live === 'All' || r.live === live) &&
            (ref === 'All' || r.ref === ref)
        );

        $('analysis-count').textContent =
            `${fmt(records.length)} of ${fmt(allRecords.length)} listing records match these filters.`;

        renderLocationMap();
        renderPriceByVote();
        renderSellerActivity();
        renderSellerAttributesHeatmap();
    }

    ['filter-group', 'filter-live', 'filter-ref'].forEach(id => {
        $(id).addEventListener('change', applyFilters);
    });

    $('reset-filters').addEventListener('click', () => {
        $('filter-group').value = 'All';
        $('filter-live').value = 'All';
        $('filter-ref').value = 'All';
        applyFilters();
    });

    $('print-report').addEventListener('click', () => window.print());
    fetch('data/indonesia_districts.geojson')
        .then(response => {
            if (!response.ok) {
                throw new Error(`Could not load map file: ${response.status}`);
            }
            return response.json();
        })
        .then(geojson => {
            districtFeatures = prepareFeaturesForD3v3(geojson);
            renderLocationMap();
        })
        .catch(error => {
            console.error(error);
            const map = $('location-map');
            if (map) {
                map.textContent =
                    'Could not load the map. Check that data/indonesia_districts.geojson exists.';
            }
        });
    applyFilters();
    initSellerStory();
})();
