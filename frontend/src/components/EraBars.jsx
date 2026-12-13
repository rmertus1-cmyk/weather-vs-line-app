import { useEffect, useState } from 'react'
import { get, fmtPts } from '../api.js'

export default function EraBars() {
  const [eras, setEras] = useState([])
  const [error, setError] = useState('')

  useEffect(() => { get('/api/eras').then(setEras).catch((e) => setError(e.message)) }, [])

  const max = Math.max(...eras.map((e) => Math.abs(e.miss_per_10mph_wind_pts)), 1)

  return (
    <section className="card side" aria-labelledby="era-h">
      <h2 id="era-h">Has the market learned?</h2>
      <p className="muted">Points the line misses for every extra 10 mph of wind.</p>
      {error && <p className="error">{error}</p>}
      <div className="era-list">
        {eras.map((e) => (
          <div key={e.era} className="era-row">
            <div className="era-label">{e.era.replace('-', ' to ')}</div>
            <div className="era-track">
              <div className="era-bar" style={{ width: `${(Math.abs(e.miss_per_10mph_wind_pts) / max) * 100}%` }} />
            </div>
            <div className="era-value under">{fmtPts(e.miss_per_10mph_wind_pts)}</div>
          </div>
        ))}
      </div>
      <p className="muted small">If the market had caught up, these bars would shrink toward zero.</p>
    </section>
  )
}
