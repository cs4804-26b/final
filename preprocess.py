"""Create D3-ready outputs from five NBA shot-history CSVs."""
import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd

OFFICIAL = 285      # 23 ft 9 in
MIN_RADIUS = 36     # 3 ft, about a layup
MAX_RADIUS = 537    # 44 ft 9 in, 3 ft past half court
RADII = np.arange(MIN_RADIUS, MAX_RADIUS + 1)
CORNER_X = 22.0
HEX_R = 0.75  # hexagon size in feet, same as the site
YEARS = range(2021, 2026)
GAME = ["GAME_DATE", "HOME_TEAM", "AWAY_TEAM"]
TEAM = ["TEAM_ID", "TEAM_NAME"]
FIELDS = GAME + TEAM + [
    "GAME_ID", "SEASON_2", "PLAYER_ID", "PLAYER_NAME", "SHOT_MADE", "SHOT_TYPE", "LOC_X", "LOC_Y", "SHOT_DISTANCE"
]


def first_two(x, y):
    """First whole-inch line radius where this spot counts as a two.

    The line is the real 3pt line scaled around the hoop: arc radius r and
    corner lines at x = +-22 * r / 285, meeting the arc at y = 8.95 * r / 285.
    A spot is inside the line once r passes both the distance and corner
    limits, so a shot exactly on the line counts as a two.
    """
    # inside the line = within 22 ft sideways and within 23.75 ft of the hoop (both scaled)
    dist_limit = np.hypot(x, y) / 23.75
    corner_limit = np.abs(x) / CORNER_X
    limit = np.maximum(dist_limit, corner_limit) * OFFICIAL
    first = np.ceil(limit.round(6)).astype(int)
    # clip to the slider range: below it is always a two, above it always a three
    return first.clip(MIN_RADIUS, MAX_RADIUS + 1)


def change_by_radius(shots, value):
    """Signed change per team at each radius compared with the real line.

    Moving the line in (r < 285): spots with r < first_two <= 285 become threes (+1).
    Moving the line out (r > 285): spots with 285 < first_two <= r become twos (-1).
    """
    counts = shots.groupby(["TEAM_ID", "first_two"])[value].sum().unstack(fill_value=0)
    counts = counts.reindex(columns=range(MIN_RADIUS, MAX_RADIUS + 2), fill_value=0)
    out = {}
    for team, row in counts.iterrows():
        c = row.to_numpy()
        offset = MIN_RADIUS
        csum = np.concatenate([[0], np.cumsum(c)])  # csum[i] = sum of c[:i]

        def upto(f):  # count of first_two <= f
            return csum[f - offset + 1]

        base = upto(OFFICIAL)
        change = np.where(RADII < OFFICIAL, base - np.array([upto(r) for r in RADII]),
                          -(np.array([upto(r) for r in RADII]) - base))
        out[team] = change
    return out


def season_outputs(path, year, destination):
    shots = pd.read_csv(path, usecols=FIELDS, dtype={"GAME_ID": str})
    season = shots["SEASON_2"].unique().item()
    if shots[FIELDS].isna().any().any():
        raise ValueError(f"Missing required data in {path}")
    if set(shots["SHOT_TYPE"]) != {"2PT Field Goal", "3PT Field Goal"}:
        raise ValueError(f"Unexpected shot labels in {path}")
    if not pd.api.types.is_bool_dtype(shots["SHOT_MADE"]):
        raise ValueError(f"Expected boolean shot outcomes in {path}")

    # The first two exports use a different scale and hoop origin.
    x = shots["LOC_X"] * (10 if year <= 2022 else 1)
    y = (shots["LOC_Y"] - (5.775 if year <= 2022 else 5.25)) * (10 if year <= 2022 else 1)
    radius_in = np.hypot(x, y) * 12
    if not np.isfinite(radius_in).all():
        raise ValueError(f"Invalid coordinates in {path}")
    distance_error = radius_in / 12 - shots["SHOT_DISTANCE"]
    if not distance_error.between(-0.0001, 1.0001).all():
        raise ValueError(f"Coordinates do not reconcile to recorded distance in {path}")

    game_teams = shots[GAME + TEAM].drop_duplicates()
    if not game_teams.groupby(GAME).size().eq(2).all():
        raise ValueError(f"Expected exactly two teams per game in {path}")
    if len(game_teams.drop_duplicates(TEAM)) != 30:
        raise ValueError(f"Expected 30 teams in {path}")
    expected_games = 1080 if year == 2021 else 1230
    if len(game_teams) != expected_games * 2:
        raise ValueError(f"Unexpected league game count in {path}")
    games_by_team = game_teams.groupby(TEAM).size().rename("games")

    # Every shot gets the line distance where it turns into a two.
    shots = shots.assign(
        x_ft=x.round(3), y_ft=y.round(3),
        first_two=first_two(x.to_numpy(), y.to_numpy()),
        made=shots["SHOT_MADE"].astype(int),
        one=1,
    )
    geometric_three = shots.first_two > OFFICIAL
    recorded_three = shots["SHOT_TYPE"].eq("3PT Field Goal")

    # Points a team's opponents lose or gain are credited to the team.
    opponent = game_teams.merge(game_teams, on=GAME, suffixes=("", "_opponent"))
    opponent = opponent.loc[opponent.TEAM_ID != opponent.TEAM_ID_opponent]
    credited = shots[GAME + TEAM + ["first_two", "made"]].merge(opponent, on=GAME + TEAM, validate="many_to_one")
    credited = credited.drop(columns=TEAM).rename(columns={f"{c}_opponent": c for c in TEAM})

    attempts = change_by_radius(shots, "one")
    own = change_by_radius(shots, "made")
    other = change_by_radius(credited, "made")

    rows = []
    for team_id, games in games_by_team.droplevel("TEAM_NAME").items():
        rows.append(pd.DataFrame({
            "TEAM_ID": team_id, "radius_in": RADII,
            "shots_changed": np.abs(attempts[team_id]),
            "own_points_change": own[team_id],
            "opponent_points_change": other[team_id],
            "games": games,
        }))
    summary = pd.concat(rows, ignore_index=True)
    summary["TEAM_NAME"] = summary.TEAM_ID.map(games_by_team.reset_index().set_index("TEAM_ID").TEAM_NAME)
    summary["season"] = season
    if not summary.groupby("radius_in").own_points_change.sum().equals(
        summary.groupby("radius_in").opponent_points_change.sum()
    ):
        raise ValueError("League points do not balance")
    baseline = summary.loc[summary.radius_in.eq(OFFICIAL)]
    if baseline[["shots_changed", "own_points_change", "opponent_points_change"]].any().any():
        raise ValueError("Official-distance baseline must be zero")

    # court and player files, grouped to keep them small for the browser
    # court spots are grouped into hexagons, the site draws one hexagon per row
    hex_w = np.sqrt(3) * HEX_R
    hex_h = 1.5 * HEX_R
    row = (shots.y_ft / hex_h).round()
    off = np.where(row.abs() % 2 == 1, hex_w / 2, 0)
    col = ((shots.x_ft - off) / hex_w).round()
    shots["x_hex"] = (col * hex_w + off).round(3)
    shots["y_hex"] = (row * hex_h).round(3)
    court = (
        shots.groupby(["TEAM_ID", "x_hex", "y_hex"], as_index=False)
        .agg(attempts=("one", "sum"), makes=("made", "sum"))
        .rename(columns={"x_hex": "x_ft", "y_hex": "y_ft"})
    )
    court.insert(3, "first_two", first_two(court.x_ft.to_numpy(), court.y_ft.to_numpy()))
    court.to_csv(destination / f"court_{year}.csv", index=False)
    players = (
        shots.loc[shots.made.eq(1)]
        .groupby(["TEAM_ID", "PLAYER_ID", "first_two"], as_index=False)
        .agg(makes=("made", "sum"))
    )
    players.to_csv(destination / f"players_{year}.csv", index=False)
    names = shots[["PLAYER_ID", "PLAYER_NAME"]].drop_duplicates("PLAYER_ID")
    audit = {
        "season": season, "rows": len(shots), "games": len(game_teams) // 2,
        "teams": len(games_by_team), "source_game_ids": int(shots.GAME_ID.nunique()),
        "official_geometry_disagreements": int((geometric_three != recorded_three).sum()),
    }
    return summary, audit, names


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input-dir", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, default=Path("data"))
    args = parser.parse_args()
    args.output_dir.mkdir(parents=True, exist_ok=True)
    summaries, audits, names = zip(*[
        season_outputs(args.input_dir / f"NBA_{year}_Shots.csv", year, args.output_dir)
        for year in YEARS
    ])
    seasons = pd.concat(summaries, ignore_index=True)
    # Use each franchise's latest label across seasons (e.g., LA Clippers).
    team_names = seasons.drop_duplicates("TEAM_ID", keep="last").set_index("TEAM_ID")["TEAM_NAME"]
    totals = seasons.groupby(["TEAM_ID", "radius_in"], as_index=False)[
        ["games", "shots_changed", "own_points_change", "opponent_points_change"]
    ].sum()
    totals["season"] = "all"
    summary = pd.concat([seasons.drop(columns="TEAM_NAME"), totals], ignore_index=True)
    if not summary.groupby(["season", "radius_in"]).size().eq(30).all():
        raise ValueError("Expected 30 franchise rows at every slider setting")
    summary = summary.rename(columns={"TEAM_ID": "team_id"})
    cols = ["season", "team_id", "radius_in", "games", "shots_changed", "own_points_change", "opponent_points_change"]
    summary[cols].to_csv(args.output_dir / "team_slider.csv", index=False)
    team_names.rename("team_name").rename_axis("team_id").reset_index().to_csv(args.output_dir / "teams.csv", index=False)
    pd.concat(names).drop_duplicates("PLAYER_ID", keep="last").to_csv(args.output_dir / "players.csv", index=False)
    (args.output_dir / "validation.json").write_text(json.dumps(audits, indent=2) + "\n")
    print(f"Processed {sum(audit['rows'] for audit in audits):,} shots. Wrote {len(summary):,} slider rows.")


if __name__ == "__main__":
    main()
