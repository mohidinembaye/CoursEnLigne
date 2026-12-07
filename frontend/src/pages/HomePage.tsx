import { Link, useNavigate } from 'react-router-dom'
import { BrandMark } from '../components/BrandMark'
import { ROLE_HOMES } from '../services/api'
import type { User } from '../types'

interface HomePageProps {
  user: User | null
  onLogout: () => Promise<void>
}

export function HomePage({ user, onLogout }: HomePageProps) {
  const navigate = useNavigate()
  const roleHome = user ? ROLE_HOMES[user.role] : '/login'

  const handleLogout = async () => {
    await onLogout()
    navigate('/', { replace: true })
  }

  return (
    <>
      <header className="site-header">
        <div className="site-header__inner home-header">
          <Link to="/" className="brand" aria-label="Cours En Ligne, accueil">
            <BrandMark />
            <span>Cours En Ligne</span>
          </Link>

          <nav className="home-nav" aria-label="Navigation principale">
            <Link to="/" aria-current="page">
              Accueil
            </Link>
            <Link to="/catalogue">Formations</Link>
            <a href="#live-feature">Classes en direct</a>
            <a href="#atouts">Fonctionnalités</a>
          </nav>

          <div className="home-header__actions">
            {user ? (
              <>
                <button type="button" className="home-login" onClick={() => void handleLogout()}>
                  Déconnexion
                </button>
                <Link to={roleHome} className="btn btn--primary btn--sm">
                  Mon espace ({user.name.split(' ')[0]})
                </Link>
              </>
            ) : (
              <>
                <Link to="/login" className="home-login">Connexion</Link>
                <Link to="/auth/register" className="btn btn--primary btn--sm">Créer un compte</Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="page home-page">
        <section className="home-hero" aria-labelledby="home-title">
          <div className="home-hero__copy">
            <span className="home-eyebrow">
              <span></span> PLATEFORME DE FORMATION & CLASSES EN DIRECT
            </span>
            <h1 id="home-title">
              Formez, apprenez
              <br />
              et interagissez <em>en direct.</em>
            </h1>
            <p>
              Centralisez vos parcours de formation, animez des séances vidéo interactives avec quiz
              et sondages en temps réel, et suivez la progression de chaque apprenant.
            </p>
            <div className="home-hero__actions">
              <Link className="btn btn--primary" to="/catalogue">
                Explorer le catalogue{' '}
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M5 12h14m-6-6 6 6-6 6" />
                </svg>
              </Link>
              <Link className="btn btn--secondary" to={user ? roleHome : '/auth/register'}>
                {user ? 'Accéder à mon espace' : 'Créer un compte'}
              </Link>
            </div>
            <div className="home-trust" aria-label="Points clés">
              <span>✓ Parcours modulaires</span>
              <span>✓ Visioconférence HD intégrée</span>
              <span>✓ Quiz & suivi d’engagement</span>
            </div>
          </div>

          <div className="home-hero__visual" aria-hidden="true">
            <svg className="home-art" viewBox="0 0 520 420" fill="none">
              <circle cx="260" cy="206" r="168" fill="#EFF6FF" />
              <circle
                cx="260"
                cy="206"
                r="146"
                stroke="#BFDBFE"
                strokeWidth="1.5"
                strokeDasharray="5 9"
              />
              <path
                className="home-art__spark home-art__spark--one"
                d="M92 122v18m-9-9h18"
                stroke="#2563EB"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <path
                className="home-art__spark home-art__spark--two"
                d="M428 106v16m-8-8h16"
                stroke="#0F766E"
                strokeWidth="3"
                strokeLinecap="round"
              />

              {/* Hémisphère gauche : circuit imprimé */}
              <g stroke="#0F172A" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M252 62h-16l-18 18v26l14 14v24l-14 14v56l14 14v32l-16 16v34l18 18v52" />
                <path d="M252 62v290" strokeWidth="2.2" />
                <path d="M228 74h-22l-26 26v24l-16 16v42l-14 14v38l14 14v30l24 24v28l22 22v22" />
                <path d="M206 102l-22 22v34l-14 14" />
                <path d="M218 134l-24 24v40l-18 18" />
                <path d="M232 168l-20 20v36l-18 18v24" />
                <path d="M218 228l-22 22v26l16 16" />
                <path d="M236 270l-20 20v30" />
                <path d="M252 104h-14l-14 14" stroke="#2563EB" />
                <path d="M252 152h-12l-16 16v22" stroke="#2563EB" />
                <path d="M252 212h-18l-16 16" stroke="#2563EB" />
                <path d="M252 260h-14l-14 14v24" stroke="#2563EB" />
                <path d="M224 316l-18 18v26" />
              </g>

              {/* Nœuds du circuit */}
              <g fill="#0F172A">
                <circle cx="206" cy="102" r="4.5" />
                <circle cx="170" cy="172" r="4.5" />
                <circle cx="176" cy="216" r="4.5" />
                <circle cx="150" cy="234" r="4.5" />
                <circle cx="194" cy="266" r="4.5" />
                <circle cx="188" cy="300" r="4.5" />
                <circle cx="212" cy="292" r="4.5" />
                <circle cx="216" cy="320" r="4.5" />
                <circle cx="206" cy="360" r="4.5" />
                <circle cx="234" cy="380" r="4.5" />
                <circle cx="252" cy="352" r="4.5" />
              </g>
              <g fill="#2563EB">
                <circle cx="224" cy="118" r="4.5" />
                <circle cx="224" cy="190" r="4.5" />
                <circle cx="218" cy="228" r="4.5" />
                <circle cx="224" cy="298" r="4.5" />
              </g>

              {/* Hémisphère droit : cerveau organique */}
              <g stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
                <path
                  d="M268 62c22-4 44 6 54 24 18 4 30 20 28 38 14 12 18 32 10 48 12 16 10 38-2 52 8 18 2 40-14 50-4 20-20 34-40 36-10 12-26 16-38 8V62Z"
                  fill="#FFFFFF"
                />
                <path d="M268 92c14-2 26 6 30 18 10-2 20 4 24 14" />
                <path d="M268 126c16 0 28 10 30 24 14 2 24 14 24 28" />
                <path d="M268 164c12 4 20 14 18 26 14 4 24 16 22 30" />
                <path d="M268 206c16-2 30 8 34 22 12 2 20 12 20 24" />
                <path d="M268 248c14 2 24 12 26 24 10 2 18 10 18 20" />
                <path d="M268 286c12 2 22 10 26 20" />
                <path d="M322 132c10 8 14 22 8 34" />
                <path d="M332 186c8 10 8 24 0 34" />
                <path d="M312 238c8 10 6 24-4 32" />
                <path d="M294 148c-8 8-10 20-4 30" />
                <path d="M298 202c-8 8-8 20-2 28" />
                <path d="M282 316v28l-12 12v18" stroke="#0F766E" />
                <path d="M296 312v22l12 12v14" stroke="#0F766E" />
              </g>
              <g fill="#0F766E">
                <circle cx="270" cy="374" r="4.5" />
                <circle cx="308" cy="360" r="4.5" />
              </g>
            </svg>
            <div className="home-art-note">
              <span className="home-art-note__icon">
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z" />
                  <path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z" />
                </svg>
              </span>
              <span>
                <strong>Savoir &amp; Technologie</strong>
                <small>Apprentissage interactif</small>
              </span>
            </div>
          </div>
        </section>

        <section id="atouts" className="home-benefits home-benefits--cards" aria-label="Les atouts de la plateforme">
          <article className="home-benefit panel">
            <span className="home-benefit__icon home-benefit__icon--green">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v17H6.5A2.5 2.5 0 0 1 4 17.5v-12Z" />
                <path d="M4 17.5A2.5 2.5 0 0 1 6.5 15H20M8 7h7" />
              </svg>
            </span>
            <div>
              <h2>Parcours structurés</h2>
              <p>Organisez vos formations par modules et leçons et permettez à chaque apprenant d’avancer à son rythme.</p>
            </div>
          </article>
          <article className="home-benefit panel">
            <span className="home-benefit__icon home-benefit__icon--orange">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M15 10l4.553-2.276A1 1 0 0 1 21 8.618v6.764a1 1 0 0 1-1.447.894L15 14v-4Z" />
                <rect x="3" y="6" width="12" height="12" rx="2" />
              </svg>
            </span>
            <div>
              <h2>Classes en direct HD</h2>
              <p>Lancez des visioconférences avec salle d’attente, partage d’écran, chat temps réel et modération.</p>
            </div>
          </article>
          <article className="home-benefit panel">
            <span className="home-benefit__icon home-benefit__icon--purple">
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M3 3v18h18" />
                <path d="m7 14 4-4 3 3 5-6" />
              </svg>
            </span>
            <div>
              <h2>Pilotage & engagement</h2>
              <p>Animez des quiz, sondages et nuages de mots en direct, et mesurez la participation instantanément.</p>
            </div>
          </article>
        </section>

        <section id="live-feature" className="panel home-showcase" aria-labelledby="showcase-title">
          <div className="home-showcase__copy">
            <span className="home-eyebrow">
              <span></span> STUDIO FORMATEUR & SALLE INTERACTIVE
            </span>
            <h2 id="showcase-title">Une salle de classe pensée pour l’interaction</h2>
            <p>
              Passez de la théorie à la pratique sans changer d’outil : accueillez vos apprenants,
              contrôlez les accès selon le format de la séance et récoltez leurs réponses en direct.
            </p>
            <ul className="home-showcase__list">
              <li>Accès flexible : public sur invitation, authentifié ou réservé aux inscrits du cours</li>
              <li>Demandes de prise de parole et partage d’écran approuvés en un clic</li>
              <li>Statistiques détaillées de présence, réactions et résultats aux activités</li>
            </ul>
          </div>
          <div className="home-showcase__actions">
            <Link to={user ? roleHome : '/login'} className="btn btn--primary">
              {user ? 'Ouvrir mon espace' : 'Accéder à la plateforme'}
            </Link>
            <Link to="/catalogue" className="btn btn--secondary">
              Consulter les cours
            </Link>
          </div>
        </section>

        <section id="catalogue" className="home-course-cta">
          <div>
            <span className="home-eyebrow">À VOUS DE JOUER</span>
            <h2>Prêt à lancer votre prochaine formation ?</h2>
            <p>Parcourez le catalogue public ou créez votre compte en quelques secondes.</p>
          </div>
          <div className="flex gap-2" style={{ flexWrap: 'wrap' }}>
            <Link to="/catalogue" className="btn btn--primary">
              Voir le catalogue{' '}
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M5 12h14m-6-6 6 6-6 6" />
              </svg>
            </Link>
            {!user && (
              <Link to="/auth/register" className="btn btn--secondary">
                Créer un compte
              </Link>
            )}
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <Link to="/" className="brand">
          <BrandMark />
          <span>Cours En Ligne</span>
        </Link>
        <p>© 2026 Cours En Ligne · Plateforme de formation & classes virtuelles.</p>
        <div className="home-footer__links">
          <Link to="/catalogue">Catalogue</Link>
          <Link to="/login">Connexion</Link>
          <Link to="/auth/register">Inscription</Link>
        </div>
      </footer>
    </>
  )
}
