import { useEffect, useState } from 'react'
import TagFilter from '../components/TagFilter'
import ImageGrid from '../components/ImageGrid'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

function Home() {
  const [tags, setTags] = useState([])
  const [images, setImages] = useState([])
  const [activeTag, setActiveTag] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`${API_URL}/api/tags`).then(r => r.json()).then(setTags)
  }, [])

  useEffect(() => {
    setLoading(true)
    const url = activeTag
      ? `${API_URL}/api/images?tag=${encodeURIComponent(activeTag)}`
      : `${API_URL}/api/images`
    fetch(url)
      .then(r => r.json())
      .then(data => { setImages(data); setLoading(false) })
  }, [activeTag])

  return (
    <div className="max-w-6xl mx-auto px-6 py-12">
      <header className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight">Portfolyo</h1>
        <p className="text-phosphor/50 mt-1">Seçili çalışmalar</p>
      </header>

      <div className="mb-8">
        <TagFilter tags={tags} activeTag={activeTag} onSelect={setActiveTag} />
      </div>

      <div key={activeTag || 'all'} className="animate-fadein">
        {loading ? (
          <div className="text-center py-24 text-phosphor/40">Yükleniyor...</div>
        ) : (
          <ImageGrid images={images} />
        )}
      </div>
    </div>
  )
}

export default Home