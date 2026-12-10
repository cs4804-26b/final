function seasonsChart(area) {
  const width = 900;
  const height = 680;
  const margin = { top: 20, right: 20, bottom: 25, left: 170 };

  const blockWidth = 14;
  const blockHeight = 20;
  const gap = 3;
  const rowPadding = 14;

  area.selectAll("*").remove();

  const svg = area.append("svg")
    .attr("viewBox", `0 0 ${width} ${height}`)
    .attr("width", "100%")
    .style("font-family", "'Bebas Neue', sans-serif");

  d3.csv("data/cutshort.csv").then(rows => {
    const shows = rows.filter(d => d.number_of_seasons && +d.number_of_seasons > 0)
      .map(d => ({
        ...d,
        seasons: +d.number_of_seasons
      }));

    // Initial unified grid coordinates
    const gridCols = Math.floor((width - 40) / (blockWidth + gap));
    shows.forEach((d, i) => {
      d.gridX = 20 + (i % gridCols) * (blockWidth + gap);
      d.gridY = margin.top + Math.floor(i / gridCols) * (blockHeight + gap);
    });

    // Group by number_of_seasons and lay out horizontal rows
    const grouped = d3.groups(shows, d => d.seasons).sort((a, b) => d3.ascending(a[0], b[0]));

    const availableRowWidth = width - margin.left - margin.right;
    const maxPerRow = Math.max(1, Math.floor((availableRowWidth + gap) / (blockWidth + gap)));

    let currentY = margin.top;
    const rowLayouts = grouped.map(([season, items]) => {
        const subRows = Math.ceil(items.length / maxPerRow);
        const bandHeight = subRows * (blockHeight + gap) - gap;
        const rowStartY = currentY;

        items.forEach((d, idx) => {
            const col = idx % maxPerRow;
            const r = Math.floor(idx / maxPerRow);
            d.rowX = margin.left + col * (blockWidth + gap);
            d.rowY = rowStartY + r * (blockHeight + gap);
        });

        currentY += bandHeight + rowPadding;

        return {
            season,
            count: items.length,
            y: rowStartY,
            height: bandHeight
        };
    });

    // Adjust viewBox height dynamically if rows need more vertical space
    const neededHeight = Math.max(height, currentY + margin.bottom);
    svg.attr("viewBox", `0 0 ${width} ${neededHeight}`);

    // Row labels ("1 Season: 243 shows") hidden until grouped
    const rowLabels = svg.append("g")
        .attr("class", "season-row-labels")
        .attr("opacity", 0);

    rowLabels.selectAll(".row-label")
        .data(rowLayouts)
        .join("text")
        .attr("class", "row-label")
        .attr("x", margin.left - 12)
        .attr("y", d => d.y + Math.min(d.height / 2 + 5, blockHeight * 0.75))
        .attr("text-anchor", "end")
        .attr("fill", "#fff")
        .style("font-size", "16px")
        .text(d => {
            const seasonWord = d.season === 1 ? "Season" : "Seasons";
            const showWord = d.count === 1 ? "show" : "shows";
            return `${d.season} ${seasonWord}: ${d.count} ${showWord}`;
        });

    // Poster blocks starting in the unified grid
    const blocks = svg.selectAll(".show-block")
        .data(shows)
        .join("g")
        .attr("class", "show-block")
        .attr("transform", d => `translate(${d.gridX}, ${d.gridY})`)
        .attr("opacity", 0);

    blocks.append("rect")
        .attr("width", blockWidth)
        .attr("height", blockHeight)
        .attr("fill", "#1a1a1a");

    blocks.filter(d => d.poster_url)
        .append("image")
        .attr("href", d => d.poster_url)
        .attr("width", blockWidth)
        .attr("height", blockHeight)
        .attr("preserveAspectRatio", "xMidYMid slice");

    blocks.append("title")
        .text(d => `${d.show || d.title} (${d.seasons} ${d.seasons === 1 ? "season" : "seasons"})`);

    // Fade in as grid
    blocks.transition()
        .delay((d, i) => (i % gridCols) * 15)
        .duration(600)
        .attr("opacity", 1);

    let isGrouped = false;

    function setGroupedState(groupedState) {
        isGrouped = groupedState;

        blocks.transition()
            .duration(1100)
            .ease(d3.easeCubicInOut)
            .attr("transform", d =>
                isGrouped
                    ? `translate(${d.rowX}, ${d.rowY})`
                    : `translate(${d.gridX}, ${d.gridY})`
            );

        rowLabels.transition()
            .duration(700)
            .delay(isGrouped ? 450 : 0)
            .attr("opacity", isGrouped ? 1 : 0);
    }

    // Transition from grid into season rows shortly after opening
    setTimeout(() => {
        if (!isGrouped) setGroupedState(true);
    }, 1600);
  });
}