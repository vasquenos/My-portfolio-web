import { Link } from 'react-router-dom'
import { socials } from '../data/profile'

function Header() {
  return (
    <header className="border-b border-white/5 sticky top-0 z-20 bg-[#0a0a0a]/80 backdrop-blur-md">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link to="/" className="font-bold text-lg tracking-tight">
          Vasquenos
        </Link>

        <nav className="flex items-center gap-6 text-sm text-phosphor/60">
          <Link to="/" className="hover:text-phosphor transition-colors">Anasayfa</Link>
          <Link to="/deneyim" className="hover:text-phosphor transition-colors">Deneyim</Link>

          <div className="flex items-center gap-4 pl-4 border-l border-white/10 text-xs font-semibold">
            <a href={socials.linkedin} target="_blank" rel="noreferrer" className="hover:text-phosphor transition-colors" aria-label="LinkedIn">
              in
            </a>
            <a href={socials.behance} target="_blank" rel="noreferrer" className="hover:text-phosphor transition-colors" aria-label="Behance">
              Bē
            </a>
            <a href={socials.instagram} target="_blank" rel="noreferrer" className="hover:text-phosphor transition-colors" aria-label="Instagram">
              IG
            </a>
            <a href={socials.x} target="_blank" rel="noreferrer" className="hover:text-phosphor transition-colors" aria-label="X">
              𝕏
            </a>
            <a href={`mailto:${socials.email}`} className="hover:text-phosphor transition-colors" aria-label="Mail">
              ✉
            </a>
          </div>
        </nav>
      </div>
    </header>
  )
}

export default Header