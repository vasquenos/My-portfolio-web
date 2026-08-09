import { useEffect, useState } from 'react'
import TagFilter from '../components/TagFilter'
import ImageGrid from '../components/ImageGrid'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

function Home() {
  const [tags, setTags] = useState([])
  const [images, setImages] = useState([])
  const [activeTag, setActiveTag] = useState(null)
  const [loading, setLoading] = useState(true)
  const [selectedImage, setSelectedImage] = useState(null)

  useEffect(() => {
    fetch(`${API_URL}/api/tags`).then(r => r.json()).then(setTags)
  }, [])

  useEffect(() => {
    const url = activeTag
      ? `${API_URL}/api/images?tag=${encodeURIComponent(activeTag)}`
      : `${API_URL}/api/images`
    fetch(url)
      .then(r => r.json())
      .then(data => { setImages(data); setLoading(false) })
  }, [activeTag])

  const selectTag = (tag) => { setActiveTag(tag); setLoading(true) }

  useEffect(() => {
    const handleEsc = (e) => e.key === 'Escape' && setSelectedImage(null)
    window.addEventListener('keydown', handleEsc)
    return () => window.removeEventListener('keydown', handleEsc)
  }, [])

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <header className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight">Portfolyo</h1>
        <p className="text-phosphor/50 mt-1">Seçili çalışmalar</p>
      </header>

      <div className="mb-8">
        <TagFilter tags={tags} activeTag={activeTag} onSelect={selectTag} />
      </div>

      <div key={activeTag || 'all'} className="animate-fadein">
        {loading ? (
          <div className="text-center py-24 text-phosphor/40">Yükleniyor...</div>
        ) : (
          <ImageGrid images={images} onImageClick={setSelectedImage} />
        )}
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