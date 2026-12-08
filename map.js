import * as d3 from "https://cdn.jsdelivr.net/npm/d3@7/+esm";

/** @type {HTMLCanvasElement} */
let canvas;
/** @type {CanvasRenderingContext2D} */
let context;
/** @type {d3.Simulation} */
let simulation;

/** @type {number} */
let scale = 1;
/** @type {number[]} */
let position = [0, 0];

const onClicks = new Set();

/** @type {number[]?} */
let mouseDownPos = null;



const EDGES_FILE = "edges-placeholder.csv" // Path to precomputed edges file
const NODE_RADIUS = 20; //TO DO: have node radius correspond to movie popularity (setting a default radius for now) */
const NO_COLLECTION_COLOR = "#e2b18b"; //color of nodes and links not part of a collection


/** Maps a collection id to a distinct color @type {d3.ScaleOrdinal} */
const collectionColor = d3.scaleOrdinal(d3.schemeSet3); //change scheme category to change collection colors
/** Maps link weight to link length (higher weight -> shorter link length) @type {d3.ScaleContinuous} */
let distanceScale;
/** maps link weight to spring length (higher weight -> stronger pull) @type {d3.ScaleContinuous}*/
let strengthScale;
/** Maps a link weight to a line width @type {d3.ScaleContinuous}*/
let widthScale;

// TO REPLACE?
// const nodes = [
//   { name: "a", r: 50, x: 100, y: 50 },
//   { name: "b", r: 30, x: 50, y: 50 },
//   { name: "c", r: 30, x: 100, y: 100 },
// ];
// const links = [
//   { source: 0, target: 1, strength: 5 },
//   { source: 0, target: 2, strength: 10 },
// ];
// const points = [];

//Info about nodes, links, and points
/** @type {{id: number, r: number, collection: number?}[]} */
const nodes = [];
/** @type {{source: number|Object, target: number|Object, weight: number, collection: number?}[]} */
const links = [];
const points = [];




/**
 * Gets the squared distance between two points.
 * @param x1 {number} X-coordinate of the first point.
 * @param y1 {number} Y-coordinate of the first point.
 * @param x2 {number} X-coordinate of the second point.
 * @param y2 {number} Y-coordinate of the second point.
 * @returns {number}
 */
const dist2 = (x1, y1, x2, y2) => (x1 - x2) ** 2 + (y1 - y2) ** 2;


/**
 * Loads the edges file, and builds the nodes and links arrays from it. 
 * A node is created for every movie id that appears in the file. 
 * A node belongs to a collection if any of its edges has a collection id.
 * @param file {string} Path to the edges CSV
 * @returns {Promise<void>}
 */
const loadEdges = async file => {
  const rows = await d3.csv(file, d3.autoType); //parses CSV and waits until finished. Turns numbers into numbers and empty cells into null
  const nodesById = new Map(); //lookup table from movie ID to node object

  /**
   * Gets the node with the given id, creating it if it does not exist yet
   * @param id {number} Movie id.
   * @returns {Object}
   */
  const getNode = id => {
    if (!nodesById.has(id)) { //if node doesn't exist
      const node = { id: id, r: NODE_RADIUS, collection: null }; // build the node object {id, r (radius), collection}
      nodesById.set(id, node); //save node in lookup table
      nodes.push(node); //appends node to end of 'nodes' array
    }
    return nodesById.get(id);
  };

  for (const row of rows) { //loop over every each
    const source = getNode(row.source);
    const target = getNode(row.target);
    if (row.collection != null) { 
      //put collectionID on both nodes if row.collection is not null
      source.collection = row.collection;
      target.collection = row.collection;
    }
    // source and target stay as ids here. forceLink swaps them for the nodes
    links.push({ //add the edge to the 'links' array
      source: row.source,
      target: row.target,
      weight: row.weight,
      collection: row.collection,
    });
  }
};

/**
 * Gets the color for a collection id.
 * @param collection {number?} Collection id, or null if there is none.
 * @returns {string}
 */
const colorOf = collection =>
  collection == null ? NO_COLLECTION_COLOR : collectionColor(collection);

/**
 * Gets a color with a different opacity. Used for drawLink
 * @param color {string} Any CSS color.
 * @param opacity {number} Opacity from 0 to 1.
 * @returns {string} The color as a CSS rgba string.
 */
const withAlpha = (color, opacity) =>
  d3.color(color).copy({ opacity: opacity }).formatRgb();

/**
 * Converts a point to canvas space.
 * @param x {number} X-coordinate of the point.
 * @param y {number} Y-coordinate of the point.
 * @returns {number[]} Array of x and y positions.
 */
const toCanvas = (x, y) => {
  return [
    x * scale - position[0] + canvas.width / 2,
    y * scale - position[1] + canvas.height / 2,
  ];
};

/**
 * Draws a node on the canvas.
 * @param node {{x: number, y: number, r: number}} The node to draw.
 */
const drawNode = node => {
  const [x, y] = toCanvas(node.x, node.y);
  const r = node.r * scale;
  context.beginPath();
  context.moveTo(x, y);
  context.arc(x, y, r, 0, Math.PI * 2, false);
  context.fillStyle = colorOf(node.collection);
  context.fill();
  context.fillStyle = "#000000";
  points.push({...node, x: x, y: y, r: r});
};

/**
 * Draws a link on the canvas.
 * @param link {{source: {x: number, y: number}, target: {x: number, y: number}, strength: number}} The link to draw.
 */
const drawLink = link => {
  const [sx, sy] = toCanvas(link.source.x, link.source.y);
  const [dx, dy] = toCanvas(link.target.x, link.target.y);
  context.beginPath();
  context.moveTo(sx, sy);
  context.lineTo(dx, dy);
  context.lineWidth = link.strength * scale;
  context.strokeStyle = link.collection == null //set link color to white
    ? "rgba(255, 255, 255, 1)"
    : withAlpha(colorOf(link.collection), 0.8);
  context.lineWidth = widthScale(link.weight) * scale;
  context.stroke();
};

/** Draws the nodes and links in the graph on the map canvas. */
const draw = _ => {
  context.clearRect(0, 0, canvas.width, canvas.height);
  points.splice(0, points.length);
  for (const link of links)
    drawLink(link);
  for (const node of nodes)
    drawNode(node);
};

/** Corrects the canvas rendering size to the actual visual size. */
const fillScreenWithCanvas = _ => {
  canvas.width = canvas.clientWidth;
  canvas.height = canvas.clientHeight;
  draw();
};

/** @param event {MouseEvent} */
const mapMouseDown = event => {
  mouseDownPos = [event.clientX, event.clientY];
};

/** @param event {MouseEvent} */
const mapMouseUp = event => {
  if (dist2(...mouseDownPos, event.clientX, event.clientY) < 9) {
    // cursor didn't move, this is a click
    const point = d3.least(points, point => {
      const d2 = (point.x - event.clientX) ** 2 + (point.y - event.clientY) ** 2;
      if (d2 < point.r ** 2) return d2;
    });
    if (point) {
      for (const listener of onClicks)
        listener(point);
      return;
    }
  }
};

/** @param event {MouseEvent} */
const mapMouseMove = event => {
  if (event.buttons & 1) {
    position[0] -= event.movementX;
    position[1] -= event.movementY;
    draw();
  }
};

/** @param event {WheelEvent} */
const mapWheel = event => {
  scale = Math.max(0.1, Math.min(10, scale + event.deltaY / 100));
  draw();
};

/**
 * @callback map.ClickListener
 * @param item {Object} The item which was clicked.
 */

/**
 * Adds a click listener to the map. The listener will be provided the point or
 * line which was clicked as its only argument.
 * @param listener {map.ClickListener} The listener to add.
 */
export const onClick = listener => onClicks.add(listener);

/** Sets up the map on the canvas with id="map". */
export const init = async _ => { //async to wait for CSV to finish loading
  canvas = document.getElementById("map");
  context = canvas.getContext("2d");
  if (context == null) {
    console.error("Failed to get canvas rendering context, cannot render map.");
    return;
  }

  await loadEdges(EDGES_FILE);


  /** Scale and weight calculations */

  //scales calculated/built after loading, since they depend on the largest weight in the file
  const maxWeight = d3.max(links, link => link.weight); //returns largest weight in thr array
  distanceScale = d3.scaleSqrt().domain([0, maxWeight]).range([300, 40]); //sqrt for length makes small weights look short enough
  strengthScale = d3.scaleLinear().domain([0, maxWeight]).range([0.05, 1]);
  widthScale = d3.scaleLinear().domain([0, maxWeight]).range([1, 8]);



  fillScreenWithCanvas();
  window.addEventListener("resize", fillScreenWithCanvas);

  /** Start physics */
  simulation = d3.forceSimulation(nodes)
    .force("link", d3.forceLink(links) //springs between connected nodes
      .id(node => node.id) //match numbers in source/target to nodes
      .distance(link => distanceScale(link.weight)) //resting length
      .strength(link => strengthScale(link.weight))) //how hard it pulls to the length
    .force("charge", d3.forceManyBody()) //force that makes every node repel every other node
    .force("collide", d3.forceCollide(node => node.r + 5)) //circles of radius r+5 can't overlap
    .force("center", d3.forceCenter()) //keep whole graph centered at (0,0)
    .on("tick", draw); //every physics step moves the nodes and then calls draw

  canvas.addEventListener("mousedown", mapMouseDown);
  canvas.addEventListener("mouseup", mapMouseUp);
  canvas.addEventListener("mousemove", mapMouseMove);
  window.addEventListener("wheel", mapWheel);
};
