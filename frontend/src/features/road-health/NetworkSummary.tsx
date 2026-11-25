import { Activity, CircleCheck, Route, TriangleAlert } from 'lucide-react'
import { roads } from './sampleRoads'

const cards = [
  { label: 'Road segments', value: roads.length, Icon: Route, tone: 'aqua', line: '0,34 8,34 20,28 28,28 38,21 48,23 61,15 72,17 84,10 94,11 106,4' },
  { label: 'Healthy roads', value: roads.filter(r => r.status === 'healthy').length, Icon: CircleCheck, tone: 'healthy', line: '0,34 10,34 20,27 30,28 43,19 53,22 64,16 74,17 84,9 94,11 106,5' },
  { label: 'Under review', value: roads.filter(r => r.status === 'review').length, Icon: Activity, tone: 'review', line: '0,30 13,30 22,22 35,23 46,17 57,22 69,13 78,13 88,17 97,11 106,13' },
  { label: 'Detected defects', value: roads.filter(r => r.status === 'defect').length, Icon: TriangleAlert, tone: 'defect', line: '0,31 14,31 24,26 35,28 47,18 57,20 69,12 79,18 90,14 99,17 106,12' },
]

export function NetworkSummary() {
  return <section className="summary" aria-label="Static road network summary">
    {cards.map(({ label, value, Icon, tone, line }) => (
      <div className={'panel metric ' + tone} key={label}>
        <div className="metric-label"><span className="icon-tile"><Icon size={16}/></span>{label}</div>
        <strong>{String(value).padStart(2, '0')}</strong>
        <svg viewBox="0 0 106 40" className="spark" aria-hidden="true">
          <defs><linearGradient id={'fill-' + tone} x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".24"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
          <polygon points={'0,40 ' + line + ' 106,40'} fill={'url(#fill-' + tone + ')'}/>
          <polyline points={line} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round"/>
        </svg>
      </div>
    ))}
  </section>
}
