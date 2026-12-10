function ratingsChart(area) {
    const width = 900;
    const height = 560;
    const margin = { top: 85, right: 170, bottom: 50, left: 170 };

    area.selectAll("*").remove();

    const controls = area.append("div")
        .style("display", "flex")
        .style("align-items", "center")
        .style("gap", "8px")
        .style("margin-bottom", "12px")
        .style("font-family", "'Bebas Neue', sans-serif");

    controls.append("span")
        .style("color", "#aba9b2")
        .style("font-size", "16px")
        .text("Filter Run Length:");

    const filters = [
        { id: "all", label: "All 2+ Seasons" },
        { id: "2", label: "2 Seasons" },
        { id: "3", label: "3 Seasons" },
        { id: "4plus", label: "4+ Seasons" }
    ];

    let activeFilter = "all";

    const filterBtns = controls.selectAll("button")
        .data(filters)
        .join("button")
        .text(d => d.label)
        .style("padding", "5px 12px")
        .style("cursor", "pointer")
        .style("font-family", "'Bebas Neue', sans-serif")
        .style("font-size", "15px");

    const svg = area.append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("width", "100%")
        .attr("height", height)
        .style("display", "block")
        .style("font-family", "'Bebas Neue', sans-serif");

    const csvPath = "data/cutshort.csv";

    d3.csv(csvPath).then(rows => {
        console.log("[ratingsSlopeChart] CSV rows loaded:", rows.length);

        const shows = rows.map(row => {
            let parsed = {};
            try {
                parsed = JSON.parse(row.avg_ratings_per_season || "{}");
            } catch (e) {
                parsed = {};
            }

            const entries = Object.keys(parsed)
                .map(k => ({
                    season: +String(k).replace("Season ", "").trim(),
                    rating: parsed[k] === null || parsed[k] === "" ? NaN : +parsed[k]
                }))
                .filter(d => !isNaN(d.season) && !isNaN(d.rating))
                .sort((a, b) => a.season - b.season);

            if (entries.length < 2) return null;

            const first = entries[0].rating;
            const last = entries[entries.length - 1].rating;
            const delta = +(last - first).toFixed(2);

            return {
                show: row.show || row.title,
                title: row.title,
                platform: row.debut_network_or_platform,
                poster: row.poster_url || "",
                numSeasons: entries.length,
                entries,
                first,
                last,
                delta,
                dropped: delta < 0
            };
        }).filter(Boolean);

        if (!shows.length) {
            svg.append("text")
                .attr("x", width / 2)
                .attr("y", height / 2)
                .attr("text-anchor", "middle")
                .attr("fill", "#fff")
                .style("font-size", "20px")
                .text("CSV loaded, but 0 shows had 2+ season ratings");
            return;
        }

        const y = d3.scaleLinear()
            .domain([5.2, 10.0])
            .range([height - margin.bottom, margin.top]);

        const xLeft = margin.left;
        const xRight = width - margin.right;

        [xLeft, xRight].forEach((xPos, idx) => {
            svg.append("line")
                .attr("x1", xPos)
                .attr("x2", xPos)
                .attr("y1", margin.top)
                .attr("y2", height - margin.bottom)
                .attr("stroke", "#aba9b2")
                .attr("stroke-opacity", 0.4);

            svg.append("text")
                .attr("x", xPos)
                .attr("y", margin.top - 12)
                .attr("text-anchor", "middle")
                .attr("fill", "#fff")
                .style("font-size", "18px")
                .text(idx === 0 ? "Season 1 Rating" : "Final Season Rating");
        });

        svg.append("g")
            .attr("transform", `translate(${xLeft}, 0)`)
            .call(d3.axisLeft(y).ticks(6))
            .call(g => g.selectAll("text").attr("fill", "#aba9b2").style("font-size", "13px"))
            .call(g => g.selectAll("line, path").attr("stroke", "#aba9b2").attr("stroke-opacity", 0.4));

        svg.append("g")
            .attr("transform", `translate(${xRight}, 0)`)
            .call(d3.axisRight(y).ticks(6))
            .call(g => g.selectAll("text").attr("fill", "#aba9b2").style("font-size", "13px"))
            .call(g => g.selectAll("line, path").attr("stroke", "#aba9b2").attr("stroke-opacity", 0.4));

        const headline = svg.append("text")
            .attr("x", width / 2)
            .attr("y", 26)
            .attr("text-anchor", "middle")
            .attr("fill", "#fff")
            .style("font-size", "22px");

        const subhead = svg.append("text")
            .attr("x", width / 2)
            .attr("y", 48)
            .attr("text-anchor", "middle")
            .attr("fill", "#aba9b2")
            .style("font-size", "15px");

        const linesGroup = svg.append("g").attr("class", "slope-lines");
        const avgGroup = svg.append("g").attr("class", "avg-slope");

        function update(filterId) {
            activeFilter = filterId;

            filterBtns
                .style("background", d => d.id === activeFilter ? "#fff" : "#2b2638")
                .style("color", d => d.id === activeFilter ? "#39334b" : "#fff")
                .style("border", "1px solid #aba9b2");

            const filtered = shows.filter(d => {
                if (filterId === "2") return d.numSeasons === 2;
                if (filterId === "3") return d.numSeasons === 3;
                if (filterId === "4plus") return d.numSeasons >= 4;
                return true;
            });

            const droppedCount = filtered.filter(d => d.dropped).length;
            const droppedPct = filtered.length ? ((droppedCount / filtered.length) * 100).toFixed(1) : "0.0";
            const meanFirst = d3.mean(filtered, d => d.first) || 0;
            const meanLast = d3.mean(filtered, d => d.last) || 0;
            const meanDelta = meanLast - meanFirst;

            headline.text(
                `${droppedPct}% of these canceled shows dropped in rating (${droppedCount} of ${filtered.length})`
            );
            subhead.text(
                `Average shift: ${meanFirst.toFixed(2)} (Season 1) -> ${meanLast.toFixed(2)} (Final Season) [${meanDelta >= 0 ? "+" : ""}${meanDelta.toFixed(2)}]`
            );

            linesGroup.selectAll(".slope-item")
                .data(filtered, d => d.show)
                .join(
                    enter => {
                        const g = enter.append("g").attr("class", "slope-item");
                        g.append("line")
                            .attr("x1", xLeft)
                            .attr("x2", xRight)
                            .attr("y1", d => y(d.first))
                            .attr("y2", d => y(d.last))
                            .attr("stroke", d => d.dropped ? "#BF3317" : "#4ecdc4")
                            .attr("stroke-width", 1.5)
                            .attr("stroke-opacity", 0.28);

                        g.append("text")
                            .attr("class", "hover-label-left")
                            .attr("x", xLeft - 38)
                            .attr("y", d => y(d.first) + 4)
                            .attr("text-anchor", "end")
                            .attr("fill", "#fff")
                            .style("font-size", "13px")
                            .attr("opacity", 0)
                            .text(d => `${d.first.toFixed(2)}`);

                        g.append("text")
                            .attr("class", "hover-label-right")
                            .attr("x", xRight + 38)
                            .attr("y", d => y(d.last) + 4)
                            .attr("text-anchor", "start")
                            .attr("fill", "#fff")
                            .style("font-size", "13px")
                            .attr("opacity", 0)
                            .text(d => `${d.show} (${d.last.toFixed(2)})`);

                        g.append("title")
                            .text(d => `${d.show} (${d.numSeasons} seasons): ${d.first} -> ${d.last} (${d.delta >= 0 ? "+" : ""}${d.delta})`);

                        g.on("mouseenter", function (_, d) {
                            d3.select(this).raise();
                            d3.select(this).select("line")
                                .attr("stroke-width", 3.5)
                                .attr("stroke-opacity", 1);
                            d3.select(this).selectAll("text").attr("opacity", 1);

                            const sidebarTitle = document.getElementById("sidebar-title");
                            const sidebarContent = document.getElementById("sidebar-content");
                            if (sidebarTitle) sidebarTitle.textContent = d.show;
                            if (sidebarContent) {
                                sidebarContent.innerHTML = `
                                    ${d.poster ? `<img class="sidebar-poster" src="${d.poster.replace("/w92/", "/w500/")}" alt="${d.show} poster">` : ""}
                                    ${d.entries
                                    .map(e => `<p style="margin:4px 0;color:#fff;">Season ${e.season}: <strong>${e.rating.toFixed(2)}</strong></p>`)
                                    .join("")}
                                `;
                            }
                        }).on("mouseleave", function () {
                            d3.select(this).select("line")
                                .attr("stroke-width", 1.5)
                                .attr("stroke-opacity", 0.28);
                            d3.select(this).selectAll("text").attr("opacity", 0);
                        });

                        return g;
                    },
                    update => update,
                    exit => exit.remove()
                );

            avgGroup.selectAll("*").remove();
            avgGroup.append("line")
                .attr("x1", xLeft)
                .attr("x2", xRight)
                .attr("y1", y(meanFirst))
                .attr("y2", y(meanLast))
                .attr("stroke", "#fff")
                .attr("stroke-width", 4)
                .attr("stroke-dasharray", "6,4");

            [{ x: xLeft, val: meanFirst }, { x: xRight, val: meanLast }].forEach(pt => {
                avgGroup.append("circle")
                    .attr("cx", pt.x)
                    .attr("cy", y(pt.val))
                    .attr("r", 5)
                    .attr("fill", "#fff");
            });
        }

        filterBtns.on("click", (_, d) => update(d.id));
        update("all");
    });
}