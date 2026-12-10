# NBA 3-Point Shots

CS 4804 Final Project (B Term 2026)

Team: Russel Hertel, Jennifer Yuan, Charles Davis

- Website: https://hert22.github.io/final/
- Screencast: [youtube link here]
- Process Book: [Download the process book (PDF)](process_book%20%281%29.pdf)

## Overview

What if the NBA moved the 3 point line? We replay every shot from the 2020-21 to 2024-25 regular seasons with the 3 point line moved anywhere from 3 ft (a layup) to 44 ft 9 in (3 ft past half court). Shot locations and makes/misses stay the same, only the line moves. Moving it in turns twos into threes, moving it out turns threes into twos. The site shows which shots change, how many points each team and its opponents gain or lose, and which teams' scoring margin gets better or worse.

## What's in the repo

- `index.html` - the website
- `js/main.js` - our d3 code (court with draggable line, line chart, team and player bar charts, filters)
- `css/style.css` - page styling
- `preprocess.py` - our python script that builds the files in `data/` from the raw season csvs (line range 3 ft to 44 ft 9 in)
- `PREPROCESSING.md` - how the data was cleaned and how to rerun the script
- `data/` - the csv files the site loads (`team_slider.csv`, `teams.csv`, `players.csv`, `court_2021-2025.csv`, `players_2021-2025.csv`) and `validation.json`
- `process_book (1).pdf` - process book

**Our code:** index.html, main.js, style.css, preprocess.py

**Libraries:** d3.js v7 (loaded from jsdelivr CDN). The python script uses pandas and numpy.

## Non-obvious features

- Drag the black line on the court (anywhere on it, or the round handle) or use the slider to move it from 3 ft out to 3 ft past half court, one inch at a time. The whole line scales with the real shape, corners included.
- Court hexagons: blue = twos that become threes, orange = threes that become twos (darker = more shots), light gray = still a two, darker gray = still a three. Hover a hexagon for its numbers.
- The line chart shows points per game compared to the real line at every distance. Hover to read values, click to jump the line there.
- Team chart: change in scoring margin per game (team points change minus opponent points change). Blue = team comes out ahead, orange = team loses ground. Click a bar to pick that team, click again to go back to all teams.
- Player chart shows the 15 players gaining (line moved in) or losing (line moved out) the most points.
- "Reset line" puts the line back at the real distance.

## Running locally

The site loads csv files so it has to run from a local server:

```
python -m http.server
```

then go to http://localhost:8000

## Data

Raw shot data is from https://github.com/DomSamangy/NBA_Shots_04_25 (originally from NBA.com). We used `NBA_2021_Shots.csv` through `NBA_2025_Shots.csv`. The raw files are too big to keep here (about 200 MB unzipped), so we link to them instead. Everything the site uses is in `data/`.

To rebuild `data/`, unzip the five raw files into a folder and run:

```
pip install pandas numpy
python preprocess.py --input-dir path/to/raw --output-dir data
```

See `PREPROCESSING.md` for the cleaning steps.

## References

- d3.js - https://d3js.org/
- NBA court dimensions - https://official.nba.com/rule-no-1-court-dimensions-equipment/
