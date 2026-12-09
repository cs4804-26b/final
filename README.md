# NBA 3-Point Shots

CS 4804 Final Project (B Term 2026)

Team: [names here]

- Website: https://hert22.github.io/final/
- Screencast: [youtube link here]
- Process Book: [process_book.pdf](process_book.pdf)

## Overview

What if the NBA moved the 3 point line back? We replay every shot from the 2020-21 to 2024-25 regular seasons with a deeper arc (23 ft 9 in up to 30 ft). Shot locations and makes/misses stay the same, but threes that end up inside the new line only count as twos. The site shows which shots change, how many points each team and its opponents lose, and which teams' scoring margin gets better or worse.

## What's in the repo

- `index.html` - the website
- `js/main.js` - our d3 code (court, draggable line, slider, filters, tables)
- `css/style.css` - page styling
- `preprocess.py` - our python script that builds the files in `data/` from the raw season csvs (line range 23 ft 9 in to 30 ft)
- `PREPROCESSING.md` - how the data was cleaned and how to rerun the script
- `data/` - the csv files the site loads (`team_slider.csv`, `court_2021-2025.csv`, `players_2021-2025.csv`) and `validation.json`
- `process_book.pdf` - process book

**Our code:** index.html, main.js, style.css, preprocess.py

**Libraries:** d3.js v7 (loaded from jsdelivr CDN). The python script uses pandas and numpy.

## Non-obvious features

- Drag the black line on the court (or its round handle, or the slider under the court) to move the arc from 23 ft 9 in out to 30 ft, one inch at a time. The corners stay at 22 ft.
- Court hexagons: orange = threes that would now count as twos (darker = more shots), gray = deep threes that are still worth 3. Hover a hexagon for its numbers.
- The line chart shows points lost per game at every line distance. Hover it to read values, click it to jump the line there.
- Team chart: change in scoring margin per game (opponent points lost minus own points lost). Blue = team comes out ahead, orange = team loses ground. Click a bar to pick that team, click again to go back to all teams.
- Player chart shows the 15 players losing the most points at the current line.
- "Reset line" puts the line back at the real distance.

## Running locally

The site loads csv files so it has to run from a local server:

```
python -m http.server
```

then go to http://localhost:8000

## Data

Shot data from https://github.com/DomSamangy/NBA_Shots_04_25 (originally from NBA.com). See `PREPROCESSING.md` for the cleaning steps.

## References

- d3.js - https://d3js.org/
- NBA court dimensions - https://official.nba.com/rule-no-1-court-dimensions-equipment/
