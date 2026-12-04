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

const nodes = [
  { name: "a", r: 50, x: 100, y: 50 },
  { name: "b", r: 30, x: 50, y: 50 },
  { name: "c", r: 30, x: 100, y: 100 },
];
const links = [
  { source: 0, target: 1, width: 5 },
  { source: 0, target: 2, width: 10 },
];
const points = [];

const dist2 = (x1, y1, x2, y2) => (x1 - x2) ** 2 + (y1 - y2) ** 2;

const toCanvas = point => {
  return [
    point[0] * scale - position[0] + canvas.width / 2,
    point[1] * scale - position[1] + canvas.height / 2,
  ];
};

const drawNode = node => {
  const [x, y] = toCanvas([node.x, node.y]);
  const r = node.r * scale;
  context.beginPath();
  context.moveTo(x, y);
  context.arc(x, y, r, 0, Math.PI * 2, false);
  context.fill();
  context.fillStyle = "#ff0000";
  points.push({...node, x: x, y: y, r: r});
};

const drawLink = link => {
  const [sx, sy] = toCanvas([link.source.x, link.source.y]);
  const [dx, dy] = toCanvas([link.target.x, link.target.y]);
  context.beginPath();
  context.moveTo(sx, sy);
  context.lineTo(dx, dy);
  context.lineWidth = link.width * scale;
  context.stroke();
};

const draw = _ => {
  context.clearRect(0, 0, canvas.width, canvas.height);
  points.splice(0, points.length);
  for (const link of links)
    drawLink(link);
  for (const node of nodes)
    drawNode(node);
};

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

export const init = _ => {
  canvas = document.getElementById("map");
  context = canvas.getContext("2d");
  if (context == null) {
    console.error("Failed to get canvas rendering context, cannot render map.");
    return;
  }

  fillScreenWithCanvas();
  window.addEventListener("resize", fillScreenWithCanvas);

  simulation = d3.forceSimulation(nodes)
    .force("link", d3.forceLink(links).distance(100))
    .force("charge", d3.forceManyBody())
    .force("center", d3.forceCenter())
    .on("tick", draw);

  canvas.addEventListener("mousedown", mapMouseDown);
  canvas.addEventListener("mouseup", mapMouseUp);
  canvas.addEventListener("mousemove", mapMouseMove);
  window.addEventListener("wheel", mapWheel);
};
