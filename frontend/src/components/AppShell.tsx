import { useEffect, useState, type ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ROLE_HOMES } from '../services/api'
import type { User, UserRole } from '../types'
import { BrandMark } from './BrandMark'

interface NavItem {
  label: string
  to: string
  icon: 'book' | 'bookmark' | 'edit' | 'users' | 'shield' | 'person' | 'devices' | 'live'
  exact?: boolean
  badge?: string
}

interface LocalNavItem {
  label: string
  to: string
}

const ROLE_LABELS: Record<UserRole, string> = {
  learner: 'Espace apprenant',
  teacher: 'Espace formateur',
  admin: 'Administration',
}

function SidebarIcon({ name }: { name: NavItem['icon'] | 'home' | 'logout' }) {
  switch (name) {
    case 'book':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5v-12Z" />
          <path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 7h7" />
        </svg>
      )
    case 'bookmark':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 4.5A1.5 1.5 0 0 1 7.5 3h9A1.5 1.5 0 0 1 18 4.5V21l-6-4-6 4V4.5Z" />
        </svg>
      )
    case 'edit':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m15 5 4 4M4 20l4-.8L19 8a2.8 2.8 0 0 0-4-4L4 15l-1 5Z" />
        </svg>
      )
    case 'users':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="9" cy="8" r="3" />
          <path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5a3 3 0 0 1 0 6m2 3a4 4 0 0 1 3 4v2" />
        </svg>
      )
    case 'shield':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 3 20 6v5c0 5-3.4 8.3-8 10-4.6-1.7-8-5-8-10V6l8-3Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      )
    case 'person':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="8" r="4" />
          <path d="M4 21c.8-4 3.5-6 8-6s7.2 2 8 6" />
        </svg>
      )
    case 'devices':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="4" width="13" height="12" rx="2" />
          <path d="M7 20h5m-2-4v4m8-10h5v10h-8v-5" />
        </svg>
      )
    case 'live':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="6" width="14" height="12" rx="2.5" />
          <path d="m16 10 6-3v10l-6-3" />
          <circle cx="6.5" cy="10.5" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      )
    case 'home':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1V10Z" />
        </svg>
      )
    case 'logout':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M10 17l5-5-5-5m5 5H3" />
          <path d="M12 3h6a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-6" />
        </svg>
      )
  }
}
 
interface AppShellProps {
  user: User
  onLogout: () => Promise<void>
  spaceLabel: string
  localNav: LocalNavItem[]
  wide?: boolean
  children: ReactNode
}

export function AppShell({
  user,
  onLogout,
  spaceLabel,
  localNav,
  wide = false,
  children,
}: AppShellProps) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const role: UserRole = user?.role ?? 'learner'

  useEffect(() => {
    document.body.classList.add('has-app-sidebar', `role-${role}`)
    return () => {
      document.body.classList.remove(
        'has-app-sidebar',
        'role-learner',
        'role-teacher',
        'role-admin',
        'sidebar-open',
      )
    }
  }, [role])

  useEffect(() => {
    document.body.classList.toggle('sidebar-open', sidebarOpen)
  }, [sidebarOpen])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSidebarOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [])

  const initials =
    (user?.name || user?.email || 'CE')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toLocaleUpperCase('fr') ?? '')
      .join('') || 'CE'

  const roleItems: Record<UserRole, NavItem[]> = {
    learner: [
      { label: 'Catalogue des cours', to: '/learner/courses', icon: 'book' },
      { label: 'Mes inscriptions', to: '/learner/enrollments', icon: 'bookmark' },
      { label: 'Sessions live', to: '/learner/lives', icon: 'live', badge: 'Live' },
    ],
    teacher: [
      { label: 'Mes cours', to: '/teacher/courses', icon: 'book' },
      { label: 'Créer un cours', to: '/teacher/courses/new', icon: 'edit', exact: true },
      { label: 'Inscriptions', to: '/teacher/enrollments', icon: 'users' },
      { label: 'Sessions live', to: '/teacher/lives', icon: 'live', badge: 'Live' },
    ],
    admin: [
      { label: 'Utilisateurs', to: '/admin/users', icon: 'users' },
      { label: 'Catalogue public', to: '/catalogue', icon: 'book' },
      { label: 'Sessions live', to: '/admin/lives', icon: 'live', badge: 'Live' },
    ],
  }

  const accountItems: NavItem[] = [
    { label: 'Mon profil', to: '/account/profile', icon: 'person' },
    { label: 'Mes sessions', to: '/account/sessions', icon: 'devices' },
  ]

  const isNavActive = (item: NavItem) => {
    if (item.exact) return pathname === item.to
    if (item.to === '/teacher/courses' && pathname === '/teacher/courses/new') return false
    return pathname === item.to || pathname.startsWith(`${item.to}/`)
  }

  const handleLogout = async () => {
    setSidebarOpen(false)
    await onLogout()
    navigate('/', { replace: true })
  }

  return (
    <>
      <aside className="app-sidebar" id="app-sidebar" aria-label="Navigation de l’application">
        <Link className="sidebar-brand" to="/" onClick={() => setSidebarOpen(false)}>
          <BrandMark className="sidebar-brand__mark" />
          <span>
            <strong>Cours En Ligne</strong>
            <small>VOTRE ESPACE DE FORMATION</small>
          </span>
        </Link>

        <nav className="sidebar-nav" aria-label="Navigation de l’espace">
          <section className="sidebar-group" aria-labelledby="sidebar-space-heading">
            <p className="sidebar-group__label" id="sidebar-space-heading">NAVIGATION</p>
            {roleItems[role].map((item) => {
              const current = isNavActive(item)
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`sidebar-link${current ? ' is-active' : ''}`}
                  aria-current={current ? 'page' : undefined}
                  onClick={() => setSidebarOpen(false)}
                >
                  <SidebarIcon name={item.icon} />
                  <span>{item.label}</span>
                  {item.badge && <span className="sidebar-badge">{item.badge}</span>}
                </Link>
              )
            })}
          </section>

          <section className="sidebar-group" aria-labelledby="sidebar-account-heading">
            <p className="sidebar-group__label" id="sidebar-account-heading">COMPTE & SÉCURITÉ</p>
            {accountItems.map((item) => {
              const current = isNavActive(item)
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`sidebar-link${current ? ' is-active' : ''}`}
                  aria-current={current ? 'page' : undefined}
                  onClick={() => setSidebarOpen(false)}
                >
                  <SidebarIcon name={item.icon} />
                  <span>{item.label}</span>
                  {item.badge && <span className="sidebar-badge">{item.badge}</span>}
                </Link>
              )
            })}
          </section>
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-user">
            <span className="avatar avatar--sm">{initials}</span>
            <div className="sidebar-user__info">
              <strong>{user?.name ?? 'Mon compte'}</strong>
              <small>{user?.email ?? ''}</small>
            </div>
          </div>
          <Link className="sidebar-home" to="/" onClick={() => setSidebarOpen(false)}>
            <SidebarIcon name="home" />
            <span>Accueil du portail</span>
          </Link>
          <button type="button" className="sidebar-logout" onClick={() => void handleLogout()}>
            <SidebarIcon name="logout" />
            <span>Se déconnecter</span>
          </button>
        </div>

      </aside>

      <header className="site-header">
        <div className="site-header__inner">
          <button
            type="button"
            className="sidebar-toggle"
            aria-label={sidebarOpen ? 'Fermer le menu' : 'Ouvrir le menu'}
            aria-controls="app-sidebar"
            aria-expanded={sidebarOpen}
            onClick={() => setSidebarOpen((prev) => !prev)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          <Link to="/" className="brand">
            <BrandMark />
            <span>Cours En Ligne</span>
            <span className="brand__space">{spaceLabel}</span>
          </Link>

          <nav className="local-nav" aria-label={`Destinations de ${spaceLabel}`}>
            {localNav.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="local-nav__link"
                aria-current={pathname === item.to || pathname.startsWith(`${item.to}/`) ? 'page' : undefined}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="header-menus">
            <details className="menu">
              <summary className="menu__trigger">
                Espaces
                <svg className="chev" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </summary>
              <div className="menu__panel">
                <div className="menu__group">
                  <p className="menu__label">Aller à</p>
                  <Link className="menu__item" to="/">
                    Portail
                  </Link>
                  <Link className="menu__item" to={ROLE_HOMES[role]} aria-current="page">
                    {ROLE_LABELS[role]}
                  </Link>
                </div>
              </div>
            </details>

            <details className="menu">
              <summary className="menu__trigger" aria-label="Mon compte">
                <span className="avatar avatar--sm">{initials}</span>
                <svg className="chev" viewBox="0 0 24 24" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </summary>
              <div className="menu__panel">
                <div className="menu__identity">
                  <span className="avatar">{initials}</span>
                  <div>
                    <p className="menu__identity-name">{user?.name ?? 'Mon compte'}</p>
                  </div>
                </div>
                <div className="menu__group">
                  <Link
                    className="menu__item"
                    to="/account/profile"
                    aria-current={pathname === '/account/profile' ? 'page' : undefined}
                  >
                    Mon profil
                  </Link>
                  <button
                    type="button"
                    className="menu__item"
                    onClick={() => void handleLogout()}
                  >
                    Se déconnecter
                  </button>
                </div>
              </div>
            </details>
          </div>
        </div>
      </header>

      <main className={`page${wide ? ' page--wide' : ''}`}>{children}</main>

      <button
        type="button"
        className="sidebar-overlay"
        aria-label="Fermer le menu"
        onClick={() => setSidebarOpen(false)}
      />
    </>
  )
}
