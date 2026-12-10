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

let cssWidth = 0; // canvas size in CSS pixels
let cssHeight = 0;

let time = 0; // ms timestamp, drives the glow pulse
let hovered = null; // node under the cursor
let animating = false; // prevents starting two loops

const EDGES_FILE = "./edges-placeholder.csv" // Path to precomputed edges file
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

/** @type {{name: string, id: number}[]} */
let selActors = null;
/** @type {string[]} */
let selGenres = null;
/** @type {number} */
let selCollection = null;
/** @type {number} */
let currentNode = null;

class Movie {
  /** @type {{name: string, id: number}[]} */
  actors;
  /** @type {string[]} */
  genres;
  /** @type {number} */
  id;
  /** @type {string} */
  overview;
  /** @type {number} */
  popularity;
  /** @type {Date} */
  released;
  /** @type {string} */
  title;
  /** @type {number} */
  score;
  /** @type {number} */
  votes;
  /** @type {{id: number, name: string}?} */
  collection;

  /** @type {number} Simulation space radius. */
  r;
  /** @type {number} Simulation space x-coordinate. */
  x;
  /** @type {number} Simulation space y-coordinate. */
  y;
  /** @type {number} Simulation space x-velocity. */
  vx;
  /** @type {number} Simulation space y-velocity. */
  vy;

  /** @type {number} Canvas space radius. */
  cr;
  /** @type {number} Canvas space x-coordinate. */
  cx;
  /** @type {number} Canvas space y-coordinate. */
  cy;

  constructor(object) {
    this.hover = 0; // 0 = not hovered, 1 = fully hovered
    this.actors = [];
    this.actors.push({ name: object.actor_name, id: +object.actor_id });
    this.genres = object.genres.split("|");
    this.id = +object.id;
    this.overview = object.overview;
    this.popularity = +object.popularity;
    this.released = new Date(+object.release_year, +object.release_month);
    this.title = object.title;
    this.score = +object.vote_average;
    this.votes = +object.vote_count;
    this.collection = object.collection_id
      ? this.collection = { id: +object.collection_id, name: object.collection_name }
      : null;
    this.r = 5 + 2 * Math.sqrt(this.popularity);
  }

  addData(object) {
    this.actors.push({ name: object.actor_name, id: object.actor_name })
  }
}

class Link {
  /** @type {number | Movie} */
  source;
  /** @type {number | Movie} */
  target;
  /** @type {number} */
  weight;
  /** @type {{id: number, name: string}?} */
  collection;

  constructor(object) {
    this.source = +object.source;
    this.target = +object.target;
    this.weight = +object.weight;
    this.collection = object.collection || null;
  }
}

/** @type {Movie[]} */
const nodes = [];
/** @type {Link[]} */
const links = [];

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
 * Loads movies from a URL.
 * @param url {string} The URL to load from.
 */
const loadMovies = async url => {
  const csv = await d3.csv(url);
  const map = new Map();
  for (const row of csv) {
    if (!map.has(row.id))
      map.set(row.id, new Movie(row));
    else
      map.get(row.id).addData(row);
  }
  for (const node of map.values())
    nodes.push(node);
};

/**
 * Loads the edges file, and builds the nodes and links arrays from it. 
 * A node is created for every movie id that appears in the file. 
 * A node belongs to a collection if any of its edges has a collection id.
 * @param file {string} Path to the edges CSV
 * @returns {Promise<void>}
 */
const loadEdges = async file => {
  const rows = await d3.csv(file, d3.autoType); //parses CSV and waits until finished. Turns numbers into numbers and empty cells into null
  for (const row of rows)
    links.push(new Link(row));
};

/**
 * Gets the color for a collection id.
 * @param collection {number?} Collection id, or null if there is none.
 * @returns {string}
 */
const colorOf = collection =>
  collection == null ? NO_COLLECTION_COLOR : collectionColor(collection.id);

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
    (x - position[0]) * scale + cssWidth / 2,
    (y - position[1]) * scale + cssHeight / 2,
  ];
};

/**
 * Draws a node on the canvas.
 * @param node {Movie} The node to draw.
 */
const drawNode = node => {
  [node.cx, node.cy] = toCanvas(node.x, node.y);
  node.cr = node.r * scale;

  let color = d3.lab(colorOf(node.collection));

  // if we're in the actors selection, draw a glow
  let inSelection = selActors === null && selGenres === null;
  if (selActors && node.actors.some(n => selActors.some(s => s.id === n.id))) {
    const pulse = 0.5 + 0.5 * Math.sin(time / 300); // 0 to 1
    const glowR = node.cr * (3 + pulse); // goes between 3x and 4x
    context.beginPath();
    context.moveTo(node.cx, node.cy);
    context.arc(node.cx, node.cy, glowR, 0, Math.PI * 2, false);
    const gradient = context.createRadialGradient(node.cx, node.cy, node.cr, node.cx, node.cy, glowR);
    gradient.addColorStop(0, withAlpha(color.formatHex(), 0.2 + 0.2 * pulse));
    gradient.addColorStop(1, withAlpha(color.formatHex(), 0));
    context.fillStyle = gradient;
    context.fill();
    inSelection = true;
  }
  // make note if we're in a selected genre of the selected collection
  else if (selGenres && node.genres.some(n => selGenres.some(s => s === n))) {
    inSelection = true;
  } else if (selCollection && node.collection && selCollection === node.collection.id) {
    inSelection = true;
  }

  // darken the node if it doesn't share genre, actor, or collection with the selection
  color.l *= inSelection ? 1 : .3;
  color.opacity = inSelection ? 1 : .3;

  // draw the inner collection-colored circle and whiteoutline for current node
  context.beginPath();
  context.moveTo(node.cx, node.cy);
  context.arc(node.cx, node.cy, node.cr * (1 + 0.3 * node.hover), 0, Math.PI * 2, false);
  if (node.id == currentNode) {
    context.strokeStyle = "white";
    context.lineWidth = 10 * scale;
    context.lineJoin = "round";
    context.stroke();
  }
  context.fillStyle = color.formatHex();
  context.fill();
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

const drawCollections = _ => {
  const map = new Map();
  for (const node of nodes) {
    if (node.collection) {
      if (!map.has(node.collection.id)) {
        map.set(node.collection.id, {
          x: node.cx,
          y: node.cy,
          count: 1,
          id: node.collection.id,
          name: node.collection.name,
        });
      } else {
        const collection = map.get(node.collection.id);
        collection.x = collection.x * (collection.count / (collection.count + 1)) + node.cx / (collection.count + 1);
        collection.y = collection.y * (collection.count / (collection.count + 1)) + node.cy / (collection.count + 1);
        collection.count += 1;
      }
    }
  }

  const alpha = scale < .5 ? scale * 4 - 1 : 1;
  context.font = `${scale * 20}px "Hanken Grotesk", sans-serif`;
  context.lineWidth = scale * 3;
  context.strokeStyle = d3.rgb(0, 0, 0, alpha).formatHex8();
  for (const collection of map.values()) {
    const metrics = context.measureText(collection.name);
    const fill = d3.rgb(colorOf(collection))
    fill.opacity = alpha;
    context.fillStyle = fill.formatHex8();
    context.strokeText(collection.name, collection.x - metrics.width / 2, collection.y);
    context.fillText(collection.name, collection.x - metrics.width / 2, collection.y);
  }
};

/** Draws the nodes and links in the graph on the map canvas. */
const draw = _ => {
  context.clearRect(0, 0, cssWidth, cssHeight);
  for (const link of links)
    drawLink(link);
  for (const node of nodes)
    drawNode(node);
  drawCollections();
};

/** Corrects the canvas rendering size to the actual visual size. */
const fillScreenWithCanvas = _ => {
  const dpr = window.devicePixelRatio || 1;
  cssWidth = canvas.clientWidth;
  cssHeight = canvas.clientHeight;
  canvas.width = Math.round(cssWidth * dpr);
  canvas.height = Math.round(cssHeight * dpr);
  context.setTransform(dpr, 0, 0, dpr, 0, 0); // draw in CSS pixels, render in device pixels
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
    const node = d3.least(nodes, n => {
      const d2 = (n.cx - event.clientX) ** 2 + (n.cy - event.clientY) ** 2;
      if (d2 < n.cr ** 2) return d2;
    });
    if (node)
      for (const listener of onClicks)
        listener(node);
  }
};

/** @param event {MouseEvent} */
const mapMouseMove = event => {
  const over = nodes.find(n => dist2(n.cx, n.cy, event.clientX, event.clientY) < n.cr ** 2) ?? null;
  if (over !== hovered) {
    hovered = over;
    canvas.style.cursor = over ? "pointer" : "default";
    startAnimation();
  }
  if (event.buttons & 1) {
    position[0] -= event.movementX / scale;
    position[1] -= event.movementY / scale;
    draw();
  }
};

/** @param event {WheelEvent} */
const mapWheel = event => {
  // note: change this if toCanvas changes
  event.preventDefault(); // stop page scrolling
  const delta = -event.deltaY * (event.deltaMode === 1 ? 0.05 : 0.002) * (event.ctrlKey ? 10 : 1);
  const newScale = Math.max(0.1, Math.min(10, scale * 2 ** delta));
  //cursor offset from the canvas center in screen pixels
  const rect = canvas.getBoundingClientRect();
  const dx = event.clientX - rect.left - cssWidth / 2;
  const dy = event.clientY - rect.top - cssHeight / 2;
  //move position so the world point under the cursor stays under the cursor
  position[0] += dx / scale - dx / newScale;
  position[1] += dy / scale - dy / newScale;
  scale = newScale;
  draw();
};

/** @param item {Movie | Link} */
export const select = item => {
  if (item.title) {
    selActors = item.actors;
    selGenres = item.genres;
    selCollection = item.collection ? item.collection.id : null;
    currentNode = item.id;
    startAnimation();
  }
  draw();
};

export const deselect = _ => {
  selActors = null;
  selGenres = null;
  selCollection = null;
  currentNode = null;
  draw();
};

/**
 * @callback ClickListener
 * @param item {Movie | Link} The item which was clicked.
 */

/**
 * Adds a click listener to the map. The listener will be provided the point or
 * line which was clicked as its only argument.
 * @param listener {ClickListener} The listener to add.
 */
export const onClick = listener => onClicks.add(listener);

const animate = t => {
  time = t;
  let moving = false;
  for (const n of nodes) {
    const target = n === hovered ? 1 : 0;
    n.hover += (target - n.hover) * 0.2;       // ease toward target
    if (Math.abs(target - n.hover) < 0.01) n.hover = target;
    else moving = true;
  }
  draw();
  if (moving || selActors !== null) requestAnimationFrame(animate);
  else animating = false;
};

const startAnimation = () => {
  if (animating) return;
  animating = true;
  requestAnimationFrame(animate);
};

/** Sets up the map on the canvas with id="map". */
export const init = async _ => { //async to wait for CSV to finish loading
  canvas = document.getElementById("map");
  context = canvas.getContext("2d");
  canvas.addEventListener("mouseleave", _ => { hovered = null; startAnimation(); });
  if (context == null) {
    console.error("Failed to get canvas rendering context, cannot render map.");
    return;
  }

  await loadMovies("https://raw.githubusercontent.com/simirian/final/refs/heads/data/tmdb_mega.csv");
  await loadEdges(EDGES_FILE);

  /** Scale and weight calculations */

  //scales calculated/built after loading, since they depend on the largest weight in the file
  const maxWeight = d3.max(links, link => link.weight); //returns largest weight in thr array
  distanceScale = d3.scaleSqrt().domain([0, maxWeight]).range([300, 40]); //sqrt for length makes small weights look short enough
  strengthScale = d3.scaleLinear().domain([0, maxWeight]).range([0.05, 1]);
  widthScale = d3.scaleLinear().domain([0, maxWeight]).range([1, 8]);

  fillScreenWithCanvas();
  window.addEventListener("resize", fillScreenWithCanvas);

  // Start physics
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
  canvas.addEventListener("wheel", mapWheel, { passive: false }); //passive: false so event.preventDefault() works

  onClicks.add(select);
};
