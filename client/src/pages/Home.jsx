import { useEffect, useState } from 'react'
import TagFilter from '../components/TagFilter'
import ImageGrid from '../components/ImageGrid'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

function Home() {
  const [tags, setTags] = useState([])
  const [images, setImages] = useState([])
  const [activeTag, setActiveTag] = useState(null)
  const [activeSub, setActiveSub] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selectedImage, setSelectedImage] = useState(null)

  useEffect(() => {
    fetch(`${API_URL}/api/tags`).then(r => r.json()).then(setTags)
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
      <header className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight">Portfolyo</h1>
        <p className="text-phosphor/50 mt-1">Seçili çalışmalar</p>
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
