export interface WorkspaceHeroStat {
  label: string
  value: string | number
  detail: string
}

interface WorkspaceHeroProps {
  variant: 'admin' | 'teacher' | 'learner'
  eyebrow: string
  title: string
  description: string
  stats: WorkspaceHeroStat[]
}

export function WorkspaceHero({ variant, eyebrow, title, description, stats }: WorkspaceHeroProps) {
  return (
    <section className={`workspace-hero workspace-hero--${variant}`} aria-labelledby="workspace-hero-title">
      <div className="workspace-hero__content">
        <p className="workspace-hero__eyebrow"><span aria-hidden="true" />{eyebrow}</p>
        <h1 id="workspace-hero-title">{title}</h1>
        <p className="workspace-hero__description">{description}</p>
        <div className="workspace-hero__stats" aria-label="Résumé de l’espace">
          {stats.map((stat) => (
            <div className="workspace-stat" key={stat.label}>
              <span className="workspace-stat__value">{stat.value}</span>
              <span className="workspace-stat__label">{stat.label}</span>
              <span className="workspace-stat__detail">{stat.detail}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="workspace-hero__art" aria-hidden="true">
        {variant === 'admin' ? (
          <svg viewBox="0 0 240 200" fill="none">
            <circle cx="125" cy="100" r="82" fill="currentColor" opacity=".09" />
            <circle cx="125" cy="100" r="57" stroke="currentColor" strokeWidth="2" opacity=".24" />
            <circle cx="125" cy="76" r="19" fill="currentColor" opacity=".72" />
            <path d="M83 145c3-25 18-39 42-39s39 14 42 39" fill="currentColor" opacity=".72" />
            <circle cx="63" cy="97" r="12" fill="#E9A44B" />
            <path d="M42 139c2-17 10-26 23-26 8 0 14 3 18 10" stroke="#E9A44B" strokeWidth="8" strokeLinecap="round" />
            <circle cx="189" cy="97" r="12" fill="#DA8068" />
            <path d="M211 139c-2-17-10-26-23-26-8 0-14 3-18 10" stroke="#DA8068" strokeWidth="8" strokeLinecap="round" />
          </svg>
        ) : variant === 'teacher' ? (
          <svg viewBox="0 0 240 200" fill="none">
            <circle cx="125" cy="100" r="82" fill="currentColor" opacity=".09" />
            <path d="M60 67c23-10 44-8 65 5v73c-20-13-42-15-65-6V67Z" fill="#F8F8FF" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
            <path d="M125 72c21-13 42-15 65-5v72c-23-9-45-7-65 6V72Z" fill="#F8F8FF" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" />
            <path d="M76 88h31m-31 16h31m36-16h31m-31 16h31" stroke="currentColor" strokeWidth="5" strokeLinecap="round" opacity=".62" />
            <path d="m178 43 5 12 12 5-12 5-5 12-5-12-12-5 12-5 5-12Z" fill="#E9A44B" />
          </svg>
        ) : (
          <svg viewBox="0 0 240 200" fill="none">
            <circle cx="125" cy="100" r="82" fill="currentColor" opacity=".09" />
            <path d="M70 124c0-30 24-54 54-54s54 24 54 54" stroke="currentColor" strokeWidth="9" strokeLinecap="round" opacity=".35" />
            <circle cx="124" cy="82" r="20" fill="currentColor" opacity=".72" />
            <path d="M77 157c4-27 21-42 47-42s43 15 47 42" fill="currentColor" opacity=".72" />
            <path d="m58 65 5 12 12 5-12 5-5 12-5-12-12-5 12-5 5-12Zm136 31 4 9 9 4-9 4-4 9-4-9-9-4 9-4 4-9Z" fill="#E9A44B" />
          </svg>
        )}
        <span className="workspace-hero__art-dot workspace-hero__art-dot--one" />
        <span className="workspace-hero__art-dot workspace-hero__art-dot--two" />
      </div>
    </section>
  )
}
