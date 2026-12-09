# NBA three-point arc simulator data

The included CSVs are ready for the visualization. Copy the `data/` directory into the project site. Keep the script and this document in the project repo so the calculations can be reproduced.

## Reproduce the export

1. Put the five original season CSVs in one directory, keeping their original names.
2. In a terminal, install the Python dependencies and run the script. Replace `/path/to/season-csvs` with the input directory. The script generates the files under `data/`.

   ```bash
   python3 -m pip install numpy pandas
   python3 preprocess.py --input-dir /path/to/season-csvs --output-dir data
   ```

3. Read the season counts and geometry checks in `data/validation.json`.

## D3 handoff

Set the slider's minimum to 285, maximum to 360 (30 ft), step to 1, and default to 285. Values are inches. Convert an integer slider value with `Math.floor(radius / 12)` and `radius % 12` for the feet and inches label.

| File | How to use it |
|---|---|
| `data/team_slider.csv` | Load once with `d3.csv(path, d3.autoType)`. Filter by `season` and `radius_in`. The all-season key is `all`. Keep all team rows for a league ranking, or use `team_id` for a selected team. Sort descending on `net_margin_change_per_game`. |
| `data/court_2021.csv` through `court_2025.csv` | Load the selected season and show rows where `first_in <= radius`. Optionally filter by `TEAM_ID`. Each row represents affected shots at a coordinate. Weight by `attempts` or `makes`. To show all seasons, concatenate the five files and sum weights when aggregating. The file contains only shots affected somewhere in the slider range. |
| `data/players_2021.csv` through `players_2025.csv` | Filter by `first_in <= radius` and optionally `TEAM_ID`, then sum `attempts` and `makes` by `PLAYER_ID` and `PLAYER_NAME`. Filter by team before grouping to keep traded players' shots with the correct team. |
| `data/validation.json` | Season audit for the process book. |

The official line uses a 23 ft 9 in radius and straight corner edges at x = ±22 feet. In the court files, the hoop is at (0, 0), the baseline is at y = −5.25 feet, and positive y points toward center court. For an arc radius of r feet, the corner lines meet the arc at y = sqrt(r² − 22²). Draw both lines if you want to highlight the area swept by the slider.

## Scoring and cleaning decisions

- The input covers the 2020–21 through 2024–25 regular seasons. The unit is a recorded field-goal attempt.
- For 2021 and 2022 exports, convert x with `LOC_X * 10` and y with `(LOC_Y - 5.775) * 10`. For the other seasons, keep x and use `LOC_Y - 5.25` for y. Across all five seasons, the resulting radial distance falls within the recorded whole-foot shot distance and the next foot, allowing for floating-point rounding.
- Use game date, home team and away team within a season to recover the 2020–21 games that share a source game ID. Match the two shooting franchises in each game to compute opponent totals. Join franchise totals by stable team ID and label them with their most recent name in the files.
- A shot becomes affected at the first integer-inch radius that reaches its location, so a shot on the proposed line counts as a two. It must be a recorded three, outside the original arc, within the forward arc area, and inside the fixed corner sidelines. Attempts include misses. Each affected make costs one point.
- Shot locations near the official boundary can disagree with the recorded two- or three-point label. The audit counts those disagreements. The simulation uses recorded shot type for scoring and requires the coordinates to be swept by the moving arc. This keeps the official-distance baseline at zero and avoids assigning changes to shots outside the swept region. Raw rows are retained because repeated coordinates and game-clock fields can represent separate attempts.
- `net_margin_change = opponent_points_lost - own_points_lost`. Positive means the team's historical margin improves. Per-game values divide by games played. The all-season row sums points and games first, so it weights each season by games played.
- The replay keeps shot locations and outcomes fixed. It measures changes in scoring margin on observed shots.

## Sources

- [Dom Samangy's NBA shot data and field definitions](https://github.com/DomSamangy/NBA_Shots_04_25). The repository identifies NBA.com as the original data source.
- [NBA court dimensions and three-point line](https://official.nba.com/rule-no-1-court-dimensions-equipment/).
