import type { ReactNode } from 'react'
import { Box, ChevronRight, FlaskConical, Layers3, PanelLeft } from 'lucide-react'
import { navigation, views } from './navigation'
import type { View } from './navigation'
import './workspace.css'

export function Workspace({ view, onNavigate, children }: {
  view: View
  onNavigate: (view: View) => void
  children: ReactNode
}) {
  return (
    <div className="workspace">
      <aside className="sidebar">
        <div className="brand">
          <svg viewBox="0 0 36 36" width="36" height="36" aria-hidden="true">
            <rect width="36" height="36" rx="10" fill="#3ee3ce" />
            <path d="M6 25 17.5 8h4L10 25zm8 3L25.5 11h4L18 28z" fill="#062823"/>
            <path d="m15 20 3-4m1-2 2-3" stroke="#075348" strokeWidth="1.3"/>
          </svg>
          <div><strong>ROAD.GIT <b>CI</b></strong><small>Mobility intelligence</small></div>
        </div>
        <div className="nav-section">
          <p className="eyebrow">Workspace</p>
          <nav aria-label="Workspace">
            {views.map((id) => {
              const { Icon, label } = navigation[id]
              return <button key={id} type="button" aria-current={view === id ? 'page' : undefined}
                onClick={() => onNavigate(id)}><Icon size={17} />{label}</button>
            })}
          </nav>
        </div>
        <div className="sidebar-bottom">
          <div className="event"><Box size={15} /> Configure 2026</div>
          <div className="team"><span className="team-icon"><Layers3 size={18}/></span>
            <div><strong>FleetGuard Labs</strong><small>Team workspace</small></div>
          </div>
        </div>
      </aside>
      <div className="workspace-main">
        <header className="topbar">
          <div className="breadcrumb"><PanelLeft size={15} /><span>Workspace</span><ChevronRight size={13}/><strong>{navigation[view].label}</strong></div>
          <span className="preview-label"><FlaskConical size={13} /> {view === 'overview' ? 'Fleet simulator' : view === 'checks' ? 'Live + demo runs' : 'Demo scenarios'}</span>
        </header>
        <main>{children}</main>
      </div>
    </div>
  )
}
