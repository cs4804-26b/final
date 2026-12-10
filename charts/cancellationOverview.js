async function cancellationOverview(chartArea) {
   const [cutShortData, otherShowsData] = await Promise.all([
        d3.csv("data/cutshort.csv"),
        d3.csv("data/other_shows.csv")
    ]);

    const columns = 53;
    const padding = 2;
    const chartWidth = chartArea.node().clientWidth - 20;
    const width = chartWidth;
    const posterWidth = (width - padding * (columns - 1)) / columns;
    const posterHeight = posterWidth * 1.5;

    const cutShortShows = cutShortData.map((d, i) => ({
        ...d,
        originalIndex: i,
        isCutShort: true
    }));

    const otherShows = otherShowsData.map((d, i) => ({
        ...d,
        originalIndex: i,
        isCutShort: false
    }));

    const shows = d3.shuffle([...cutShortShows, ...otherShows]);

    shows.forEach((d, i) => {
        d.originalIndex = i;
    });

    const cutShortCount = shows.filter(d => d.isCutShort).length;
    const totalCount = shows.length;
    const otherCount = totalCount - cutShortCount;
    const percentage = ((cutShortCount / totalCount) * 100).toFixed(1);

    const rows = Math.ceil(totalCount / columns);
    const height = rows * (posterHeight + padding) + 10;

    function position(i) {
        const x = (i % columns) * (posterWidth + padding);
        const y = Math.floor(i / columns) * (posterHeight + padding);
        return `translate(${x}, ${y})`;
    }

    const heading = chartArea.append("h1")
        .style("font-size", "36px")
        .style("letter-spacing", "2px")
        .style("margin-bottom", "10px")
        .text(`We Sampled ${totalCount} Shows`);

    const description = chartArea.append("p")
        .style("color", "#ada5bf")
        .style("margin-top", "0")
        .text(`${cutShortCount} television shows were canceled`);

    const svg = chartArea.append("svg")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .style("width", "100%")
        .style("overflow", "hidden");

    const posters = svg.selectAll("g.overview-poster")
        .data(shows)
        .join("g")
        .attr("class", "overview-poster")
        .attr("transform", (d, i) => position(i))
        .attr("opacity", 0);

    posters.append("rect")
        .attr("width", posterWidth)
        .attr("height", posterHeight)
        .attr("rx", 1)
        .attr("fill", "#39334b");

    posters.append("image")
        .attr("href", d => d.poster_url)
        .attr("width", posterWidth)
        .attr("height", posterHeight)
        .attr("preserveAspectRatio", "xMidYMid slice");

    await posters.transition()
        .duration(1000)
        .delay((d, i) => (i % columns) * 20)
        .attr("opacity", 1)
        .end()
        .catch(() => {});

    if (!svg.node()?.isConnected) return;

    await new Promise(resolve => setTimeout(resolve, 1500));
    if (!svg.node()?.isConnected) return;

    heading.text("Which Shows Were Cut Short?");

    description.text(
        "Shows that were cut short gradually fade away."
    );

    await posters.transition()
        .duration(1600)
        .attr("opacity", d => d.isCutShort ? 0.12 : 1)
        .end()
        .catch(() => {});

    if (!svg.node()?.isConnected) return;

    await new Promise(resolve => setTimeout(resolve, 1000));
    if (!svg.node()?.isConnected) return;

    const reordered = [...shows].sort((a, b) => {
        return Number(a.isCutShort) - Number(b.isCutShort)
            || a.originalIndex - b.originalIndex;
    });

    const newPositions = new Map(
        reordered.map((d, i) => [d.originalIndex, i])
    );

    posters.filter(d => !d.isCutShort).raise();

    await posters.transition()
        .duration(2200)
        .delay(d => (d.originalIndex % columns) * 10)
        .ease(d3.easeCubicInOut)
        .attrTween("transform", function(d) {
            return d3.interpolateString(
                this.getAttribute("transform"),
                position(newPositions.get(d.originalIndex))
            );
        })
        .attr("opacity", d => d.isCutShort ? 0.12 : 1)
        .end()
        .catch(error => console.error("Transition error:", error));

    if (!svg.node()?.isConnected) return;

    heading.text("Shows Cut Short");

    description.text(`${cutShortCount} of ${totalCount} shows were cut short (${percentage}%).`);

    d3.select("#sidebar-content")
        .html(`
            <div style="color:#e5b567;font-size:48px;font-family:'Bebas Neue', sans-serif; line-height:1;">
                ${percentage}%
            </div>
            <p style="margin-top:8px;">
                of the shows in this dataset were cut short.
            </p>

            <div style="margin-top:24px;">
                <span style="color:#e5b567;">■</span>
                Cut short: ${cutShortCount}
            </div>

            <div style="margin-top:12px;">
                <span style="opacity:0.3;">■</span>
                Other shows: ${otherCount}
            </div>

            <p style="color:#ada5bf;margin-top:30px;">
                Next, we look at what patterns might help explain why some shows were cut short.
            </p>
        `);
}