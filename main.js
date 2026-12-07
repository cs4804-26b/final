import * as map from "./map.js";

let visible = null;

const hidePopup = _ => {
  if (visible != null)
    visible.classList.add("hidden");
};

/**
 * Shows the movie popup with information about the given movie.
 * @param movie {Object} The movie to show information about.
 */
const showMoviePopup = movie => {
  console.log(movie);

  const popup = document.getElementById("movie-popup");
  if (visible != popup)
    hidePopup();
  visible = popup;
  visible.classList.remove("hidden");

  const title = popup.querySelector("#title");
  title.textContent = movie.title;

  const genres = popup.querySelector("#genres");
  genres.replaceChildren(movie.genres.map(genre => {
    const element = document.createElement("li");
    element.innerText = genre.name;
    return element;
  }));

  const actors = popup.querySelector("#actors");
  actors.replaceChildren(movie.actors.map(actor => {
    const element = document.createElement("li");
    element.innerText = actor.name;
    return element;
  }));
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
