# Weather vs. the Line: a Databricks App

A React app on top of my [[NFL weather pipeline]((https://github.com/rmertus1-cmyk/nfl-weather-vegas)]. It reads the same gold metric view as the Databricks dashboard, so every number matches, and adds what a dashboard can't: a wind slider and a game-by-game lookup with the hourly weather during the game.

![App](images/app.png)

## How it works

- **Front end:** React (Vite). Wind explorer, game lookup, era trend, stadium table.
- **Back end:** FastAPI. A few JSON endpoints that query the gold metric view (`MEASURE(...)`) and the silver game and weather tables on the SQL warehouse.
- **Auth:** inside Databricks the app runs as its own service principal, so no tokens in the code.
- **Quota-friendly:** results are cached for 6 hours, and **mock mode** serves saved numbers so most of the work happens on a laptop with no Databricks compute at all.

```
app.py            FastAPI: API endpoints + serves the built front end
queries.py        all SQL in one place
mock_data.json    saved results for mock mode
app.yaml          Databricks App config (command + SQL warehouse resource)
requirements.txt  Python packages
frontend/         React source; `npm run build` writes frontend/dist, which gets deployed
```

## 1. Run it on your laptop (mock mode, no Databricks)

Two terminals:

```bash
# terminal 1: API on port 8000
pip install fastapi uvicorn
MOCK=true uvicorn app:app --reload --port 8000
```
On Windows PowerShell, set the variable first: `$env:MOCK="true"; uvicorn app:app --reload --port 8000`

```bash
# terminal 2: React dev server (hot reload)
cd frontend
npm install
npm run dev
```
Open the address it prints (usually http://localhost:5173). In mock mode the game lookup only has the 2008 NFC Championship (season 2007, GB or NYG).

## 2. Build the front end

```bash
cd frontend
npm run build
```
This writes `frontend/dist`. Commit it: Databricks serves the built files, it doesn't run the React build itself.

## 3. Deploy to Databricks

1. **Create the app:** Compute → Apps → Create app → Custom app → name it `weather-vs-line`.
2. **Add the warehouse as a resource:** in the app's settings, add a resource → SQL warehouse → your Serverless Starter Warehouse → permission **Can use** → resource key **`sql-warehouse`** (must match `app.yaml`).
3. **Give the app read access to the data.** The app has its own service principal (its ID is on the app's Authorization tab). Run in the SQL editor:
   ```sql
   GRANT USE CATALOG ON CATALOG nfl_weather TO `<app service principal ID>`;
   GRANT USE SCHEMA  ON CATALOG nfl_weather TO `<app service principal ID>`;
   GRANT SELECT      ON CATALOG nfl_weather TO `<app service principal ID>`;
   ```
4. **Upload the code** to a workspace folder, either by connecting this repo as a Git folder, or with the Databricks CLI:
   ```bash
   databricks sync . /Workspace/Users/<you>/weather-vs-line-app
   ```
   `node_modules` stays out (it's in `.gitignore`); `frontend/dist` must go in.
5. **Deploy:** on the app page click Deploy and pick that folder (or `databricks apps deploy weather-vs-line --source-code-path /Workspace/Users/<you>/weather-vs-line-app`).
6. Open the app's URL. The badge in the top right should say **Live from Databricks**.

## 4. Stop it when you're done

Click **Stop** on the app page. A stopped app uses no compute. Free Edition also stops apps automatically 24 hours after they start or redeploy.

## Notes

- The wind slider's bucket cutoffs live in `app.py` (`BUCKET_RANGES`) and must match `gold.vw_game_weather`. That's the one place the definitions repeat; everything else comes from the metric view.
- Correlation, not causation. Not betting advice.
