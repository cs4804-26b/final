"""Create D3-ready outputs from five NBA shot-history CSVs."""
import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd

MAX_RADIUS = 360  # 30 ft
RADII = range(285, MAX_RADIUS + 1)
YEARS = range(2021, 2026)
GAME = ["GAME_DATE", "HOME_TEAM", "AWAY_TEAM"]
TEAM = ["TEAM_ID", "TEAM_NAME"]
FIELDS = GAME + TEAM + [
    "GAME_ID", "SEASON_2", "PLAYER_ID", "PLAYER_NAME", "SHOT_MADE", "SHOT_TYPE", "LOC_X", "LOC_Y", "SHOT_DISTANCE"
]


def count_by_radius(shots):
    """A recorded three loses one point if made and swept by the moving arc."""
    counts = (
        shots.groupby(TEAM + ["first_in"], as_index=False)
        .agg(attempts=("made", "size"), points=("made", "sum"))
    )
    attempts = counts.pivot(index=TEAM, columns="first_in", values="attempts")
    points = counts.pivot(index=TEAM, columns="first_in", values="points")
    return [
        frame.reindex(columns=RADII).fillna(0).cumsum(axis=1)
        for frame in (attempts, points)
    ]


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

    # The corner lines stay fixed. Only the forward arc can sweep a shot.
    outside_corner = x.abs().round(6) > 22
    arc_side = (y >= 0) & ~outside_corner
    recorded_three = shots["SHOT_TYPE"].eq("3PT Field Goal")
    geometric_three = outside_corner | ((y >= 0) & (radius_in.round(6) > 285))
    swept = recorded_three & arc_side & radius_in.round(6).gt(285) & radius_in.round(6).le(MAX_RADIUS)
    affected = shots.loc[swept, GAME + TEAM + ["PLAYER_ID", "PLAYER_NAME"]].assign(
        x_ft=x[swept].round(3), y_ft=y[swept].round(3),
        first_in=np.ceil(radius_in[swept].round(6)).astype(int),
        made=shots.loc[swept, "SHOT_MADE"].astype(int),
    )
    opponent = game_teams.merge(game_teams, on=GAME, suffixes=("", "_opponent"))
    opponent = opponent.loc[opponent.TEAM_ID != opponent.TEAM_ID_opponent]
    credited = affected.merge(opponent, on=GAME + TEAM, validate="many_to_one")
    credited = credited.drop(columns=TEAM).rename(
        columns={f"{column}_opponent": column for column in TEAM}
    )
    attempts, own = count_by_radius(affected)
    _, other = count_by_radius(credited)
    index = pd.MultiIndex.from_product(
        [games_by_team.index.get_level_values(0).unique(), RADII],
        names=["TEAM_ID", "radius_in"],
    )
    summary = pd.DataFrame(index=index)
    for name, frame in (
        ("attempts_affected", attempts), ("own_points_lost", own),
        ("opponent_points_lost", other),
    ):
        values = frame.droplevel("TEAM_NAME").stack()
        values.index.names = index.names
        summary[name] = values.reindex(index, fill_value=0).astype(int)
    summary = summary.reset_index().merge(games_by_team.reset_index(), on="TEAM_ID")
    summary["season"] = season
    if not summary.groupby("radius_in").own_points_lost.sum().equals(
        summary.groupby("radius_in").opponent_points_lost.sum()
    ):
        raise ValueError("League points lost do not balance")
    baseline = summary.loc[summary.radius_in.eq(285)]
    if baseline[["attempts_affected", "own_points_lost", "opponent_points_lost"]].any().any():
        raise ValueError("Official-distance baseline must be zero")
    if (summary.own_points_lost > summary.attempts_affected).any():
        raise ValueError("Points lost cannot exceed affected attempts")

    court = (
        affected.groupby(["TEAM_ID", "x_ft", "y_ft", "first_in"], as_index=False)
        .agg(attempts=("made", "size"), makes=("made", "sum"))
    )
    court.to_csv(destination / f"court_{year}.csv", index=False)
    players = (
        affected.groupby(["TEAM_ID", "PLAYER_ID", "PLAYER_NAME", "first_in"], as_index=False)
        .agg(attempts=("made", "size"), makes=("made", "sum"))
    )
    players.to_csv(destination / f"players_{year}.csv", index=False)
    audit = {
        "season": season, "rows": len(shots), "games": len(game_teams) // 2,
        "teams": len(games_by_team), "source_game_ids": int(shots.GAME_ID.nunique()),
        "official_geometry_disagreements": int((geometric_three != recorded_three).sum()),
        "affected_attempts_at_30_ft": len(affected),
        "league_points_lost_at_30_ft": int(affected.made.sum()),
    }
    return summary, audit


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--input-dir", type=Path, required=True)
    parser.add_argument("--output-dir", type=Path, default=Path("data"))
    args = parser.parse_args()
    args.output_dir.mkdir(parents=True, exist_ok=True)
    summaries, audits = zip(*[
        season_outputs(args.input_dir / f"NBA_{year}_Shots.csv", year, args.output_dir)
        for year in YEARS
    ])
    seasons = pd.concat(summaries, ignore_index=True)
    # Use each franchise's latest label across seasons (e.g., LA Clippers).
    team_names = seasons.drop_duplicates("TEAM_ID", keep="last").set_index("TEAM_ID")["TEAM_NAME"]
    seasons["TEAM_NAME"] = seasons["TEAM_ID"].map(team_names)
    totals = seasons.groupby(TEAM + ["radius_in"], as_index=False)[
        ["games", "attempts_affected", "own_points_lost", "opponent_points_lost"]
    ].sum()
    totals["season"] = "all"
    summary = pd.concat([seasons, totals], ignore_index=True)
    if not summary.groupby(["season", "radius_in"]).size().eq(30).all():
        raise ValueError("Expected 30 franchise rows at every slider setting")
    summary["net_margin_change"] = summary.opponent_points_lost - summary.own_points_lost
    for column in ("own_points_lost", "opponent_points_lost", "net_margin_change"):
        summary[f"{column}_per_game"] = summary[column] / summary.games
    summary = summary.rename(columns={"TEAM_ID": "team_id", "TEAM_NAME": "team_name"})
    summary.to_csv(args.output_dir / "team_slider.csv", index=False, float_format="%.6f")
    (args.output_dir / "validation.json").write_text(json.dumps(audits, indent=2) + "\n")
    print(f"Processed {sum(audit['rows'] for audit in audits):,} shots. Wrote {len(summary):,} slider rows.")


if __name__ == "__main__":
    main()
