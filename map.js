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
  points.push({x: x, y: y, r: r});
};

const drawLink = link => {
  const [sx, sy] = toCanvas([link.source.x, link.source.y]);
  const [dx, dy] = toCanvas([link.target.x, link.target.y]);
  context.beginPath();
  context.moveTo(sx, sy);
  context.lineTo(dx, dy);
  context.lineWidth = link.width;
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
};
