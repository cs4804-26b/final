import * as map from "./map.js";

const showPopup = (x, y) => {
  const popup = document.querySelector("section");
  popup.style.display = "block";
  popup.style.left = x;
  popup.style.top = y;
};

const hidePopup = _ => {
  const popup = document.querySelector("section");
  popup.style.display = "none";
};

window.addEventListener("load", _ => {
  map.init();
});
