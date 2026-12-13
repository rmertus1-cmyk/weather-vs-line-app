import { useEffect, useState } from 'react'
import { get, fmtInt, fmtPct } from '../api.js'

export default function Kpis({ era }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setError('')
    get(`/api/summary?era=${encodeURIComponent(era)}`).then(setData).catch((e) => setError(e.message))
  }, [era])

  if (error) return <p className="error">Couldn't load the headline numbers: {error}</p>
  if (!data) return <div className="kpis loading" aria-busy="true" />

  const gap = data.high_wind_vs_dome_gap_pts
  return (
    <section className="kpis" aria-label="Headline numbers">
      <Kpi label="Wind priced in by the line" value={fmtPct(data.wind_priced_in_pct)} note="100% would mean fully priced in" tone="good" />
      <Kpi label="Windy games vs. domes" value={`${gap < 0 ? '−' : '+'}${Math.abs(gap).toFixed(2)} pts`} note="Further under the line in 15+ mph wind" tone="under" />
      <Kpi label="Under rate in bad weather" value={fmtPct(data.bad_weather_under_rate_pct)} note="50% would mean priced correctly" />
      <Kpi label="Games analyzed" value={fmtInt(data.games)} note="Outdoor games plus the dome comparison group" />
    </section>
  )
}

function Kpi({ label, value, note, tone }) {
  return (
    <div className="card kpi">
      <div className="muted small">{label}</div>
      <div className={`kpi-value ${tone || ''}`}>{value}</div>
      <div className="muted small">{note}</div>
    </div>
  )
}
