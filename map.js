/** @type {HTMLCanvasElement} */
let canvas;
/** @type {CanvasRenderingContext2D} */
let context;

const points = [
  { name: "a", r: 50, x: 100, y: 50 },
  { name: "b", r: 30, x: 50, y: 50 },
  { name: "c", r: 30, x: 100, y: 100 },
];

const draw = _ => {
  context.clearRect(0, 0, canvas.width, canvas.height);
  if (points[0].x) {
    context.beginPath();
    for (const point of points) {
      context.moveTo(point.x, point.y);
      context.arc(point.x, point.y, point.r, 0, Math.PI * 2, false);
    }
    context.fill();
  }
};

const fillScreenWithCanvas = _ => {
  canvas.width = canvas.clientWidth;
  canvas.height = canvas.clientHeight;
  draw();
};

const frame = _ => {
  draw();
  window.requestAnimationFrame(frame);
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

  window.requestAnimationFrame(frame);
};
