import {
    loadInputs,
    runSimulation,
    DEFAULTS,
    dayToDate
} from "./model/model.js";
const excludedTerritories = new Set(["60", "66", "69", "72", "78"]);
const svg = d3.select("#usMap");
const tooltip = d3.select("#tooltip");
const statusText = document.getElementById("status");
const daySlider = document.getElementById("daySlider");
const playButton = document.getElementById("playButton");
let inputs;
let simulation;
let states;
let stateMarkers;
let currentDay = 0;
let isPlaying = false;
let playTimer = null;
let currentParams = { ...DEFAULTS };
let mapWidth = 960;
const mapHeight = 570;
const numberFormat = new Intl.NumberFormat("en-US");
const oneDecimal = new Intl.NumberFormat("en-US", {minimumFractionDigits: 1, maximumFractionDigits: 1});

//format simulation date
function formatDate(day) {
    return dayToDate(day).toLocaleDateString("en-US", {
        month: "long",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC"
    });
}

//update status message
function setStatus(message) {
    statusText.textContent = message;
}

//get daily case rate for state
function getCaseRate(fips, day) {
    return simulation.cases[fips]?.[day] ?? 0;
}


// Update the map
function updateMap() {
    if (!simulation || !stateMarkers) return;

    // Get case rates for all states
    const values = inputs.fips.map((fips) =>
        getCaseRate(fips, currentDay)
    );
    const maxRate = Math.max(1, d3.max(values) || 1);

    //scale marker size based on case rate 
    const radius = d3.scaleSqrt()
        .domain([0, maxRate])
        .range([2.5, 18]);

    // update marker sizes and colors
    stateMarkers
        .attr("r", (d) => radius(getCaseRate(d.id, currentDay)))
        .attr("fill", (d) => {
            const rate = getCaseRate(d.id, currentDay);
            return d3.interpolateReds(0.18 + 0.78 * (rate / maxRate));
        })
        .attr("opacity", (d) =>
            getCaseRate(d.id, currentDay) === 0 ? 0.35 : 0.92
        );

    updateDashboard();
}


// update national statistics
function updateDashboard() {
    const date = formatDate(currentDay);
    const nationalRate = simulation.national[currentDay] ?? 0;

    //calculate total population
    const totalPopulation = inputs.fips.reduce(
        (sum, fips) => sum + inputs.population[fips], 0
    );
    const estimatedCases = nationalRate * totalPopulation / 100000;

    //find the state with the highest case rate
    let highestState = { name: "—", rate: -1 };
    for (const feature of states.features) {
        const rate = getCaseRate(feature.id, currentDay);
        if (rate > highestState.rate) {
            highestState = {
                name: feature.properties.name,
                rate
            };
        }
    }

    //update dashboard value
    document.getElementById("dateDisplay").textContent = date;
    document.getElementById("dayCount").textContent =
        `Day ${currentDay + 1} of ${simulation.numDays}`;
    document.getElementById("nationalCases").textContent =
        numberFormat.format(Math.round(estimatedCases));
    document.getElementById("nationalRate").textContent =
        `${oneDecimal.format(nationalRate)} per 100k`;
    document.getElementById("topState").textContent = highestState.name;
    document.getElementById("topStateRate").textContent =
        `${oneDecimal.format(Math.max(0, highestState.rate))} cases per 100k`;

    daySlider.value = currentDay;
}


// Display state information when hovering over the map
function showTooltip(event, feature) {
    const rate = getCaseRate(feature.id, currentDay);
    const population = inputs.population[feature.id] || 0;
    const estimatedCases = rate * population / 100000;
    tooltip
        .style("display", "block")
        .html(`
            <strong>${feature.properties.name}</strong>
            Daily reported rate: ${oneDecimal.format(rate)} per 100k<br>
            Estimated reported cases: ${numberFormat.format(Math.round(estimatedCases))}
        `);
    moveTooltip(event);
}

// Move tooltip with the mouse
function moveTooltip(event) {
    const mapBounds = document.getElementById("mapWrap").getBoundingClientRect();
    tooltip
        .style("left", `${event.clientX - mapBounds.left + 12}px`)
        .style("top", `${event.clientY - mapBounds.top + 12}px`);
}

//hide tooltip when leaving a state marker
function hideTooltip() {
    tooltip.style("display", "none");
}


//Draw the map
function drawMap(topology) {
    //keeps the 50 states (Removes the five territories)
    const statesObject = {
        ...topology.objects.states,
        geometries: topology.objects.states.geometries.filter(
            (geometry) =>
                !excludedTerritories.has(String(geometry.id).padStart(2, "0"))
        )
    };

    //convert TopoJSON into geographic features 
    states = topojson.feature(topology, statesObject);
    mapWidth = Math.max(
        320,
        document.getElementById("mapWrap").clientWidth
    );

    //Create map projection 
    const projection = d3.geoAlbersUsa()
        .fitExtent(
            [[18, 18], [mapWidth - 18, mapHeight - 18]],
            states
        );
    const path = d3.geoPath(projection);

    //set SVG dimensions
    svg
        .attr("viewBox", `0 0 ${mapWidth} ${mapHeight}`)
        .attr("preserveAspectRatio", "xMidYMid meet");
    svg.selectAll("*").remove();

    //draw state boundaries
    svg.append("g")
        .selectAll("path")
        .data(states.features)
        .join("path")
        .attr("class", "state-shape")
        .attr("d", path)
        .append("title")
        .text((d) => d.properties.name);

    //calculate state marker positions (Alaska and Hawaii use inset map positions)
    const markerData = states.features
        .map((feature) => ({
            id: String(feature.id).padStart(2, "0"),
            properties: feature.properties,
            point: path.centroid(feature)
        }))
        .filter((d) =>
            Number.isFinite(d.point[0]) &&
            Number.isFinite(d.point[1])
        );

    //draw state infetion marker
    stateMarkers = svg.append("g")
        .selectAll("circle")
        .data(markerData)
        .join("circle")
        .attr("class", "state-marker")
        .attr("cx", (d) => d.point[0])
        .attr("cy", (d) => d.point[1])
        .attr("r", 2.5)
        .on("pointerenter", (event, d) => {
            showTooltip(event, {
                id: d.id,
                properties: d.properties
            });
        })
        .on("pointermove", moveTooltip)
        .on("pointerleave", hideTooltip);

    updateMap();
}

//run SEIR simulation again with updated parameters 
function rerunSimulation() {
    setStatus("Running simulation…");

    simulation = runSimulation(currentParams, inputs);

    setStatus("Simulation ready");
    updateMap();
}

//update parameter slider value
function updateControlOutputs() {
    document.getElementById("r0Value").textContent =
        Number(currentParams.r0).toFixed(1);
    document.getElementById("incubationDaysValue").textContent =
        `${currentParams.incubationDays} days`;
    document.getElementById("infectiousDaysValue").textContent =
        `${currentParams.infectiousDays} days`;
    document.getElementById("vaccinationCoverageValue").textContent =
        `${Math.round(currentParams.vaccinationCoverage * 100)}%`;
    document.getElementById("travelRestrictionValue").textContent =
        `${Math.round(currentParams.travelRestriction * 100)}%`;
}

//connect simulation parameter controls
function connectControls() {
    const controlKeys = [
        "r0",
        "incubationDays",
        "infectiousDays",
        "vaccinationCoverage",
        "travelRestriction"
    ];
    for (const key of controlKeys) {
        const control = document.getElementById(key);

        control.addEventListener("input", () => {
            currentParams[key] = Number(control.value);

            updateControlOutputs();
            rerunSimulation();
        });
    }

    updateControlOutputs();
}


//stop playback
function stopPlayback() {
    isPlaying = false;
    playButton.textContent = "Play";

    if (playTimer !== null) {
        clearInterval(playTimer);
        playTimer = null;
    }
}


//start playback
function startPlayback() {
    if (currentDay >= simulation.numDays - 1) {
        currentDay = 0;
        updateMap();
    }
    isPlaying = true;
    playButton.textContent = "Pause";
    playTimer = setInterval(() => {
        if (currentDay >= simulation.numDays - 1) {
            stopPlayback();
            return;
        }
        currentDay += 1;
        updateMap();
    }, 120);
}


//Connect timeline controls
function connectTimeline() {
    daySlider.max = simulation.numDays - 1;
    daySlider.addEventListener("input", () => {
        stopPlayback();

        currentDay = Number(daySlider.value);
        updateMap();
    });
    playButton.addEventListener("click", () => {
        if (isPlaying) {
            stopPlayback();
        } else {
            startPlayback();
        }
    });
}

//load map and simulation data
async function initialize() {
    try {
        setStatus("Loading data…");

        //load simulation input data
        inputs = await loadInputs();

        //load US geographic data
        const topologyResponse = await fetch(
            "./data/rawData/states-10m.json"
        );
        if (!topologyResponse.ok) {
            throw new Error(
                `Could not load states-10m.json (${topologyResponse.status})`
            );
        }

        const topology = await topologyResponse.json();

        // Set default simulation parameters
        currentParams = {
            ...DEFAULTS,
            numDays: inputs.numDays
        };
        //run initial simulation
        simulation = runSimulation(currentParams, inputs);

        //draw map and connect controls
        drawMap(topology);
        connectControls();
        connectTimeline();
        setStatus("Simulation ready");

    } catch (error) {
        console.error(error);
        setStatus("Could not load the map or simulation data");
        document.getElementById("dateDisplay").textContent =
            "Map unavailable";
    }
}

// load map when page opens
initialize();