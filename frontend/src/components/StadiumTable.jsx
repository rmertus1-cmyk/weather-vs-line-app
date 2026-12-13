import { useEffect, useState } from 'react'
import { get, fmtInt, fmtPct, fmtPts } from '../api.js'

export default function StadiumTable() {
  const [rows, setRows] = useState([])
  const [minGames, setMinGames] = useState(100)
  const [error, setError] = useState('')

  useEffect(() => {
    setError('')
    get(`/api/stadiums?min_games=${minGames}`).then(setRows).catch((e) => setError(e.message))
  }, [minGames])

  return (
    <section className="card grow" id="stadiums" aria-labelledby="st-h">
      <div className="card-head">
        <h2 id="st-h">Stadiums</h2>
        <label className="inline">
          <span className="muted small">At least</span>
          <select value={minGames} onChange={(e) => setMinGames(Number(e.target.value))}>
            {[25, 50, 100, 200].map((n) => <option key={n} value={n}>{n} games</option>)}
          </select>
        </label>
      </div>
      {error && <p className="error">{error}</p>}
      <div className="table-box">
        <table>
          <thead>
            <tr><th scope="col">Stadium</th><th scope="col" className="num">Games</th><th scope="col" className="num">Avg vs. line</th><th scope="col" className="num">Went under</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.stadium_name}>
                <td>{r.stadium_name}</td>
                <td className="num">{fmtInt(r.games)}</td>
                <td className={`num bold ${r.avg_total_miss_pts < 0 ? 'under' : 'over'}`}>{fmtPts(r.avg_total_miss_pts)}</td>
                <td className="num">{fmtPct(r.under_rate_pct)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted small">Sorted by biggest miss under the line. Small samples are noisy, so mind the games column.</p>
    </section>
  )
}
