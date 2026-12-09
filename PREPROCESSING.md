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

The slider runs from 36 (3 ft) to 537 (44 ft 9 in, 3 ft past half court) in inches, step 1. The real line is 285 (23 ft 9 in).

The moving line is the real line scaled around the hoop: arc radius `23.75 * r / 285` ft and corner lines at `x = +-22 * r / 285` ft. A spot is inside the line when it is within both of those, so each spot has one `first_two`: the first slider value where it counts as a two. A shot is a three when `radius < first_two`.

| File | How to use it |
|---|---|
| `data/team_slider.csv` | One row per season (`all` for the five-season total), team and slider value. `shots_changed`, `own_points_change` and `opponent_points_change` are compared with the real line (positive = more points). Margin change = own change minus opponent change. Divide by `games` for per-game values. |
| `data/teams.csv` | Team id to name. |
| `data/court_2021.csv` through `court_2025.csv` | One row per team and hexagon (0.75 ft hexagons, center in `x_ft`, `y_ft`) with `attempts`, `makes` and the hexagon's `first_two`. |
| `data/players_2021.csv` through `players_2025.csv` | Made shots by team, player and `first_two`. A player's points change at slider value r: +makes where `r < first_two <= 285`, -makes where `285 < first_two <= r`. |
| `data/players.csv` | Player id to name. |
| `data/validation.json` | Season audit for the process book. |

In all files the hoop is at (0, 0), the baseline is at y = -5.25 ft and positive y points toward center court.

## Scoring and cleaning decisions

- The input covers the 2020–21 through 2024–25 regular seasons. The unit is a recorded field-goal attempt.
- For 2021 and 2022 exports, convert x with `LOC_X * 10` and y with `(LOC_Y - 5.775) * 10`. For the other seasons, keep x and use `LOC_Y - 5.25` for y. Across all five seasons, the resulting radial distance falls within the recorded whole-foot shot distance and the next foot, allowing for floating-point rounding.
- Use game date, home team and away team within a season to recover the 2020–21 games that share a source game ID. Match the two shooting franchises in each game to compute opponent totals. Join franchise totals by stable team ID and label them with their most recent name in the files.
- A shot changes value at the first integer-inch radius whose line reaches its location, so a shot on the line counts as a two. Moving the line in, a two that ends up outside the line becomes a three (+1 if made). Moving it out, a three that ends up inside becomes a two (-1 if made).
- Shot locations near the official boundary can disagree with the recorded two- or three-point label. The audit counts those disagreements. The simulation scores by the shot coordinates against the real line and the moved line, so the real line always gives zero change. This keeps the official-distance baseline at zero and avoids assigning changes to shots outside the swept region. Raw rows are retained because repeated coordinates and game-clock fields can represent separate attempts.
- `net_margin_change = opponent_points_lost - own_points_lost`. Positive means the team's historical margin improves. Per-game values divide by games played. The all-season row sums points and games first, so it weights each season by games played.
- The replay keeps shot locations and outcomes fixed. It measures changes in scoring margin on observed shots.

## Sources

- [Dom Samangy's NBA shot data and field definitions](https://github.com/DomSamangy/NBA_Shots_04_25). The repository identifies NBA.com as the original data source.
- [NBA court dimensions and three-point line](https://official.nba.com/rule-no-1-court-dimensions-equipment/).
