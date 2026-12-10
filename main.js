import * as map from "./map.js";

let visible = null;

const hidePopup = _ => {
  if (visible != null)
    visible.classList.add("hidden");
};

/** Maps a 0-10 rating to a color from red (low) through yellow to green (high). */
const ratingColor = rating => {
  const t = Math.max(0, Math.min(1, (rating - 4) / 4)); // 4 or below = 0, 8 or above = 1
  return `hsl(${t * 120}, 70%, 65%)`;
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
  score.textContent = movie.score.toFixed(2) + " / 10"; //round to 2 decimals
  score.style.background = ratingColor(movie.score);
  if (movie.votes === 0) score.style.background = "#858585";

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
