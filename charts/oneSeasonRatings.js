function oneSeasonRatingsChart(area) {
    const width = 900;
    const height = 560;
    const margin = { top: 80, right: 35, bottom: 55, left: 170 };

    area.selectAll("*").remove();

    // Top controls bar
    const controls = area.append("div")
        .style("display", "flex")
        .style("align-items", "center")
        .style("gap", "10px")
        .style("margin-bottom", "12px")
        .style("font-family", "'Bebas Neue', sans-serif");

    const svg = area.append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("width", "100%")
        .attr("height", height)
        .style("display", "block")
        .style("font-family", "'Bebas Neue', sans-serif");

    d3.csv("data/cutshort.csv").then(rows => {
        const oneSeason = rows
            .filter(d => +d.number_of_seasons === 1)
            .map((d, idx) => {
                let parsed = {};
                try {
                    parsed = JSON.parse(d.avg_ratings_per_season || "{}");
                } catch (e) {
                    parsed = {};
                }
                const rating = parsed["Season 1"] !== null && parsed["Season 1"] !== undefined
                    ? +parsed["Season 1"]
                    : NaN;

                if (isNaN(rating)) return null;

                // Deterministic pseudo-random jitter in [-1, 1] based on index
                const seed = Math.sin(idx * 12.9898) * 43758.5453;
                const jitter = (seed - Math.floor(seed)) * 2 - 1;

                return {
                    show: d.show || d.title,
                    title: d.title,
                    rating,
                    distType: (d.distribution_type || "Other").trim(),
                    platform: d.debut_network_or_platform || "Unknown",
                    genres: d.genres || "N/A",
                    poster: d.poster_url || "",
                    jitter
                };
            })
            .filter(Boolean);

        const categories = ["Broadcast", "Cable", "Direct to streaming"];

        const x = d3.scaleLinear()
            .domain([4.0, 10.0])
            .range([margin.left, width - margin.right]);

        const y = d3.scaleBand()
            .domain(categories)
            .range([margin.top, height - margin.bottom])
            .padding(0.28);

        // Title & summary insight
        svg.append("text")
            .attr("x", width / 2)
            .attr("y", 26)
            .attr("text-anchor", "middle")
            .attr("fill", "#fff")
            .style("font-size", "22px")
            .text("1-Season Cancellations: Broadcast Cancels Higher-Rated Shows Than Streaming");

        svg.append("text")
            .attr("x", width / 2)
            .attr("y", 48)
            .attr("text-anchor", "middle")
            .attr("fill", "#aba9b2")
            .style("font-size", "15px")
            .text("243 shows canceled after 1 season • Boxes show 25th–75th percentile; white bars show median rating");

        // Vertical gridlines
        svg.append("g")
            .attr("transform", `translate(0, ${height - margin.bottom})`)
            .call(
                d3.axisBottom(x)
                    .ticks(7)
                    .tickSize(-(height - margin.top - margin.bottom))
            )
            .call(g => g.select(".domain").remove())
            .call(g => g.selectAll("line")
                .attr("stroke", "#aba9b2")
                .attr("stroke-opacity", 0.15))
            .call(g => g.selectAll("text")
                .attr("dy", 14)
                .attr("fill", "#aba9b2")
                .style("font-size", "14px"));

        svg.append("text")
            .attr("x", (margin.left + width - margin.right) / 2)
            .attr("y", height - 10)
            .attr("text-anchor", "middle")
            .attr("fill", "#fff")
            .style("font-size", "16px")
            .text("Season 1 Average Rating");

        // Compute quartile summary stats per category
        const statsByCat = categories.map(cat => {
            const vals = oneSeason
                .filter(d => d.distType === cat)
                .map(d => d.rating)
                .sort(d3.ascending);

            return {
                cat,
                count: vals.length,
                q1: d3.quantile(vals, 0.25),
                median: d3.quantile(vals, 0.5),
                q3: d3.quantile(vals, 0.75),
                mean: d3.mean(vals)
            };
        });

        // Lane backgrounds, labels, IQR boxes, and median markers
        const lanes = svg.selectAll(".dist-lane")
            .data(statsByCat)
            .join("g")
            .attr("class", "dist-lane");

        lanes.append("rect")
            .attr("x", margin.left)
            .attr("y", d => y(d.cat))
            .attr("width", width - margin.left - margin.right)
            .attr("height", y.bandwidth())
            .attr("fill", "#fff")
            .attr("fill-opacity", 0.04)
            .attr("rx", 6);

        // Category label + count on left
        lanes.append("text")
            .attr("x", margin.left - 14)
            .attr("y", d => y(d.cat) + y.bandwidth() / 2 - 4)
            .attr("text-anchor", "end")
            .attr("fill", "#fff")
            .style("font-size", "18px")
            .text(d => d.cat);

        lanes.append("text")
            .attr("x", margin.left - 14)
            .attr("y", d => y(d.cat) + y.bandwidth() / 2 + 15)
            .attr("text-anchor", "end")
            .attr("fill", "#aba9b2")
            .style("font-size", "14px")
            .text(d => `${d.count} shows • Med: ${d.median.toFixed(2)}`);

        // IQR box (25th to 75th percentile)
        lanes.append("rect")
            .attr("x", d => x(d.q1))
            .attr("y", d => y(d.cat) + y.bandwidth() * 0.2)
            .attr("width", d => Math.max(2, x(d.q3) - x(d.q1)))
            .attr("height", y.bandwidth() * 0.6)
            .attr("fill", "#4ecdc4")
            .attr("fill-opacity", 0.18)
            .attr("stroke", "#4ecdc4")
            .attr("stroke-opacity", 0.55);

        // Median vertical line
        lanes.append("line")
            .attr("x1", d => x(d.median))
            .attr("x2", d => x(d.median))
            .attr("y1", d => y(d.cat) + y.bandwidth() * 0.14)
            .attr("y2", d => y(d.cat) + y.bandwidth() * 0.86)
            .attr("stroke", "#fff")
            .attr("stroke-width", 3);

        // Individual show dots
        const maxJitter = y.bandwidth() * 0.34;
        const dots = svg.selectAll(".show-dot")
            .data(oneSeason.filter(d => categories.includes(d.distType)))
            .join("circle")
            .attr("class", "show-dot")
            .attr("cx", d => x(d.rating))
            .attr("cy", d => y(d.distType) + y.bandwidth() / 2 + d.jitter * maxJitter)
            .attr("r", 4.5)
            .attr("fill", "#4ecdc4")
            .attr("fill-opacity", 0.78)
            .attr("stroke", "#2b2638")
            .attr("stroke-width", 0.8)
            .style("cursor", "pointer");

        dots.append("title")
            .text(d => `${d.show} (${d.platform}) — Rating: ${d.rating.toFixed(2)}`);

        // Callout annotation for Freaks and Geeks (tie back into intro
        const freaks = oneSeason.find(d => d.title === "Freaks and Geeks");
        if (freaks) {
            const fx = x(freaks.rating);
            const fy = y(freaks.distType) + y.bandwidth() / 2 + freaks.jitter * maxJitter;

            svg.append("circle")
                .attr("cx", fx)
                .attr("cy", fy)
                .attr("r", 8)
                .attr("fill", "none")
                .attr("stroke", "#BF3317")
                .attr("stroke-width", 2);

            svg.append("text")
                .attr("x", fx + 125)
                .attr("y", y(freaks.distType) + 30)
                .attr("text-anchor", "end")
                .attr("fill", "#fff")
                .style("font-size", "14px")
                .text(`Freaks and Geeks (${freaks.rating.toFixed(2)})`);
        }

        function updateSidebar(d) {
            const sidebarTitle = document.getElementById("sidebar-title");
            const sidebarContent = document.getElementById("sidebar-content");
            if (sidebarTitle) sidebarTitle.textContent = d.show;
            if (sidebarContent) {
                sidebarContent.innerHTML = `
                    ${d.poster ? `<img src="${d.poster}" alt="${d.show}" style="width:92px;border-radius:4px;margin-bottom:10px;">` : ""}
                    <p style="margin:4px 0;color:#fff;"><strong>Season 1 Rating:</strong> ${d.rating.toFixed(2)}</p>
                    <p style="margin:4px 0;color:#fff;"><strong>Platform:</strong> ${d.platform} (${d.distType})</p>
                    <p style="margin:4px 0;color:#fff;"><strong>Genres:</strong> ${d.genres}</p>
                `;
            }
        }

        dots.on("mouseenter", function (_, d) {
            d3.select(this)
                .raise()
                .attr("r", 7.5)
                .attr("stroke", "#fff")
                .attr("stroke-width", 1.5)
                .attr("fill-opacity", 1);
            updateSidebar(d);
        }).on("mouseleave", function (_, d) {
            d3.select(this)
                .attr("r", 4.5)
                .attr("stroke", "#2b2638")
                .attr("stroke-width", 0.8);
        });
    });
}