function barChartGenres(area) {
    const width = 700;
    const height = 580;
    const margin = {top: 64, right: 20, bottom: 90, left: 70};
    const minShows = 1;
    const colors = {
        accent: "#e5b567", text: "#f2edf7", muted: "#ada5bf", border: "#262037"
    };
    const wrap = area.append("div")
        .style("display", "flex")
        .style("gap", "16px");
    const comparison = [
        {label: "CUT SHORT SHOWS", file: "data/cutshort.csv"},
        {label: "OTHER SHOWS", file: "data/other_shows.csv"}
    ].map(p => ({
        ...p,
        svg: wrap.append("div").style("flex", "1").style("min-width", "0")
            .append("svg")
            .attr("viewBox", `0 0 ${width} ${height}`)
            .attr("width", "100%")
            .style("font-family", "'Bebas Neue', sans-serif")
    }));
 
    Promise.all(comparison.map(p => d3.csv(p.file))).then(allRows => {
        const counts = allRows.map(rows => d3.rollup(
            rows
                .filter(d => d.genres && d.genres.trim())
                .flatMap(d => Array.from(new Set(d.genres.split(",").map(g => g.trim()).filter(Boolean)))),
            v => v.length,
            g => g
        ));
 
        const order = Array.from(counts[0].keys())
            .filter(g => counts.every(c => c.get(g) >= minShows))
            .sort((a, b) => d3.descending(counts[0].get(a), counts[0].get(b)) || d3.ascending(a, b));
 
        const maxCount = d3.max(counts, c => d3.max(order, g => c.get(g)));
 
        const x = d3.scaleBand()
            .domain(order)
            .range([margin.left, width - margin.right])
            .padding(0.25);
 
        const y = d3.scaleLinear()
            .domain([0, maxCount]).nice()
            .range([height - margin.bottom, margin.top]);
 
        comparison.forEach((p, i) => {
            const svg = p.svg;
            const data = order.map(genre => ({genre, count: counts[i].get(genre)}));
 
            // title
            svg.append("text")
                .attr("x", margin.left)
                .attr("y", 24)
                .attr("fill", colors.text)
                .style("font-size", "22px")
                .style("letter-spacing", "1px")
                .text("NUMBER OF SHOWS PER GENRE");
            svg.append("text")
                .attr("x", margin.left)
                .attr("y", 46)
                .attr("fill", colors.accent)
                .style("font-size", "16px")
                .style("letter-spacing", "2px")
                .text(p.label);
 
            const bars = svg.selectAll("rect.bar")
                .data(data)
                .join("rect")
                .attr("class", "bar")
                .attr("x", d => x(d.genre))
                .attr("width", x.bandwidth())
                .attr("y", y(0))
                .attr("height", 0)
                .attr("rx", 3)
                .attr("fill", colors.accent)
                .style("cursor", "pointer");
 
            bars.append("title").text(d => `${d.genre}: ${d.count} shows`);
 
            bars.transition().duration(800)
                .attr("y", d => y(d.count))
                .attr("height", d => y(0) - y(d.count));
 
            svg.selectAll(".value")
                .data(data)
                .join("text")
                .attr("class", "value")
                .attr("x", d => x(d.genre) + x.bandwidth() / 2)
                .attr("y", d => y(d.count) - 8)
                .attr("text-anchor", "middle")
                .attr("fill", colors.text)
                .style("font-size", "16px")
                .attr("opacity", 0)
                .text(d => d.count)
                .transition().duration(500)
                .attr("opacity", 1);
 
            // highlight
            bars.on("mouseover", (event, d) => {
                    wrap.selectAll("rect.bar").attr("opacity", b => b.genre === d.genre ? 1 : 0.3);
                    wrap.selectAll(".value").attr("opacity", b => b.genre === d.genre ? 1 : 0.3);
                    const cutShortPercent = counts[0].get(d.genre) / allRows[0].length * 100;
                    const otherShowsPercent = counts[1].get(d.genre) / allRows[1].length * 100;
                    document.getElementById("sidebar-explanation").textContent =
                        `${d.genre} made up ${cutShortPercent.toFixed(1)}% of cut short shows and ${otherShowsPercent.toFixed(1)}% of shows not cut short.`;
                })
                .on("mouseout", () => {
                    wrap.selectAll("rect.bar").attr("opacity", 1);
                    wrap.selectAll(".value").attr("opacity", 1);
                    document.getElementById("sidebar-explanation").textContent =
                        "Hover over bars to learn more.";
                });
 
            // x axis lables
            svg.append("g")
                .attr("transform", `translate(0, ${height - margin.bottom})`)
                .call(d3.axisBottom(x).tickSize(0).tickPadding(10))
                .call(g => g.select(".domain").attr("stroke", colors.border))
                .selectAll("text")
                .attr("transform", "rotate(-35)")
                .attr("text-anchor", "end")
                .attr("fill", colors.muted)
                .style("font-size", "15px");
 
            // y axis
            svg.append("g")
                .attr("transform", `translate(${margin.left}, 0)`)
                .call(d3.axisLeft(y).ticks(6).tickSize(0).tickPadding(10))
                .call(g => g.select(".domain").remove())
                .selectAll("text")
                .attr("fill", colors.muted)
                .style("font-size", "14px");
 
            // y axis label
            svg.append("text")
                .attr("transform", "rotate(-90)")
                .attr("x", -(height - margin.bottom + margin.top) / 2)
                .attr("y", 16)
                .attr("text-anchor", "middle")
                .attr("fill", colors.muted)
                .style("font-size", "14px")
                .style("letter-spacing", "1px")
                .text("SHOWS");
        });
    });
}
 
function barChartGenreRatings(area) {
    const width = 700;
    const height = 480;
    const margin = {top: 64, right: 20, bottom: 90, left: 70};
    const minShows = 1;
    const ratingMin = 6;
    const ratingMax = 9;
    const colors = {
        accent: "#e5b567", text: "#f2edf7", muted: "#ada5bf", border: "#262037"
    };
 
    const wrap = area.append("div")
        .style("display", "flex")
        .style("gap", "16px");
    const comparison = [
        {label: "CUT SHORT SHOWS", file: "data/cutshort.csv"},
        {label: "OTHER SHOWS", file: "data/other_shows.csv"}
    ].map(p => ({
        ...p,
        svg: wrap.append("div").style("flex", "1").style("min-width", "0")
            .append("svg")
            .attr("viewBox", `0 0 ${width} ${height}`)
            .attr("width", "100%")
            .style("font-family", "'Bebas Neue', sans-serif")
    }));
 
    Promise.all(comparison.map(p => d3.csv(p.file))).then(allRows => {
        const allShows = allRows.map(rows => rows
            .filter(d => d.genres && d.genres.trim())
            .map(d => {
                let ratings = [];
                ratings = Object.values(JSON.parse(d.avg_ratings_per_season)).filter(v => typeof v === "number");
                return {
                    genres: Array.from(new Set(d.genres.split(",").map(g => g.trim()).filter(Boolean))),
                    rating: ratings.length ? d3.mean(ratings) : null
                };
            }));
 
        const counts = allShows.map(shows => d3.rollup(
            shows.flatMap(s => s.genres),
            v => v.length,
            g => g
        ));
        const order = Array.from(counts[0].keys())
            .filter(g => counts.every(c => c.get(g) >= minShows))
            .sort((a, b) => d3.descending(counts[0].get(a), counts[0].get(b)) || d3.ascending(a, b));
 
        const x = d3.scaleBand()
            .domain(order)
            .range([margin.left, width - margin.right])
            .padding(0.25);
 
        // zoom the margin 
        const y = d3.scaleLinear()
            .domain([ratingMin, ratingMax])
            .range([height - margin.bottom, margin.top]);
 
        comparison.forEach((p, i) => {
            const svg = p.svg;
            const rated = allShows[i].filter(s => s.rating !== null);
            const data = order.map(genre => {
                const inGenre = rated.filter(s => s.genres.includes(genre));
                return {genre, avg: d3.mean(inGenre, s => s.rating), n: inGenre.length};
            });
 
            // title
            svg.append("text")
                .attr("x", margin.left)
                .attr("y", 24)
                .attr("fill", colors.text)
                .style("font-size", "22px")
                .style("letter-spacing", "1px")
                .text("AVERAGE RATING PER GENRE");
            svg.append("text")
                .attr("x", margin.left)
                .attr("y", 46)
                .attr("fill", colors.accent)
                .style("font-size", "16px")
                .style("letter-spacing", "2px")
                .text(p.label);
 
            const bars = svg.selectAll("rect.bar")
                .data(data)
                .join("rect")
                .attr("class", "bar")
                .attr("x", d => x(d.genre))
                .attr("width", x.bandwidth())
                .attr("y", y(ratingMin))
                .attr("height", 0)
                .attr("rx", 3)
                .attr("fill", colors.accent)
                .style("cursor", "pointer");
 
            bars.append("title").text(d => `${d.genre}: ${d.avg.toFixed(2)} average (${d.n} shows)`);
 
            bars.transition().duration(800)
                .attr("y", d => y(d.avg))
                .attr("height", d => y(ratingMin) - y(d.avg));
 
            svg.selectAll(".value")
                .data(data)
                .join("text")
                .attr("class", "value")
                .attr("x", d => x(d.genre) + x.bandwidth() / 2)
                .attr("y", d => y(d.avg) - 8)
                .attr("text-anchor", "middle")
                .attr("fill", colors.text)
                .style("font-size", "16px")
                .attr("opacity", 0)
                .text(d => d.avg.toFixed(2))
                .transition().duration(500)
                .attr("opacity", 1);
 
            // highlight
            bars.on("mouseover", (event, d) => {
                    wrap.selectAll("rect.bar").attr("opacity", b => b.genre === d.genre ? 1 : 0.3);
                    wrap.selectAll(".value").attr("opacity", b => b.genre === d.genre ? 1 : 0.3);
                })
                .on("mouseout", () => {
                    wrap.selectAll("rect.bar").attr("opacity", 1);
                    wrap.selectAll(".value").attr("opacity", 1);
                });
 
            // x axis labels
            svg.append("g")
                .attr("transform", `translate(0, ${height - margin.bottom})`)
                .call(d3.axisBottom(x).tickSize(0).tickPadding(10))
                .call(g => g.select(".domain").attr("stroke", colors.border))
                .selectAll("text")
                .attr("transform", "rotate(-35)")
                .attr("text-anchor", "end")
                .attr("fill", colors.muted)
                .style("font-size", "15px");
 
            // y axis
            svg.append("g")
                .attr("transform", `translate(${margin.left}, 0)`)
                .call(d3.axisLeft(y).ticks(4).tickSize(0).tickPadding(10))
                .call(g => g.select(".domain").remove())
                .selectAll("text")
                .attr("fill", colors.muted)
                .style("font-size", "14px");
 
            // y label
            svg.append("text")
                .attr("transform", "rotate(-90)")
                .attr("x", -(height - margin.bottom + margin.top) / 2)
                .attr("y", 16)
                .attr("text-anchor", "middle")
                .attr("fill", colors.muted)
                .style("font-size", "14px")
                .style("letter-spacing", "1px")
                .text("AVERAGE RATING");
        });
    });
}
 