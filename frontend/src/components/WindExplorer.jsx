import { useEffect, useState } from 'react'
import { get, fmtInt, fmtPct, fmtPts } from '../api.js'

export default function WindExplorer({ era }) {
  const [buckets, setBuckets] = useState([])
  const [wind, setWind] = useState(16)
  const [error, setError] = useState('')

  useEffect(() => {
    setError('')
    get(`/api/wind-buckets?era=${encodeURIComponent(era)}`).then(setBuckets).catch((e) => setError(e.message))
  }, [era])

  // Pick the outdoor bucket whose range contains the slider value (ranges come from the API).
  const outdoor = buckets.filter((b) => b.min_mph != null)
  const selected = outdoor.find((b) => wind >= b.min_mph && (b.max_mph == null || wind < b.max_mph))

  return (
    <section className="card grow" id="explorer" aria-labelledby="explorer-h">
      <h2 id="explorer-h">Wind explorer</h2>
      <p className="muted">Drag the wind speed to see how games in that range did against the closing over/under.</p>

      {error && <p className="error">Couldn't load wind buckets: {error}</p>}

      <label htmlFor="wind" className="slider-label">
        <span>Wind during the game</span>
        <span className="slider-value">{wind} mph</span>
      </label>
      <input id="wind" type="range" min="0" max="25" step="1" value={wind} onChange={(e) => setWind(Number(e.target.value))} />
      <div className="ticks muted small"><span>0</span><span>10</span><span>15</span><span>25 mph</span></div>

      {selected && (
        <div className="selected">
          <div className="grow-1">
            <div className="muted small">At {wind} mph you're in</div>
            <div className="selected-name">{selected.label} <span className="muted">{selected.range}</span></div>
          </div>
          <Stat label="Went under" value={fmtPct(selected.under_rate_pct)} />
          <Stat label="Avg points vs. line" value={fmtPts(selected.avg_total_miss_pts)} tone={selected.avg_total_miss_pts < 0 ? 'under' : 'over'} />
          <Stat label="Games" value={fmtInt(selected.games)} />
        </div>
      )}

      <div className="bucket-grid">
        {buckets.map((b) => {
          const on = selected && b.wind_bucket === selected.wind_bucket
          return (
            <div key={b.wind_bucket} className={`bucket ${on ? 'on' : ''} ${b.label === 'Dome' ? 'dome' : ''}`}>
              <div className="bold">{b.label}</div>
              <div className="muted small">{b.range}</div>
              <div className="bar-box">
                <div className="bar" style={{ height: `${Math.min(100, (b.under_rate_pct / 60) * 100)}%` }} />
              </div>
              <div className="bucket-value">{fmtPct(b.under_rate_pct)}</div>
              <div className="muted small">under</div>
            </div>
          )
        })}
      </div>
      <p className="muted small">Dashed line = 50%. Calm and dome games land near it; windy games don't.</p>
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
