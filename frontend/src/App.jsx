import { useEffect, useState } from 'react'
import { get } from './api.js'
import Kpis from './components/Kpis.jsx'
import WindExplorer from './components/WindExplorer.jsx'
import GameLookup from './components/GameLookup.jsx'
import EraBars from './components/EraBars.jsx'
import StadiumTable from './components/StadiumTable.jsx'

const ERAS = [
  { value: 'all', label: 'All seasons' },
  { value: '2000-2009', label: '2000 to 2009' },
  { value: '2010-2019', label: '2010 to 2019' },
  { value: '2020+', label: '2020+' },
]

export default function App() {
  const [era, setEra] = useState('all')
  const [status, setStatus] = useState(null)

  useEffect(() => {
    get('/api/status').then(setStatus).catch(() => setStatus(null))
  }, [])

  return (
    <div className="page">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#3FB950" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M3 8h11a3 3 0 1 0-3-3" />
              <path d="M3 12h16a3 3 0 1 1-3 3" />
              <path d="M3 16h7" />
            </svg>
            <span>Weather vs. the Line</span>
          </div>
          <label className="era-picker">
            <span>Seasons</span>
            <select value={era} onChange={(e) => setEra(e.target.value)}>
              {ERAS.map((e) => (
                <option key={e.value} value={e.value}>{e.label}</option>
              ))}
            </select>
          </label>
          {status && (
            <span className={`mode ${status.mode}`}>
              {status.mode === 'live' ? 'Live from Databricks' : 'Sample data (mock mode)'}
            </span>
          )}
        </div>
      </header>

      <main className="content">
        <section className="intro">
          <h1>Does Vegas underestimate the weather?</h1>
          <p>
            5,300+ outdoor NFL games since 2000, matched with the weather during each game.
            The closing over/under adjusts for less than half of wind's real effect on scoring.
          </p>
        </section>

        <Kpis era={era} />

        <div className="row">
          <WindExplorer era={era} />
          <GameLookup />
        </div>

        <div className="row">
          <EraBars />
          <StadiumTable />
        </div>

        <footer className="footer">
          <span>Every number comes from the gold metric view in Databricks. Sources: nflverse, WeatherData, Open-Meteo.</span>
          <span>Correlation, not causation. Not betting advice.</span>
        </footer>
      </main>
    </div>
  )
}
