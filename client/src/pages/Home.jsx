import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import TagFilter from '../components/TagFilter'
import ImageGrid from '../components/ImageGrid'
import FeaturedSlider from '../components/FeaturedSlider'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

function Home() {
  const [tags, setTags] = useState([])
  const [images, setImages] = useState([])
  const [featured, setFeatured] = useState([])
  const [profile, setProfile] = useState(null)
  const [activeTag, setActiveTag] = useState(null)
  const [activeSub, setActiveSub] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selectedImage, setSelectedImage] = useState(null)

  useEffect(() => {
    fetch(`${API_URL}/api/tags`).then(r => r.json()).then(setTags)
    fetch(`${API_URL}/api/profile`).then(r => r.json()).then(data => setProfile(data))
    fetch(`${API_URL}/api/featured`).then(r => r.json()).then(setFeatured)
  }, [])

  useEffect(() => {
    const tag = activeSub || activeTag
    const url = tag
      ? `${API_URL}/api/images?tag=${encodeURIComponent(tag)}`
      : `${API_URL}/api/images`
    fetch(url)
      .then(r => r.json())
      .then(data => { setImages(data); setLoading(false) })
  }, [activeTag, activeSub])

  const selectTag = (tag) => { setActiveTag(tag); setActiveSub(null); setLoading(true) }
  const selectSub = (sub) => { setActiveSub(sub); setLoading(true) }

  useEffect(() => {
    const handleEsc = (e) => e.key === 'Escape' && setSelectedImage(null)
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [])

  const activeMain = tags.find(t => t.name === activeTag) || null
  const subs = activeMain?.children || []

  const parentOf = {}
  tags.forEach(t => t.children.forEach(c => { parentOf[c.name] = t.name }))

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      {/* Hero / Ön Giriş Bölümü */}
      {profile && (profile.name || profile.title || profile.bio) && (
        <section className="mb-16 pt-8 md:pt-16 animate-fadein">
          <div className="max-w-3xl">
            {profile.name && (
              <p className="text-sm uppercase tracking-[0.2em] text-phosphor/50 mb-3">Selam, ben</p>
            )}
            <h1 className="text-4xl md:text-6xl font-bold tracking-tight leading-tight">
              {profile.name && <span className="block">{profile.name}</span>}
              {profile.title && (
                <span className="block text-phosphor/40">{profile.title}</span>
              )}
            </h1>
            {profile.bio && (
              <p className="mt-5 text-phosphor/60 leading-relaxed max-w-xl">{profile.bio}</p>
            )}
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/hakkinda"
                className="bg-phosphor text-ink font-medium px-6 py-2.5 rounded-lg hover:shadow-phosphor transition-all duration-300 text-sm">
                Hakkımda
              </Link>
              <Link to="/deneyim"
                className="bg-graphite border border-graphite-2 text-phosphor/80 hover:border-phosphor/40 font-medium px-6 py-2.5 rounded-lg transition-colors text-sm">
                Deneyimlerim
              </Link>
            </div>
          </div>
        </section>
      )}

      {/* Öne Çıkanlar Slider */}
      {featured.length > 0 && (
        <section className="mb-16 animate-fadein">
          <header className="mb-6">
            <h2 className="text-2xl font-bold tracking-tight">Öne Çıkanlar</h2>
            <p className="text-phosphor/50 mt-1 text-sm">Seçili çalışmalarım</p>
          </header>
          <FeaturedSlider images={featured} />
        </section>
      )}

      {/* Tüm Portfolyo */}
      <section>
        <header className="mb-10">
          <h2 className="text-3xl font-bold tracking-tight">Portfolyo</h2>
          <p className="text-phosphor/50 mt-1">Tüm çalışmalar</p>
        </header>

        <div className="mb-8">
          <TagFilter tags={tags.map(t => t.name)} activeTag={activeTag} onSelect={selectTag} />
        </div>

        <div key={`${activeTag || 'all'}-${activeSub || 'all'}`} className="flex flex-col md:flex-row gap-6 animate-fadein">
          {subs.length > 0 && (
            <aside className="shrink-0 md:w-44">
              <div className="flex md:flex-col gap-2 overflow-x-auto md:overflow-visible pb-2 md:pb-0">
                <button
                  onClick={() => selectSub(null)}
                  className={`whitespace-nowrap px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                    !activeSub
                      ? 'bg-phosphor text-ink border-phosphor font-medium'
                      : 'bg-graphite text-phosphor/70 border-graphite-2 hover:border-phosphor/40'
                  }`}
                >
                  Tümü
                </button>
                {subs.map(s => (
                  <button
                    key={s.name}
                    onClick={() => selectSub(s.name)}
                    className={`whitespace-nowrap px-3 py-1.5 rounded-lg text-sm border transition-colors ${
                      activeSub === s.name
                        ? 'bg-phosphor text-ink border-phosphor font-medium'
                        : 'bg-graphite text-phosphor/70 border-graphite-2 hover:border-phosphor/40'
                    }`}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </aside>
          )}

          <div className="flex-1 min-w-0">
            {loading ? (
              <div className="text-center py-24 text-phosphor/40">Yükleniyor...</div>
            ) : (
              <ImageGrid images={images} onImageClick={setSelectedImage} tagParents={parentOf} />
            )}
          </div>
        </div>
      </section>

      {selectedImage && (
        <div
          onClick={() => setSelectedImage(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-6 cursor-zoom-out"
        >
          <button
            onClick={() => setSelectedImage(null)}
            className="absolute top-6 right-6 text-phosphor/70 hover:text-phosphor text-3xl leading-none"
            aria-label="Kapat"
          >
            ✕
          </button>
          <img
            src={selectedImage.image_url}
            alt={selectedImage.title}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-full object-contain rounded-lg cursor-default"
          />
          {selectedImage.title && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-ink/80 backdrop-blur-md px-5 py-2.5 rounded-full text-sm"
            >
              {selectedImage.title}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default Home