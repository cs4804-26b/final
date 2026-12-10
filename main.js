import * as map from "./map.js";

let visible = null;

const hidePopup = _ => {
  if (visible != null)
    visible.classList.add("hidden");
};

/**
 * Shows the movie popup with information about the given movie.
 * @param movie {Movie} The movie to show information about.
 */
const showMoviePopup = movie => {
  const popup = document.getElementById("movie-popup");
  if (visible != popup)
    hidePopup();
  visible = popup;
  visible.classList.remove("hidden");

  const title = popup.querySelector("#title");
  title.textContent = movie.title;

  const overview = popup.querySelector("#overview");
  overview.textContent = movie.overview;

  const score = popup.querySelector("#score");
  score.textContent = movie.score + " / 10";

  const genres = popup.querySelector("#genres");
  genres.replaceChildren(...movie.genres.map(genre => {
    const element = document.createElement("li");
    element.innerText = genre;
    return element;
  }));

  const actors = popup.querySelector("#actors");
  actors.replaceChildren(...movie.actors.map(actor => {
    const element = document.createElement("li");
    element.innerText = actor.name;
    return element;
  }));

  let collection = popup.querySelector("#collection");
  if (movie.collection) {
    collection.innerHTML = "Part of the collection <i>" + movie.collection.name + "</i>";
    collection.classList.remove("hidden");
  } else if (collection) {
    collection.classList.add("hidden");
  }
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

  const closeButtons = document.querySelectorAll(".popup:not(#menu-popup) header button");
  for (const button of closeButtons) {
    button.addEventListener("click", hidePopup);
    button.addEventListener("click", map.deselect);
  }
  const menuPopup = document.getElementById("menu-popup");
  document.getElementById("menu-button").addEventListener("click", _ => menuPopup.classList.remove("hidden"));
  menuPopup.querySelector("header button").addEventListener("click", _ => menuPopup.classList.add("hidden"));
});
