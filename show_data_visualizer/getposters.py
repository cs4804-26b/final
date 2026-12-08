
import csv
import json
import urllib.request
import urllib.error
import os
import time

API_KEY = os.environ["TMDB_API_KEY"]

with open("enriched_shows.csv", encoding="utf-8-sig") as file:
    reader = csv.DictReader(file)
    shows = list(reader)
    fields = reader.fieldnames

for show in shows:

    tmdb_id = show["tmdb_id"].strip()
    show["poster_url"] = ""

    if not tmdb_id.isdigit():
        continue

    url = (
        f"https://api.themoviedb.org/3/tv/"
        f"{tmdb_id}?api_key={API_KEY}"
    )

    try:
        with urllib.request.urlopen(url, timeout=20) as response:
            data = json.load(response)

        poster = data.get("poster_path")

        if poster:
            show["poster_url"] = (
                "https://image.tmdb.org/t/p/w92"
                + poster
            )

        print(show["title"], show["poster_url"])

    except urllib.error.HTTPError as error:
        print(show["title"], error)

        if error.code in (401, 429):
            raise

    except OSError as error:
        print(show["title"], error)

    time.sleep(0.15)

with open(
    "shows_with_posters.csv",
    "w",
    newline="",
    encoding="utf-8"
) as file:

    fields = list(dict.fromkeys(fields + ["poster_url"]))

    writer = csv.DictWriter(file, fieldnames=fields)

    writer.writeheader()
    writer.writerows(shows)