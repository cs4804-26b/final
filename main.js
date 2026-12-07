import * as map from "./map.js";

let visible = null;

const hidePopup = _ => {
  if (visible != null)
    visible.classList.add("hidden");
};

const showMoviePopup = movie => {
  const popup = document.getElementById("movie-popup");
  if (visible != popup)
    hidePopup();
  visible = popup;
  visible.classList.remove("hidden");
};

const showLinkPopup = link => {
  const popup = document.getElementById("link-popup");
  if (visible != popup)
    hidePopup();
  visible = popup;
  visible.classList.remove("hidden")
};

const showPopup = item => {
  if (item.source) showLinkPopup(item);
  else showMoviePopup(item);
};

window.addEventListener("load", _ => {
  map.onClick(showPopup);
  map.init();

  const closeButtons = document.querySelectorAll(".popup header button");
  for (const button of closeButtons)
    button.addEventListener("click", hidePopup);
});
