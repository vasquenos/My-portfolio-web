import { useEffect, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

function Footer() {
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    fetch(`${API_URL}/api/profile`).then(r => r.json()).then(setProfile)
  }, [])

  const socials = profile?.socials || {}
  const socialLabels = Object.entries(socials).filter(([, value]) => value && value.trim() !== '')

  return (
    <footer id="footer-contact" className="border-t border-white/5 mt-24">
      <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-phosphor/50">
        <p>© {new Date().getFullYear()} {profile?.name || 'Portfolyo'}. Tüm hakları saklıdır.</p>
        <div className="flex gap-5">
          {socialLabels.length > 0 ? (
            socialLabels.map(([key, value]) => (
              <a key={key}
                href={key === 'email' ? `mailto:${value}` : value}
                target={key === 'email' ? undefined : '_blank'}
                rel="noreferrer"
                className="hover:text-phosphor transition-colors capitalize">
                {key === 'email' ? 'Mail' : key === 'linkedin' ? 'LinkedIn' : key === 'behance' ? 'Behance' : key === 'instagram' ? 'Instagram' : key}
              </a>
            ))
          ) : (
            <span>Hiçbir sosyal medya bağlantısı yok</span>
          )}
        </div>
      </div>
    </footer>
  )
}

export default Footer