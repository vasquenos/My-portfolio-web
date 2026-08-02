import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

function AdminUpload() {
  const [title, setTitle] = useState('')
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [existingTags, setExistingTags] = useState([])
  const [selectedTags, setSelectedTags] = useState([])
  const [newTag, setNewTag] = useState('')
  const [message, setMessage] = useState('')
  const [images, setImages] = useState([])
  const navigate = useNavigate()
  const token = localStorage.getItem('admin_token')

  const loadTags = () => {
    fetch(`${API_URL}/api/tags`).then(r => r.json()).then(setExistingTags)
  }

  const loadImages = () => {
    fetch(`${API_URL}/api/images`).then(r => r.json()).then(setImages)
  }

  useEffect(() => {
    if (!token) { navigate('/admin'); return }
    loadTags()
    loadImages()
  }, [])

  const handleFileChange = (e) => {
    const f = e.target.files[0]
    setFile(f)
    setPreview(f ? URL.createObjectURL(f) : null)
  }

  const toggleTag = (tag) => {
    setSelectedTags(prev =>
      prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
    )
  }

  const createNewTag = () => {
    const clean = newTag.trim()
    if (!clean) return
    if (!existingTags.includes(clean)) {
      setExistingTags(prev => [...prev, clean])
    }
    if (!selectedTags.includes(clean)) {
      setSelectedTags(prev => [...prev, clean])
    }
    setNewTag('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!file) { setMessage('Görsel seçmelisin.'); return }
    if (selectedTags.length === 0) { setMessage('En az bir etiket seçmelisin.'); return }
    setMessage('Yükleniyor...')

    const formData = new FormData()
    formData.append('image', file)
    formData.append('title', title)
    formData.append('tags', JSON.stringify(selectedTags))

    try {
      const res = await fetch(`${API_URL}/api/images`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      })
      if (res.status === 401) { navigate('/admin'); return }
      const data = await res.json()
      if (res.ok) {
        setMessage('Yüklendi ✔')
        setTitle(''); setFile(null); setPreview(null); setSelectedTags([])
        loadTags()
        loadImages()
      } else {
        setMessage(data.error || 'Hata oluştu')
      }
    } catch {
      setMessage('Sunucuya bağlanılamadı')
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Bu görseli silmek istediğine emin misin?')) return
    try {
      const res = await fetch(`${API_URL}/api/images/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.status === 401) { navigate('/admin'); return }
      if (res.ok) {
        setImages(prev => prev.filter(img => img.id !== id))
        loadTags()
      }
    } catch {
      alert('Silinemedi, sunucuya bağlanılamadı.')
    }
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <h1 className="text-2xl font-bold mb-8">Yeni Görsel Yükle</h1>

      <form onSubmit={handleSubmit} className="space-y-8 max-w-xl">
        <div>
          <label className="block text-sm text-phosphor/60 mb-2">Başlık</label>
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full bg-graphite border border-graphite-2 rounded-lg px-4 py-2.5 outline-none focus:border-phosphor/50"
          />
        </div>

        <div>
          <label className="block text-sm text-phosphor/60 mb-2">Görsel</label>
          <input
            type="file"
            accept="image/*"
            onChange={handleFileChange}
            className="w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-phosphor file:text-ink file:font-medium"
          />
          {preview && (
            <img src={preview} alt="önizleme" className="mt-3 max-h-64 rounded-lg border border-graphite-2" />
          )}
        </div>

        <div className="border border-graphite-2 rounded-xl p-5 space-y-5">
          <div>
            <p className="text-sm font-semibold mb-3">Etiket Seç</p>
            {existingTags.length === 0 ? (
              <p className="text-sm text-phosphor/40">Henüz etiket yok, aşağıdan ilk etiketi oluştur.</p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {existingTags.map(tag => (
                  <button
                    type="button"
                    key={tag}
                    onClick={() => toggleTag(tag)}
                    className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                      selectedTags.includes(tag)
                        ? 'bg-phosphor text-ink border-phosphor font-medium'
                        : 'bg-ink border-graphite-2 text-phosphor/70 hover:border-phosphor/40'
                    }`}
                  >
                    {selectedTags.includes(tag) ? '✓ ' : ''}{tag}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-graphite-2">
            <p className="text-sm font-semibold mb-3">Yeni Etiket Oluştur</p>
            <div className="flex gap-2">
              <input
                value={newTag}
                onChange={(e) => setNewTag(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), createNewTag())}
                placeholder="örn: business, portrait, branding"
                className="flex-1 bg-ink border border-graphite-2 rounded-lg px-4 py-2 text-sm outline-none focus:border-phosphor/50"
              />
              <button
                type="button"
                onClick={createNewTag}
                className="px-4 py-2 bg-graphite-2 rounded-lg text-sm hover:bg-graphite-2/70 transition-colors"
              >
                Oluştur ve Ekle
              </button>
            </div>
          </div>

          {selectedTags.length > 0 && (
            <div className="pt-4 border-t border-graphite-2">
              <p className="text-xs text-phosphor/50 mb-2">Seçili etiketler:</p>
              <div className="flex flex-wrap gap-1.5">
                {selectedTags.map(t => (
                  <span key={t} className="text-xs px-2.5 py-1 rounded-full bg-phosphor/10 text-phosphor/90">
                    {t}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {message && <p className="text-sm text-phosphor/70">{message}</p>}

        <button
          type="submit"
          className="w-full bg-phosphor text-ink font-medium py-3 rounded-lg hover:shadow-phosphor transition-all duration-300"
        >
          Yükle
        </button>
      </form>

      <div className="mt-16 pt-10 border-t border-graphite-2">
        <h2 className="text-xl font-bold mb-6">Yüklenenler ({images.length})</h2>
        {images.length === 0 ? (
          <p className="text-phosphor/40 text-sm">Henüz görsel yok.</p>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {images.map(img => (
              <div key={img.id} className="relative group rounded-lg overflow-hidden border border-graphite-2 bg-graphite">
                <img src={img.image_url} alt={img.title} className="w-full h-32 object-cover" />
                <div className="p-2">
                  <p className="text-xs truncate text-phosphor/70">{img.title || 'Başlıksız'}</p>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {img.tags.map(t => (
                      <span key={t} className="text-[10px] px-1.5 py-0.5 rounded-full bg-phosphor/10 text-phosphor/60">{t}</span>
                    ))}
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(img.id)}
                  className="absolute top-2 right-2 bg-red-500/90 hover:bg-red-500 text-white text-xs px-2 py-1 rounded-md opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  Sil
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default AdminUpload