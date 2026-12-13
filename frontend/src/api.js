// Small helper for the FastAPI endpoints. Throws with the server's message on errors.
export async function get(path) {
  const res = await fetch(path)
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    throw new Error(body.detail || `Request failed (${res.status})`)
  }
  return res.json()
}

export const fmtPts = (v) => (v == null ? 'n/a' : `${v > 0 ? '+' : v < 0 ? '−' : ''}${Math.abs(v).toFixed(2)}`)
export const fmtPct = (v) => (v == null ? 'n/a' : `${Number(v).toFixed(1)}%`)
export const fmtInt = (v) => (v == null ? 'n/a' : Number(v).toLocaleString('en-US'))
