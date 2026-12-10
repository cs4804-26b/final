import csv
import gzip
import json
import sys
import time
from collections import defaultdict
from statistics import mean
import requests

TMDB_API_KEY = "6b6df75f1b9b8ecdc876ce4a3380ba23"
BASE = "https://api.themoviedb.org/3"

# on-demand platforms
STREAMING_PLATFORMS = {
    "netflix", "crackle", "prime video", "hbo max", "youtube premium", "hulu", 
    "disney+", "amc+", "peacock", "paramount+", "apple tv", "bet+", "cbs all access",
    "cw seed", "facebook watch", "dc universe"
}

# networks accessible via antenna
BROADCAST_NETWORKS = {
    "nbc", "abc", "fox", "cbs", "the cw", "telemundo", "channel 4", "bbc one",
    "citytv", "upn", "the wb", "fox kids", "nine network"
}

def normalize_imdb_id(raw_id: str | None) -> str | None:
    """
    Normalize IMDb ID to ensure it starts with 'tt' and is not empty
    """
    if not raw_id:
        return None
    cleaned = str(raw_id).strip()
    if not cleaned:
        return None
    return cleaned if cleaned.startswith("tt") else f"tt{cleaned}"


def load_imdb_season_ratings(episode_tsv_gz: str = "title.episode.tsv.gz", ratings_tsv_gz: str = "title.ratings.tsv.gz") -> dict[tuple[str, int], list[float]]:
    """
    Load IMDb episode and rating data from TSV files
    Return a mapping of (parent_tconst, season_number) to episode ratings
    """
    episode_ratings: dict[str, float] = {}
    with gzip.open(ratings_tsv_gz, "rt", encoding= "utf-8") as rf:
        for row in csv.DictReader(rf, delimiter= "\t"):
            rating_str = row.get("averageRating")
            tconst = row.get("tconst")
            if tconst and rating_str and rating_str != "\\N":
                try:
                    episode_ratings[tconst] = float(rating_str)
                except ValueError:
                    continue

    grouped: dict[tuple[str, int], list[float]] = defaultdict(list)
    with gzip.open(episode_tsv_gz, "rt", encoding= "utf-8") as ef:
        for row in csv.DictReader(ef, delimiter= "\t"):
            ep_tconst = row.get("tconst")
            parent_tconst = row.get("parentTconst")
            season_str = row.get("seasonNumber")
            if not (ep_tconst and parent_tconst and season_str) or season_str == "\\N":
                continue
            if ep_tconst not in episode_ratings:
                continue
            try:
                season_num = int(season_str)
            except ValueError:
                continue
            if season_num > 0:
                grouped[(parent_tconst, season_num)].append(episode_ratings[ep_tconst])

    return grouped


def compute_imdb_season_avgs(imdb_id: str, num_seasons: int | None, imdb_lookup: dict[tuple[str, int], list[float]]) -> dict[str, float | None]:
    """
    Compute average ratings for each season of a show based on IMDb data
    """
    avgs: dict[str, float | None] = {}
    if not num_seasons or num_seasons <= 0:
        return avgs
    for s_num in range(1, num_seasons + 1):
        scores = imdb_lookup.get((imdb_id, s_num), [])
        avgs[f"Season {s_num}"] = round(mean(scores), 2) if scores else None
    return avgs


def tmdb_get(path: str, params: dict | None = None) -> dict:
    """
    Make a GET request to the TMDb API with the provided path and parameters
    """
    q = {"api_key": TMDB_API_KEY}
    if params:
        q.update(params)
    r = requests.get(f"{BASE}{path}", params = q, timeout = 15)
    r.raise_for_status()
    return r.json()


def get_debut_network(details: dict) -> tuple[str | None, str]:
    """
    Get the debut  or network or platform and determine distribution type
    """
    networks = details.get("networks") or []
    if not networks:
        return None, "Unknown"

    debut_network = networks[0].get("name")
    if not debut_network:
        return None, "Unknown"

    if debut_network.strip().lower() in STREAMING_PLATFORMS:
        dist_type = "Direct to streaming"
    elif debut_network.strip().lower() in BROADCAST_NETWORKS:
        dist_type = "Broadcast"
    else:
        dist_type = "Cable"

    return debut_network, dist_type


def get_show_poster_url(tmdb_id: str) -> str | None:
    """
    Given a TMDb ID, fetch the poster URL for the show
    """
    try:
        details = tmdb_get(f"/tv/{tmdb_id}")
        poster_path = details.get("poster_path")
        if poster_path:
            return f"https://image.tmdb.org/t/p/w92{poster_path}"
    except requests.RequestException as exc:
        print(f"Error fetching poster for TMDb ID {tmdb_id}: {exc}")
    return None


def get_show_from_imdb_id(imdb_id: str, imdb_lookup: dict[tuple[str, int], list[float]]) -> dict | None:
    """
    Given an IMDb id, get the corresponding TMDb show details 
    """
    found = tmdb_get(f"/find/{imdb_id}", {"external_source": "imdb_id"})
    tv_results = found.get("tv_results") or []
    if not tv_results:
        return None

    tv_id = tv_results[0]["id"]
    details = tmdb_get(f"/tv/{tv_id}")
    certs = tmdb_get(f"/tv/{tv_id}/content_ratings").get("results", [])

    us_cert = next(
        (c.get("rating") for c in certs if c.get("iso_3166_1") == "US" and c.get("rating")),
        None,
    )
    age_rating = us_cert or next((c.get("rating") for c in certs if c.get("rating")), None)

    num_seasons = details.get("number_of_seasons")
    season_avgs = compute_imdb_season_avgs(imdb_id, num_seasons, imdb_lookup)
    debut_network, distribution_type = get_debut_network(details)
    genres = [g["name"] for g in details.get("genres", []) if g.get("name")]

    return {
        "tmdb_id": tv_id,
        "title": details.get("name"),
        "genres": genres,
        "number_of_seasons": num_seasons,
        "avg_ratings_per_season": season_avgs,
        "age_rating": age_rating,
        "distribution_type": distribution_type,
        "debut_network_or_platform": debut_network,
        "poster_url": get_show_poster_url(tv_id),
    }


def process_json_file(input_path: str = "data.json", cutshort_json: str = "cutshort.json", cutshort_csv: str = "cutshort.csv",
    other_json: str = "other_shows.json", other_csv: str = "other_shows.csv", unmatched_log: str = "unmatched_shows.json"):
    """
    Process the input JSON file, enrich it with TMDb data, and save results to a json and csv file
    """
    print("Loading IMDb episode & rating datasets...")
    imdb_lookup = load_imdb_season_ratings()

    with open(input_path, encoding= "utf-8") as f:
        raw_data = json.load(f)

    cutshort = []
    other = []
    unmatched = []

    for dataset_key, entry in raw_data.items():
        if not isinstance(entry, dict):
            continue
        raw_id = entry.get("imdbID")
        imdb_id = normalize_imdb_id(raw_id)
        if not imdb_id:
            unmatched.append({"show": dataset_key, "raw_imdbID": raw_id, "reason": "missing_id"})
            continue

        try:
            tmdb_info = get_show_from_imdb_id(imdb_id, imdb_lookup)
        except requests.RequestException as exc:
            print(f"Request error for {dataset_key} ({imdb_id}): {exc}")
            unmatched.append({
                "show": dataset_key,
                "imdb_id": imdb_id,
                "reason": f"request_error: {exc}",
            })
            continue

        if not tmdb_info:
            print(f"No TMDb TV match for {dataset_key} ({imdb_id})")
            unmatched.append({"show": dataset_key, "imdb_id": imdb_id, "reason": "no_tmdb_match"})
            continue

        record = {
            "show": dataset_key,
            "imdb_id": imdb_id,
            "isCutShort": entry.get("isCutShort"),
            "hasCliffhanger": entry.get("hasCliffhanger"),
            **tmdb_info,
        }
        if int(record["isCutShort"]) == 1:
            cutshort.append(record)
        else:
            other.append(record)
            # print(f"Processed {dataset_key}: isCutShort = {record['isCutShort']}")
        time.sleep(0.1)  # To avoid hitting TMDb rate limits

    with open(cutshort_json, "w", encoding = "utf-8") as jf:
        json.dump(cutshort, jf, indent = 2)

    with open(other_json, "w", encoding = "utf-8") as jf:
        json.dump(other, jf, indent = 2)

    with open(unmatched_log, "w", encoding = "utf-8") as uf:
        json.dump(unmatched, uf, indent = 2)

    if cutshort:
        fieldnames = list(cutshort[0].keys())
        with open(cutshort_csv, "w", newline = "", encoding = "utf-8") as cf:
            writer = csv.DictWriter(cf, fieldnames = fieldnames)
            writer.writeheader()
            for row in cutshort:
                flat_row = dict(row)
                flat_row["genres"] = ", ".join(flat_row["genres"] or [])
                flat_row["avg_ratings_per_season"] = json.dumps(flat_row["avg_ratings_per_season"])
                writer.writerow(flat_row)
    
    if other:
            fieldnames = list(other[0].keys())
            with open(other_csv, "w", newline = "", encoding = "utf-8") as cf:
                writer = csv.DictWriter(cf, fieldnames = fieldnames)
                writer.writeheader()
                for row in other:
                    flat_row = dict(row)
                    flat_row["genres"] = ", ".join(flat_row["genres"] or [])
                    flat_row["avg_ratings_per_season"] = json.dumps(flat_row["avg_ratings_per_season"])
                    writer.writerow(flat_row)
    

    print(f"Done. Cutshort: {len(cutshort)} | Other: {len(other)} | Unmatched: {len(unmatched)} (saved to {unmatched_log})")
    return


if __name__ == "__main__":
    print("Starting processing...")
    input_file = sys.argv[1] if len(sys.argv) > 1 else "data.json"
    process_json_file(input_path = input_file)
