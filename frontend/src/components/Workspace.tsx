import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Layers3 } from 'lucide-react'
import { navigation, views } from './navigation'
import type { View } from './navigation'
import './workspace.css'

export function Workspace({ view, children }: { view: View; children: ReactNode }) {
  const [links, setLinks] = useState<Record<View, string>>({ overview: '#overview', repairs: '#repairs', checks: '#checks' })
  useEffect(() => {
    function remember() {
      const [page, selection] = window.location.hash.slice(1).split('/')
      if (page === 'overview' || page === 'repairs' || page === 'checks') {
        const href = '#' + page + (selection ? '/' + selection : '')
        setLinks(previous => previous[page] === href ? previous : { ...previous, [page]: href })
      }
    }
    remember()
    window.addEventListener('hashchange', remember)
    return () => window.removeEventListener('hashchange', remember)
  }, [])
  return <div className="workspace">
    <a className="skip-link" href="#workspace-content" onClick={e => {
      e.preventDefault(); document.getElementById('workspace-content')?.focus()
    }}>Skip to content</a>
    <header className="masthead">
      <a className="road-brand" href="#overview" aria-label="ROAD.GIT CI home">
        <img src="/favicon.svg" width="35" height="35" alt=""/>
        <span className="brand-lockup"><span><strong>ROAD.GIT</strong><b>CI</b></span><small>Mobility command center</small></span>
      </a>
      <nav className="product-nav" aria-label="Workspace">
        {views.map(id => {
          const { Icon, label } = navigation[id]
          return <a key={id} href={links[id]} aria-label={label} aria-current={view === id ? 'page' : undefined}>
            <Icon size={16}/><span>{label}</span>
          </a>
        })}
      </nav>
      <div className="mast-team"><Layers3 size={17}/><span>FleetGuard Labs<small>Configure 2026</small></span></div>
    </header>
    <main id="workspace-content" tabIndex={-1}>{children}</main>
  </div>
}
