import { socials } from '../data/profile'

function Footer() {
  return (
    <footer id="footer-contact" className="border-t border-white/5 mt-24">
      <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm text-phosphor/50">
        <p>© {new Date().getFullYear()} Vasquenos. Tüm hakları saklıdır.</p>
        <div className="flex gap-5">
          <a href={socials.instagram} target="_blank" rel="noreferrer" className="hover:text-phosphor transition-colors">Instagram</a>
          <a href={socials.behance} target="_blank" rel="noreferrer" className="hover:text-phosphor transition-colors">Behance</a>
          <a href={`mailto:${socials.email}`} className="hover:text-phosphor transition-colors">Mail</a>
        </div>
      </div>
    </footer>
  )
}

export default Footer