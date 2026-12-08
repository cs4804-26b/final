
let comparisonMode = false;
let selectedShows = [];
let isTransitioning = false;

const maxComparison = 5;

const comparisonColors = [
    "#e5b567",
    "#bc9aed",
    "#78c7be",
    "#ed9292",
    "#91b5ef"
];

function setupComparison() {
    d3.select("#compare-toggle")
        .on("click", enterComparison);

    d3.select("#exit-comparison")
        .on("click", exitComparison);

    d3.select("#randomize-comparison")
        .on("click", randomizeComparison);
}

function selectRandomShows() {
    const indices = d3.range(shows.length);

    selectedShows = d3.shuffle(indices)
        .slice(0, maxComparison);
}

async function enterComparison() {
    if (isTransitioning || comparisonMode || !shows.length) {
        return;
    }

    isTransitioning = true;
    comparisonMode = true;

    try {
        selectRandomShows();

        const blocks = d3.select("#show-grid")
            .selectAll(".show-block");

        blocks.interrupt()
            .attr("opacity", 1);

        blocks.classed("selected", false);

        blocks.classed("comparison-selected",
            (d, i) => selectedShows.includes(i))
            .style("--comparison-color", (d, i) => {
                const position = selectedShows.indexOf(i);

                return position >= 0
                    ? comparisonColors[position]
                    : null;
            });

        await blocks.transition()
            .delay(400)
            .duration(800)
            .ease(d3.easeCubicInOut)
            .attr("opacity", (d, i) => {
                return selectedShows.includes(i) ? 1 : 0;
            })
            .end();

        await d3.select("#container")
            .transition()
            .duration(500)
            .style("opacity", 0)
            .end();

        d3.select("#container")
            .property("hidden", true);

        createComparison();

        const comparison = d3.select("#comparison-section")
            .property("hidden", false)
            .style("opacity", 0);

        window.scrollTo(0, 0);

        await comparison.transition()
            .duration(600)
            .ease(d3.easeCubicOut)
            .style("opacity", 1)
            .end();

    } catch (error) {
        console.error("Comparison transition failed:", error);
        restoreExplorer();
    } finally {
        isTransitioning = false;
    }
}

async function exitComparison() {
    if (isTransitioning || !comparisonMode) {
        return;
    }

    isTransitioning = true;

    try {
        await d3.select("#comparison-section")
            .transition()
            .duration(500)
            .style("opacity", 0)
            .end();

        restoreExplorer();

        const container = d3.select("#container")
            .style("opacity", 0);

        window.scrollTo(0, 0);

        await container.transition()
            .duration(600)
            .ease(d3.easeCubicOut)
            .style("opacity", 1)
            .end();

    } catch (error) {
        console.error("Exit transition failed:", error);
        restoreExplorer();
    } finally {
        isTransitioning = false;
    }
}

function restoreExplorer() {
    comparisonMode = false;
    selectedShows = [];

    d3.select("#comparison-section")
        .interrupt()
        .property("hidden", true);

    d3.select("#container")
        .interrupt()
        .property("hidden", false)
        .style("opacity", 1);

    d3.select("#show-grid")
        .selectAll(".show-block")
        .interrupt()
        .classed("comparison-selected", false)
        .style("--comparison-color", null)
        .attr("opacity", 1);

    selectShow(selectedIndex >= 0 ? selectedIndex : 0);
}

async function randomizeComparison() {
    if (isTransitioning || !comparisonMode) {
        return;
    }

    isTransitioning = true;

    const grid = d3.select("#comparison-grid");

    try {
        await grid.transition()
            .duration(350)
            .style("opacity", 0)
            .end();

        selectRandomShows();
        createComparison();

        await grid.transition()
            .duration(600)
            .ease(d3.easeCubicOut)
            .style("opacity", 1)
            .end();

    } catch (error) {
        console.error("Randomization failed:", error);
        grid.interrupt().style("opacity", 1);
    } finally {
        isTransitioning = false;
    }
}

function createComparison() {
    const comparisonData = selectedShows.map(index => ({
        ...shows[index],
        originalIndex: index
    }));

    const cards = d3.select("#comparison-grid")
        .selectAll(".comparison-card")
        .data(comparisonData, d => d.originalIndex)
        .join("div")
        .attr("class", "comparison-card")
        .style("--card-color",
            (d, i) => comparisonColors[i]);

    cards.selectAll("*").remove();

    cards.append("img")
        .attr("class", "comparison-poster")
        .attr("src", d => d.poster_url
            ? d.poster_url.replace("/w92/", "/w342/")
            : null)
        .attr("alt", d => d.title || d.show)
        .property("hidden", d => !d.poster_url);

    cards.append("h3")
        .text(d => d.show || d.title);

    cards.each(function(show) {
        const information = [
            ["Genre", show.genres],
            ["Number of Seasons", show.number_of_seasons],
            ["Age Rating", show.age_rating],
            ["Platform", show.debut_network_or_platform],
            ["Distribution", show.distribution_type],
            ["Cut Short", formatBoolean(show.isCutShort)],
            ["Cliffhanger", formatBoolean(show.hasCliffhanger)]
        ];

        const rows = d3.select(this)
            .selectAll(".comparison-info")
            .data(information)
            .join("p")
            .attr("class", "comparison-info");

        rows.append("strong")
            .text(d => d[0]);

        rows.append("span")
            .text(d => d[1] || "N/A");
    });
}