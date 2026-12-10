let shows = [];
let selectedIndex = -1;

d3.json("../data/cutshort.json").then(cutshortShows => {
    return d3.json("../data/other_shows.json").then(otherShows => {
        shows = [...cutshortShows, ...otherShows];
    });
}).then(() => {

    console.log("Shows loaded:", shows.length);

    createGrid();
    setupNavigation();
    setupComparison();
    selectShow(0);

}).catch(error => {
    console.error("Error loading show data:", error);
});

function createGrid() {
    const columns = 53;
    const blockWidth = 16;
    const blockHeight = 23;
    const gap = 4;

    const rows = Math.ceil(shows.length / columns);

    const width = columns * (blockWidth + gap);
    const height = rows * (blockHeight + gap);

    const svg = d3.select("#show-grid")
        .attr("viewBox", `0 0 ${width} ${height}`)

    svg.selectAll("*").remove();

    const blocks = svg.selectAll(".show-block")
        .data(shows)
        .join("g")
        .attr("class", "show-block")
        .attr("transform", (d, i) => {
            const y = Math.floor(i / columns) * (blockHeight + gap);

            return `translate(${-width}, ${y})`;
        })
        .attr("opacity", 0)
        .attr("tabindex", 0)
        .attr("role", "button")
        .attr("aria-label", d => d.show || d.title)
        .on("click", (event, d) => {
            handleShowClick(d);
        })
        .on("keydown", (event, d) => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                handleShowClick(d);
            }
        });

    blocks.append("rect")
        .attr("width", blockWidth)
        .attr("height", blockHeight)
        .attr("class", "poster-background")
        .style("fill", "none")
        .style("pointer-events", "none");;

    blocks.filter(d => d.poster_url)
        .append("image")
        .attr("href", d => d.poster_url)
        .attr("width", blockWidth)
        .attr("height", blockHeight)
        .attr("preserveAspectRatio", "xMidYMid meet");

    blocks.append("rect")
        .attr("width", blockWidth)
        .attr("height", blockHeight)
        .attr("class", "poster-border");

    blocks.append("title")
        .text(d => d.show || d.title);

    blocks.transition()
        .delay((d, i) => (i % columns) * 25)
        .duration(1200)
        .ease(d3.easeCubicOut)
        .attr("opacity", 1)
        .attr("transform", (d, i) => {
            const x = (i % columns) * (blockWidth + gap);
            const y = Math.floor(i / columns) * (blockHeight + gap);

            return `translate(${x}, ${y})`;
        });
}

function handleShowClick(show) {

    if (comparisonMode || isTransitioning) {
        return;
    }

    selectShow(shows.indexOf(show));
}

function selectShow(index) {
    if (index < 0 || index >= shows.length) {
         return;
    }

    selectedIndex = index;

    const show = shows[index];

    d3.select("#show-grid")
        .selectAll(".show-block")
        .classed("selected", (d, i) => i === index)
        .attr("aria-pressed", (d, i) => i === index);

    d3.select("#show-title").text(show.show);
    d3.select("#show-counter").text(`${index + 1} / ${shows.length}`);

    updateInformation(show);

    d3.select("#prev").property("disabled", index === 0);
    d3.select("#next").property("disabled", index === shows.length - 1);
}

function updateInformation(show) {
    const showInfo = d3.select("#show-info");
    showInfo.selectAll("img.show-poster")
        .data(show.poster_url ? [show] : [])
        .join("img")
        .attr("class", "show-poster")
        .attr("src", d => d.poster_url.replace("/w92/", "/w342/"))
        .attr("alt", d => `${d.show || d.title} poster`)
        .lower();

    const information = [
        ["Genre", show.genres],
        ["Number of Seasons", show.number_of_seasons],
        ["Age Rating", show.age_rating],
        ["Platform", show.debut_network_or_platform],
        ["Distribution", show.distribution_type],
        ["Cut Short", formatBoolean(show.isCutShort)],
        ["Cliffhanger", formatBoolean(show.hasCliffhanger)]
    ];

    const rows = showInfo.selectAll("p").data(information).join("p");

    rows.selectAll("*").remove();
    rows.append("strong").text(d => d[0] + ": ");
    rows.append("span").text(d => d[1] || "N/A");
}

function formatBoolean(value) {
    if (value === "1") {
        return "Yes";
    } else if (value === "0") {
        return "No";
    }

    return "N/A";
}

d3.select("#prev")
    .on("click", () => {
        selectShow(selectedIndex - 1);
    });

d3.select("#next")
    .on("click", () => {
        selectShow(selectedIndex + 1);
    });

function setupNavigation() {
    d3.select("#prev")
        .on("click", () => {
            selectShow(selectedIndex - 1);
        });

    d3.select("#next")
        .on("click", () => {
            selectShow(selectedIndex + 1);
        });
}

document.querySelector(".back-home").addEventListener("click", event => {
    if (document.referrer && new URL(document.referrer).pathname.endsWith("/index.html")) {
        event.preventDefault();
        window.history.back();
    }
});