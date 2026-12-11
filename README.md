# Final Project - Film Similarity Map 

By David Bradbury-Roy, Zara Jaferi, and Aditya Shah

### URLS

- Video: https://youtu.be/8TbTt-EF4xA
- Website: https://simirian.github.io/final/


## Project Summary

This project visually examines the relationships between popular movies via a linked graph. Each node represents a movie. Movies are connected when they share actors or belong to the same collections. Movies that are more alike sit closer together; movies in the same collection share a color and form clusters. Shared genres add a small extra pull. 

You can click on a movie to see its details, and the film's actors, genres, and collection light up across the map.

The data used in this project was fetched from *The Movie Database*, and the connection scores were precomputed in Python.

## Content Overview

- `index.html`: holds the canvas and most text content
- `styles.css`: styles the page, canvas, popups, buttons

- `map.js`: loads data, runs force simulation, and draws the network on the canvas
- `main.js`: handles popups and menu 
- `LICENSE`: License to use TMDb's API and content for non-commerical use


The following Python scripts were used with the TMDb API to obtain and filter data:

- `tmdb_fetch_movies.py`: Pulls large movie dataset from TMDB. Output produced in `tmdb_movies.csv`.

- `tmdb_fetch_collections.py`: Pulls collection (franchise) info for each movie from TMDB's movie details endpoint. Output produced in `tmdb_collections.csv`.

- `tmdb_build_mega.py`: Combines movies and their movie collections into one .csv file. Output produced in `tmdb_mega.csv`.

- `precomputed_nodes.py`: Calculates the connection scores (weights) between each movie. Output produced in `tmdb_precomputed_nodes.csv`.

## Technical Achievements
- Used the Canvas API instead of SVG, so the browser doesn't update thousands of elements many times per second.
- Wrote custom event handlers and user-interaction hooks, since canvas has no built-in element events.
- Implemented panning and zooming manually by converting between d3's simulation space (used to build the map) and canvas space (used to draw).
- Placed collection names at the average position of each collection's nodes, then ran a short force simulation to push the names apart so they don't overlap.
- Fetched the data through the TMDB API and pre-processed it, so the client's browser does less computation.

## Design Achievements 
- Made a dense graph of over 1,000 nodes and 10,000 links readable. Our inspirations showed either very few links (Sky of Sound) or only a small section of the graph (Asadullah's co-actor network).
- Tuned the force simulation and link rendering to keep the dense graph legible.
- Used visual noise / haze as an indicator of connectivity.

## References

- https://github.com/asyed79gatech/DataLinks-visualization-of-relationships-in-data-using-network-graphs
- https://skyofsound.com/


