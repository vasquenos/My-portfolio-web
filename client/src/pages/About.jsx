import { useEffect, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

function About() {
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    fetch(`${API_URL}/api/profile`).then(r => r.json()).then(setProfile)
  }, [])

  if (!profile) return <div className="text-center py-24 text-phosphor/40">Yükleniyor...</div>

  const socials = profile.socials || {}

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <header className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight">{profile.name || 'Hakkımda'}</h1>
        {profile.title && <p className="text-phosphor/50 mt-1">{profile.title}</p>}
      </header>

      {profile.about && (
        <div className="space-y-4 leading-relaxed text-phosphor/70">
          {profile.about.split('\n').map((paragraph, i) => (
            <p key={i}>{paragraph}</p>
          ))}
        </div>
      )}

      {Object.keys(socials).filter(key => socials[key] && socials[key].trim() !== '').length > 0 && (
        <div className="mt-12">
          <h2 className="text-sm font-semibold text-phosphor/40 uppercase tracking-wider mb-4">İletişim</h2>
          <div className="flex flex-wrap gap-3">
            {Object.entries(socials).filter(([, v]) => v && v.trim() !== '').map(([key, value]) => (
              <a key={key}
                href={key === 'email' ? `mailto:${value}` : value}
                target={key === 'email' ? undefined : '_blank'}
                rel="noreferrer"
                className="px-4 py-2 rounded-lg bg-graphite border border-graphite-2 text-sm capitalize hover:border-phosphor/40 transition-colors">
                {key === 'email' ? 'E-posta' : key}
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

export default About