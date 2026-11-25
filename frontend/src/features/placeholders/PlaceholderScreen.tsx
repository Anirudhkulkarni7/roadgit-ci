import { navigation } from '../../components/navigation'
import type { View } from '../../components/navigation'

export function PlaceholderScreen({ view, onBack }: {
  view: Exclude<View, 'overview'>
  onBack: () => void
}) {
  const { Icon, label } = navigation[view]
  return (
    <section className="placeholder">
      <h1>{label}</h1>
      <div className="panel">
        <Icon size={36} color="var(--accent)" />
        <h2>{view === 'repairs' ? label : 'Road CI Verification'}</h2>
        <p>{view === 'repairs'
          ? 'This screen will display repair proposals, roadwork conflicts, and the repair lifecycle.'
          : 'This screen will display post-repair vehicle evidence, verification results, and BUILD PASSED / BUILD FAILED statuses.'}</p>
        <small>Frontend screen placeholder</small>
        <button className="secondary-button" onClick={onBack}>Back to Road Health</button>
      </div>
    </section>
  )
}
