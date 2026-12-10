function barChartStreamingServices(area) {
    const comparison = area.append("div")
        .style("display", "flex")
        .style("gap", "16px")
        .style("width", "100%");
    const cutShortArea = comparison.append("div")
        .style("flex", "1")
        .style("min-width", "0");
    const otherShowsArea = comparison.append("div")
        .style("flex", "1")
        .style("min-width", "0");

    Promise.all([
        d3.csv("data/cutshort.csv"),
        d3.csv("data/other_shows.csv")
    ]).then(([cutShortRows, otherShowsRows]) => {
        const cutShortData = getStreamingServiceCounts(cutShortRows);
        const otherShowsData = getStreamingServiceCounts(otherShowsRows);
        const sharedMax = d3.max(cutShortData.concat(otherShowsData), d => d.count);

        drawStreamingServicesChart(
            cutShortArea,
            cutShortData,
            "CUT SHORT / DIRECT TO STREAMING",
            sharedMax
        );
        barChartOtherStreamingServices(otherShowsArea, otherShowsData, sharedMax);
    });
}

function barChartOtherStreamingServices(area, data, sharedMax) {
    drawStreamingServicesChart(
        area,
        data,
        "OTHER SHOWS / DIRECT TO STREAMING",
        sharedMax
    );
}

function getStreamingServiceCounts(rows) {
    const serviceCounts = d3.rollups(
        rows.filter(d => d.distribution_type &&
            d.distribution_type.trim() === "Direct to streaming" &&
            d.debut_network_or_platform),
        v => v.length,
        d => d.debut_network_or_platform.trim()
    ).map(([service, count]) => ({service, count}));

    const otherCount = d3.sum(
        serviceCounts.filter(d => d.count <= 3 || d.service.toLowerCase() === "other"),
        d => d.count
    );

    return [
        ...serviceCounts.filter(d => d.count > 3 && d.service.toLowerCase() !== "other"),
        ...(otherCount ? [{service: "Other", count: otherCount}] : [])
    ].sort((a, b) => d3.descending(a.count, b.count));
}

function drawStreamingServicesChart(area, data, subtitle, sharedMax) {
    const width = 700;
    const height = 480;
    const margin = {top: 72, right: 20, bottom: 90, left: 70};
    const colors = {
        accent: "#e5b567", text: "#f2edf7", muted: "#ada5bf", border: "#262037"
    };

    const svg = area.append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("width", "100%")
        .style("font-family", "'Bebas Neue', sans-serif");

    const x = d3.scaleBand()
        .domain(data.map(d => d.service))
        .range([margin.left, width - margin.right])
        .padding(0.2);

    const y = d3.scaleLinear()
        .domain([0, sharedMax]).nice()
        .range([height - margin.bottom, margin.top]);

    svg.append("text")
        .attr("x", margin.left)
        .attr("y", 24)
        .attr("fill", colors.text)
        .style("font-size", "22px")
        .style("letter-spacing", "1px")
        .text("CANCELLATIONS BY STREAMING SERVICE");
    svg.append("text")
        .attr("x", margin.left)
        .attr("y", 52)
        .attr("fill", colors.accent)
        .style("font-size", "16px")
        .style("letter-spacing", "2px")
        .text(subtitle);

    const bars = svg.selectAll("rect.bar")
        .data(data)
        .join("rect")
        .attr("class", "bar")
        .attr("x", d => x(d.service))
        .attr("width", x.bandwidth())
        .attr("y", y(0))
        .attr("height", 0)
        .attr("rx", 3)
        .attr("fill", colors.accent)
        .style("cursor", "pointer");

    bars.append("title").text(d => `${d.service}: ${d.count} shows`);

    bars.transition().duration(800)
        .attr("y", d => y(d.count))
        .attr("height", d => y(0) - y(d.count));

    svg.selectAll(".value")
        .data(data)
        .join("text")
        .attr("class", "value")
        .attr("x", d => x(d.service) + x.bandwidth() / 2)
        .attr("y", d => y(d.count) - 8)
        .attr("text-anchor", "middle")
        .attr("fill", colors.text)
        .style("font-size", "16px")
        .attr("opacity", 0)
        .text(d => d.count)
        .transition().duration(500)
        .attr("opacity", 1);

    bars.on("mouseover", (event, d) => {
            svg.selectAll("rect.bar").attr("opacity", b => b.service === d.service ? 1 : 0.3);
            svg.selectAll(".value").attr("opacity", b => b.service === d.service ? 1 : 0.3);
        })
        .on("mouseout", () => {
            svg.selectAll("rect.bar").attr("opacity", 1);
            svg.selectAll(".value").attr("opacity", 1);
        });

    svg.append("g")
        .attr("transform", `translate(0, ${height - margin.bottom})`)
        .call(d3.axisBottom(x).tickSize(0).tickPadding(10))
        .call(g => g.select(".domain").attr("stroke", colors.border))
        .selectAll("text")
        .attr("transform", "rotate(-35)")
        .attr("text-anchor", "end")
        .attr("fill", colors.muted)
        .style("font-size", "15px");

    svg.append("g")
        .attr("transform", `translate(${margin.left}, 0)`)
        .call(d3.axisLeft(y).ticks(6).tickSize(0).tickPadding(10))
        .call(g => g.select(".domain").remove())
        .selectAll("text")
        .attr("fill", colors.muted)
        .style("font-size", "14px");

    svg.append("text")
        .attr("transform", "rotate(-90)")
        .attr("x", -(height - margin.bottom + margin.top) / 2)
        .attr("y", 16)
        .attr("text-anchor", "middle")
        .attr("fill", colors.muted)
        .style("font-size", "14px")
        .style("letter-spacing", "1px")
        .text("SHOWS");
}
