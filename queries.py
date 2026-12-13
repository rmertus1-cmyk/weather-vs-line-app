"""SQL the app runs. Every number comes from the gold metric view, so the app and the
Databricks dashboard always agree. Game lookup reads the silver game and weather tables."""

CATALOG = "nfl_weather"
METRICS = f"{CATALOG}.gold.mv_weather_vs_vegas"
GAMES = f"{CATALOG}.silver.fct_game"
WEATHER = f"{CATALOG}.silver.fct_weather_hourly"

# {where} is either empty or the fixed text "WHERE era = :era" (see app.py). The era value itself
# is sent as a named parameter, separately from the SQL, so input from the browser can't change the query.

SUMMARY = f"""
SELECT MEASURE(games)                      AS games,
       MEASURE(wind_priced_in_pct)         AS wind_priced_in_pct,
       MEASURE(high_wind_vs_dome_gap_pts)  AS high_wind_vs_dome_gap_pts,
       MEASURE(bad_weather_under_rate_pct) AS bad_weather_under_rate_pct,
       MEASURE(miss_per_10mph_wind_pts)    AS miss_per_10mph_wind_pts
FROM {METRICS}
{{where}}
"""

WIND_BUCKETS = f"""
SELECT wind_bucket,
       MEASURE(games)              AS games,
       MEASURE(avg_total_miss_pts) AS avg_total_miss_pts,
       MEASURE(under_rate_pct)     AS under_rate_pct
FROM {METRICS}
{{where}}
GROUP BY wind_bucket
ORDER BY wind_bucket
"""

ERAS = f"""
SELECT era,
       MEASURE(games)                   AS games,
       MEASURE(miss_per_10mph_wind_pts) AS miss_per_10mph_wind_pts,
       MEASURE(wind_priced_in_pct)      AS wind_priced_in_pct
FROM {METRICS}
GROUP BY era
ORDER BY era
"""

STADIUMS = f"""
SELECT * FROM (
  SELECT stadium_name,
         MEASURE(games)              AS games,
         MEASURE(avg_total_miss_pts) AS avg_total_miss_pts,
         MEASURE(under_rate_pct)     AS under_rate_pct
  FROM {METRICS}
  GROUP BY stadium_name
)
WHERE games >= :min_games
ORDER BY avg_total_miss_pts
"""

TEAMS = f"SELECT DISTINCT home_team AS team FROM {GAMES} WHERE is_played ORDER BY team"

GAME_SEARCH = f"""
SELECT game_id, season, week, game_type, away_team, home_team, away_score, home_score,
       total_line, total_points, stadium_name_on_game AS stadium, kickoff_time_et,
       is_weather_eligible
FROM {GAMES}
WHERE is_played AND season = :season AND (home_team = :team OR away_team = :team)
ORDER BY game_date
"""

GAME_DETAIL = f"""
SELECT game_id, season, week, game_type, away_team, home_team, away_score, home_score,
       total_line, total_points, stadium_name_on_game AS stadium, kickoff_time_et,
       CAST(kickoff_at_utc AS STRING) AS kickoff_at_utc, roof, is_weather_eligible,
       game_avg_temperature_f, game_avg_wind_mph, game_max_gust_mph,
       game_precipitation_in, game_snowfall_in
FROM {GAMES}
WHERE game_id = :game_id
"""

GAME_HOURS = f"""
SELECT CAST(w.observed_at_utc AS STRING) AS observed_at_utc,
       w.temperature_f, w.wind_speed_mph, w.wind_gust_mph, w.precipitation_in, w.snowfall_in
FROM {GAMES} g
JOIN {WEATHER} w
  ON  w.stadium_id = g.stadium_id
  AND w.observed_at_utc >= date_trunc('HOUR', g.kickoff_at_utc)
  AND w.observed_at_utc <  date_trunc('HOUR', g.kickoff_at_utc) + INTERVAL 4 HOURS
WHERE g.game_id = :game_id
ORDER BY w.observed_at_utc
"""
