width = 900;
height = 500;

function barChartStreamingServices(area) {
    const margin = {top: 30, right: 20, bottom: 80, left: 60};

    const svg = area.append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("width", "100%")
        .style("font-family", "'Bebas Neue', sans-serif");

    d3.csv("data/cutshort.csv").then(rows => {
        const data = d3.rollups(
                rows.filter(d => d.debut_network_or_platform),
                v => v.length,
                d => d.debut_network_or_platform.trim()
            )
            .map(([service, count]) => ({service, count}))
            .sort((a, b) => d3.descending(a.count, b.count));

        const x = d3.scaleBand()
            .domain(data.map(d => d.service))
            .range([margin.left, width - margin.right])
            .padding(0.2);

        const y = d3.scaleLinear()
            .domain([0, d3.max(data, d=> d.count)]).nice()
            .range([height - margin.bottom, margin.top]);

        svg.selectAll("rect")
            .data(data)
            .join("rect")
            .attr("x", d => x(d.service))
            .attr("width", x.bandwidth())
            .attr("y", y(0))
            .attr("height", 0)
            .attr("fill", "#000")
            .transition().duration(800)
            .attr("y", d => y(d.count))
            .attr("height", d => y(0) - y(d.count));

        // number on top of each bar
        svg.selectAll(".value")
            .data(data)
            .join("text")
            .attr("class", "value")
            .attr("x", d => x(d.service) + x.bandwidth() / 2)
            .attr("y", d => y(d.count) - 6)
            .attr("text-anchor", "middle")
            .attr("fill", "#fff")
            .text(d => d.count);

        // x axis, labels tilted so they don't overlap
        svg.append("g")
            .attr("transform", `translate(0, ${height - margin.bottom})`)
            .call(d3.axisBottom(x))
            .selectAll("text")
            .attr("transform", "rotate(-35)")
            .attr("text-anchor", "end")
            .style("font-size", "14px");

        // y axis
        svg.append("g")
            .attr("transform", `translate(${margin.left}, 0)`)
            .call(d3.axisLeft(y).ticks(6));
    });
}