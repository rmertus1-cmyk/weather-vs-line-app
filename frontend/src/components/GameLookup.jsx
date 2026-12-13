import { useEffect, useState } from 'react'
import { get } from '../api.js'

const SEASONS = Array.from({ length: 2026 - 2000 + 1 }, (_, i) => 2026 - i)
const ROUND = { WC: 'Wild Card', DIV: 'Divisional round', CON: 'Conference championship', SB: 'Super Bowl' }

export default function GameLookup() {
  const [teams, setTeams] = useState([])
  const [season, setSeason] = useState(2007)
  const [team, setTeam] = useState('GB')
  const [games, setGames] = useState([])
  const [gameId, setGameId] = useState('2007_20_NYG_GB')
  const [detail, setDetail] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => { get('/api/teams').then(setTeams).catch(() => setTeams([])) }, [])

  useEffect(() => {
    setError('')
    get(`/api/games?season=${season}&team=${encodeURIComponent(team)}`)
      .then((rows) => {
        setGames(rows)
        if (!rows.some((g) => g.game_id === gameId)) setGameId(rows[0]?.game_id || '')
      })
      .catch((e) => setError(e.message))
  }, [season, team]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!gameId) { setDetail(null); return }
    get(`/api/games/${encodeURIComponent(gameId)}`).then(setDetail).catch((e) => { setDetail(null); setError(e.message) })
  }, [gameId])

  const g = detail?.game
  const diff = g ? g.total_points - g.total_line : null

  return (
    <section className="card side" id="lookup" aria-labelledby="lookup-h">
      <h2 id="lookup-h">Game lookup</h2>
      <div className="filters">
        <label>
          <span className="muted small">Season</span>
          <select value={season} onChange={(e) => setSeason(Number(e.target.value))}>
            {SEASONS.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label>
          <span className="muted small">Team</span>
          <select value={team} onChange={(e) => setTeam(e.target.value)}>
            {teams.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </label>
        <label className="grow-1">
          <span className="muted small">Game</span>
          <select value={gameId} onChange={(e) => setGameId(e.target.value)} disabled={!games.length}>
            {!games.length && <option value="">No games found</option>}
            {games.map((x) => (
              <option key={x.game_id} value={x.game_id}>
                {ROUND[x.game_type] || `Week ${x.week}`}: {x.away_team} at {x.home_team}
              </option>
            ))}
          </select>
        </label>
      </div>

      {error && <p className="error">{error}</p>}

      {g && (
        <div className="game">
          <div>
            <div className="muted small">{ROUND[g.game_type] || `Week ${g.week}`}, {g.stadium}</div>
            <div className="game-title">{g.away_team} {g.away_score}, {g.home_team} {g.home_score}</div>
            <div className="muted small">Kickoff {g.kickoff_time_et} ET{g.kickoff_at_utc ? ` (${g.kickoff_at_utc.slice(11, 16)} UTC)` : ''}</div>
          </div>
          <div className="three">
            <Stat label="Closing total" value={g.total_line ?? 'none'} />
            <Stat label="Final points" value={g.total_points} />
            <Stat label="Result" value={diff == null ? 'n/a' : diff === 0 ? 'Push' : diff > 0 ? `Over by ${diff}` : `Under by ${-diff}`} tone={diff > 0 ? 'over' : diff < 0 ? 'under' : ''} />
          </div>
          {detail.hours.length > 0 ? (
            <div>
              <div className="muted small">Weather during the game</div>
              <div className="hours">
                {detail.hours.map((h) => (
                  <div key={h.observed_at_utc} className="hour">
                    <div className="muted small">{h.observed_at_utc.slice(11, 16)} UTC</div>
                    <div className="bold">{h.temperature_f.toFixed(1)}°F</div>
                    <div className="muted small">{Math.round(h.wind_speed_mph)} mph</div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <p className="muted small">{detail.hours_note}</p>
          )}
          <p className="muted small">One game can go either way. The pattern only shows up across thousands of games.</p>
        </div>
      )}
    </section>
  )
}

function Stat({ label, value, tone }) {
  return (
    <div>
      <div className="muted small">{label}</div>
      <div className={`stat ${tone || ''}`}>{value}</div>
    </div>
  )
}
