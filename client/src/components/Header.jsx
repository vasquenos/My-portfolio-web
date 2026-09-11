import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

function Header() {
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    fetch(`${API_URL}/api/profile`).then(r => r.json()).then(data => setProfile(data))
  }, [])

  const socials = profile?.socials || {}
  const socialLabels = Object.entries(socials).filter(([, value]) => value && value.trim() !== '')

  return (
    <header className="border-b border-white/5 sticky top-0 z-20 bg-[#0a0a0a]/80 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link to="/" className="font-bold text-lg tracking-tight">
          {profile?.name || 'Portfolyo'}
        </Link>

        <nav className="flex items-center gap-5 text-sm text-phosphor/60">
          <Link to="/" className="hover:text-phosphor transition-colors">Anasayfa</Link>
          <Link to="/hakkinda" className="hover:text-phosphor transition-colors">Hakkımda</Link>
          <Link to="/deneyim" className="hover:text-phosphor transition-colors">Deneyim</Link>
          <Link to="/projeler" className="hover:text-phosphor transition-colors">Projeler</Link>
          <Link to="/etkinlikler" className="hover:text-phosphor transition-colors">Etkinlikler</Link>

          {socialLabels.length > 0 && (
            <div className="hidden md:flex items-center gap-4 pl-4 border-l border-white/10 text-xs font-semibold">
              {socialLabels.map(([key, value]) => {
                let label = key
                if (key === 'linkedin') label = 'in'
                if (key === 'behance') label = 'Bē'
                if (key === 'instagram') label = 'IG'
                if (key === 'x') label = '𝕏'
                if (key === 'email') label = '✉'
                return (
                  <a
                    key={key}
                    href={key === 'email' ? `mailto:${value}` : value}
                    target={key === 'email' ? undefined : '_blank'}
                    rel="noreferrer"
                    className="hover:text-phosphor transition-colors"
                    aria-label={key}
                  >
                    {label}
                  </a>
                )
              })}
            </div>
          )}
        </nav>
      </div>
    </header>
  )
}

export default Header