"""Weather vs. the Line: a Databricks App.

FastAPI serves a small JSON API plus the built React front end (frontend/dist).
Live mode reads the gold metric view on the SQL warehouse as the app's service principal.
Mock mode (MOCK=true) serves saved numbers so the app can be built on a laptop with no Databricks quota.
"""
import json
import os
import time
from pathlib import Path

from fastapi import FastAPI, HTTPException, Query
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

import queries

ROOT = Path(__file__).parent
DIST = ROOT / "frontend" / "dist"
WAREHOUSE_ID = os.getenv("DATABRICKS_WAREHOUSE_ID", "")
MOCK = os.getenv("MOCK", "false").lower() == "true" or not WAREHOUSE_ID
MOCK_DATA = json.loads((ROOT / "mock_data.json").read_text())
ERAS = {"2000-2009", "2010-2019", "2020+"}
CACHE_SECONDS = 6 * 60 * 60  # the data changes weekly at most, so cache to save warehouse quota

# Wind buckets as defined in gold.vw_game_weather. The slider uses these to pick a bucket;
# if the view's cutoffs ever change, change them here too.
BUCKET_RANGES = {
    "1 Calm (<10 mph)": {"label": "Calm", "range": "under 10 mph", "min_mph": 0, "max_mph": 10},
    "2 Breezy (10-15 mph)": {"label": "Breezy", "range": "10 to 15 mph", "min_mph": 10, "max_mph": 15},
    "3 Windy (15+ mph)": {"label": "Windy", "range": "15+ mph", "min_mph": 15, "max_mph": None},
    "Dome": {"label": "Dome", "range": "no weather", "min_mph": None, "max_mph": None},
}

app = FastAPI(title="Weather vs. the Line")
_cache: dict = {}


def run(sql: str, params: dict | None = None, cache: bool = True) -> list[dict]:
    """Run a query on the SQL warehouse and return rows as dicts, cached for a few hours."""
    key = (sql, json.dumps(params or {}, sort_keys=True))
    hit = _cache.get(key)
    if cache and hit and time.time() - hit[0] < CACHE_SECONDS:
        return hit[1]

    from databricks import sql as dbsql          # imported here so mock mode needs no Databricks packages
    from databricks.sdk.core import Config

    cfg = Config()  # in a Databricks App this picks up the app's service principal automatically
    with dbsql.connect(
        server_hostname=cfg.host,
        http_path=f"/sql/1.0/warehouses/{WAREHOUSE_ID}",
        credentials_provider=lambda: cfg.authenticate,
    ) as conn, conn.cursor() as cur:
        cur.execute(sql, params or {})
        cols = [c[0] for c in cur.description]
        rows = [dict(zip(cols, r)) for r in cur.fetchall()]
    rows = [{k: (float(v) if hasattr(v, "as_tuple") else v) for k, v in r.items()} for r in rows]  # Decimal -> float
    _cache[key] = (time.time(), rows)
    return rows


def check_era(era: str | None) -> str | None:
    if era in (None, "", "all"):
        return None
    if era not in ERAS:
        raise HTTPException(400, f"era must be one of {sorted(ERAS)}")
    return era


def by_era(template: str, era: str | None) -> tuple[str, dict]:
    """Fill a query's {where} slot with a fixed era filter, or nothing for all eras."""
    if era is None:
        return template.format(where=""), {}
    return template.format(where="WHERE era = :era"), {"era": era}


@app.get("/api/status")
def status():
    return {"mode": "mock" if MOCK else "live", "source": queries.METRICS}


@app.get("/api/summary")
def summary(era: str | None = None):
    era = check_era(era)
    if MOCK:
        return MOCK_DATA["summary"][era or "all"]
    return run(*by_era(queries.SUMMARY, era))[0]


@app.get("/api/wind-buckets")
def wind_buckets(era: str | None = None):
    era = check_era(era)
    rows = MOCK_DATA["wind_buckets"] if MOCK else run(*by_era(queries.WIND_BUCKETS, era))
    return [{**r, **BUCKET_RANGES.get(r["wind_bucket"], {})} for r in rows]


@app.get("/api/eras")
def eras():
    return MOCK_DATA["eras"] if MOCK else run(queries.ERAS)


@app.get("/api/stadiums")
def stadiums(min_games: int = Query(100, ge=1, le=500)):
    if MOCK:
        return [s for s in MOCK_DATA["stadiums"] if s["games"] >= min_games]
    return run(queries.STADIUMS, {"min_games": min_games})


@app.get("/api/teams")
def teams():
    return MOCK_DATA["teams"] if MOCK else [r["team"] for r in run(queries.TEAMS)]


@app.get("/api/games")
def games(season: int = Query(..., ge=1999, le=2030), team: str = Query(..., min_length=2, max_length=3)):
    team = team.upper()
    if MOCK:
        return [g for g in MOCK_DATA["games"] if g["season"] == season and team in (g["home_team"], g["away_team"])]
    return run(queries.GAME_SEARCH, {"season": season, "team": team})


@app.get("/api/games/{game_id}")
def game(game_id: str):
    if MOCK:
        found = [g for g in MOCK_DATA["games"] if g["game_id"] == game_id]
        if not found:
            raise HTTPException(404, "Game not in the sample data. Turn off mock mode to search every game.")
        hours = MOCK_DATA["game_hours"].get(game_id, [])
        note = None if hours else "Sample data only has hourly weather for the 2008 NFC Championship. Every game gets its weather in live mode."
        return {"game": found[0], "hours": hours, "hours_note": note}
    rows = run(queries.GAME_DETAIL, {"game_id": game_id})
    if not rows:
        raise HTTPException(404, "Game not found")
    hours = run(queries.GAME_HOURS, {"game_id": game_id})
    note = None if hours else "No weather for this game: it was played in a dome or with the roof closed, overseas, or in the 1999 season."
    return {"game": rows[0], "hours": hours, "hours_note": note}


# The built React app. Any path that isn't /api/... gets index.html so the front end can route.
if DIST.exists():
    app.mount("/assets", StaticFiles(directory=DIST / "assets"), name="assets")

    @app.get("/{path:path}")
    def spa(path: str):
        file = (DIST / path).resolve()
        inside = file.is_relative_to(DIST.resolve())  # never serve files outside the built front end
        return FileResponse(file if path and inside and file.is_file() else DIST / "index.html")
