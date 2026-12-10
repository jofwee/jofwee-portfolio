import { useAsync } from '../hooks/useAsync'
import { visitorNumber } from '../lib/queries'

/** " · visitor #01337" in the footer. Hidden until it loads, and if it fails (e.g. extras.sql not run). */
export default function VisitorCount() {
  const state = useAsync('visitor-number', visitorNumber)
  if (state.status !== 'success' || !Number.isFinite(state.data)) return null
  return <> · visitor #{String(state.data).padStart(5, '0')}</>
}
