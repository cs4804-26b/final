(() => {
    const colors = { No: '#68798d', Maybe: '#a76d18', Yes: '#297a65' };
    const votes = ['No', 'Maybe', 'Yes'];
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

    function svg(id, width, height, title) {
        const root = d3.select(`#${id}`);
        root.selectAll('*').remove();
        return root.append('svg')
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

        const legend = document.createElement('div');
        legend.className = 'analysis-legend';
        votes.forEach(vote => {
            const item = document.createElement('span');
            item.className = 'analysis-legend-item';
            const swatch = document.createElement('i');
            swatch.style.backgroundColor = colors[vote];
            item.append(swatch, document.createTextNode(vote));
            legend.append(item);
        });
        $(`${id}-legend`)?.remove();
        legend.id = `${id}-legend`;
        $(id).append(legend);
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

    function renderPriceSales() {
        const rows = records.filter(r =>
            Number.isFinite(r.price) && r.price > 0 &&
            Number.isFinite(r.sales) && r.sales >= 0 &&
            votes.includes(r.vote)
        );

        const s = svg('price-sales-chart', 960, 455, 'Listing price and reported sales');
        $('price-sales-note').textContent =
            `${fmt(rows.length)} filtered listing records have both a positive price and reported sales.`;

        if (!rows.length) {
            s.append('text').attr('x', 20).attr('y', 45).text('No records match these filters.');
            return;
        }

        const margin = { top: 24, right: 35, bottom: 75, left: 90 };
        const x = d3.scale.log()
            .domain(d3.extent(rows, r => r.price))
            .range([margin.left, 900]);
        const transformedSales = rows.map(r => Math.log10(1 + r.sales));
        let yDomain = d3.extent(transformedSales);
        if (yDomain[0] === yDomain[1]) yDomain = [yDomain[0] - 0.2, yDomain[1] + 0.2];
        const y = d3.scale.linear()
            .domain(yDomain)
            .nice()
            .range([380, margin.top]);

        s.append('g')
            .attr('class', 'axis')
            .attr('transform', 'translate(0,380)')
            .call(d3.svg.axis().scale(x).orient('bottom').ticks(7)
                .tickFormat(v => v >= 1000000 ? `${(v / 1000000).toFixed(0)}M` :
                    v >= 1000 ? `${(v / 1000).toFixed(0)}k` : fmt(v)));

        s.append('g')
            .attr('class', 'axis')
            .attr('transform', `translate(${margin.left},0)`)
            .call(d3.svg.axis().scale(y).orient('left').ticks(6)
                .tickFormat(v => fmt(Math.max(0, Math.round(Math.pow(10, v) - 1)))));

        s.append('text')
            .attr('x', 495).attr('y', 435)
            .attr('text-anchor', 'middle')
            .text('Listing price (Rp, log scale)');

        s.append('text')
            .attr('transform', 'translate(20,205) rotate(-90)')
            .attr('text-anchor', 'middle')
            .text('Reported sales (log scale)');

        rows.forEach(r => {
            const dot = s.append('circle')
                .attr('cx', x(r.price))
                .attr('cy', y(Math.log10(1 + r.sales)))
                .attr('r', 3.5)
                .attr('fill', colors[r.vote])
                .attr('opacity', 0.65);
            dot.append('title').text(
                `${r.vote} · Rp ${fmt(r.price)} · ${fmt(r.sales)} reported sales` +
                `${r.salesLowerBound ? ' (lower bound)' : ''}`
            );
        });

        const legend = document.createElement('div');
        legend.className = 'analysis-legend';
        votes.forEach(vote => {
            const item = document.createElement('span');
            item.className = 'analysis-legend-item';
            const swatch = document.createElement('i');
            swatch.style.backgroundColor = colors[vote];
            item.append(swatch, document.createTextNode(vote));
            legend.append(item);
        });
        $('price-sales-chart').append(legend);
    }

    function renderLocations() {
        const counts = new Map();
        records.forEach(r => {
            const location = (r.sellerLocation || 'Unknown').trim() || 'Unknown';
            counts.set(location, (counts.get(location) || 0) + 1);
        });

        const data = [...counts.entries()]
            .filter(([location]) => location !== 'Unknown')
            .sort((a, b) => b[1] - a[1])
            .slice(0, 12);

        const s = svg('location-chart', 960, Math.max(130, data.length * 38 + 35),
            'Top seller locations by collected listing records');

        if (!data.length) {
            s.append('text').attr('x', 20).attr('y', 45).text('No seller locations are available.');
            return;
        }

        const left = 330;
        const x = d3.scale.linear().domain([0, d3.max(data, d => d[1])]).range([0, 500]);

        data.forEach(([location, count], i) => {
            const y = 10 + i * 38;
            s.append('text').attr('x', left - 12).attr('y', y + 20)
                .attr('text-anchor', 'end').text(location);
            s.append('rect').attr('x', left).attr('y', y)
                .attr('width', x(count)).attr('height', 25).attr('rx', 3)
                .attr('fill', '#397c64')
                .append('title').text(`${location}: ${fmt(count)} listing records`);
            s.append('text').attr('x', left + x(count) + 8).attr('y', y + 18)
                .text(fmt(count));
        });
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
        const n = Number(r.sellerRating);
        if (!Number.isFinite(n)) return 'Unknown rating';
        if (n < 4) return 'Below 4.0';
        if (n < 4.5) return '4.0–4.4';
        if (n < 4.8) return '4.5–4.7';
        return '4.8–5.0';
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

        renderGroups();
        renderPriceSales();
        renderLocations();
        renderSellerBands(
            'seller-volume-chart',
            sellerBand,
            ['1 listing', '2–5 listings', '6–10 listings', '11+ listings'],
            'Review labels by seller activity band'
        );
        renderSellerBands(
            'seller-rating-chart',
            ratingBand,
            ['Below 4.0', '4.0–4.4', '4.5–4.7', '4.8–5.0', 'Unknown rating'],
            'Review labels by associated seller rating'
        );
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

    applyFilters();
})();