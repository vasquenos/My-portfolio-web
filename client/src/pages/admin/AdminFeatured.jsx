import { useEffect, useState, useCallback } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

function AdminFeatured({ token }) {
  const [allImages, setAllImages] = useState([])
  const [featured, setFeatured] = useState([])
  const [message, setMessage] = useState('')

  const loadAll = useCallback(() => fetch(`${API_URL}/api/images`).then(r => r.json()).then(setAllImages), [])
  const loadFeatured = useCallback(() => fetch(`${API_URL}/api/featured`).then(r => r.json()).then(setFeatured), [])

  useEffect(() => { loadAll(); loadFeatured() }, [loadAll, loadFeatured])

  const featuredIds = new Set(featured.map(f => f.id))

  const toggleFeatured = (imageId) => {
    let newIds
    if (featuredIds.has(imageId)) {
      newIds = featured.filter(f => f.id !== imageId).map(f => f.id)
    } else {
      newIds = [...featured.map(f => f.id), imageId]
    }
    saveFeatured(newIds)
  }

  const moveFeatured = async (index, dir) => {
    const newFeatured = [...featured]
    const swapIndex = index + dir
    if (swapIndex < 0 || swapIndex >= newFeatured.length) return
    ;[newFeatured[index], newFeatured[swapIndex]] = [newFeatured[swapIndex], newFeatured[index]]
    setFeatured(newFeatured)
    await fetch(`${API_URL}/api/featured`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ image_ids: newFeatured.map(f => f.id) })
    })
  }

  const saveFeatured = async (ids) => {
    setMessage('Kaydediliyor...')
    const res = await fetch(`${API_URL}/api/featured`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ image_ids: ids })
    })
    if (res.ok) { loadFeatured(); setMessage('Kaydedildi ✔') }
    else setMessage('Kaydedilemedi')
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-xl font-bold mb-1">Öne Çıkan Görseller</h2>
        <p className="text-xs text-phosphor/40">Anasayfadaki slider'da görünecek görselleri seç. Tiklediğin görseller slider'a eklenecek.</p>
      </div>

      {/* Seçili Öne Çıkanlar */}
      {featured.length > 0 && (
        <div>
          <p className="text-sm font-semibold mb-3">Slider Sırası ({featured.length})</p>
          <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
            {featured.map((img, i) => (
              <div key={img.id} className="relative shrink-0 group">
                <img src={img.image_url} alt={img.title} className="w-32 h-24 object-cover rounded-lg border border-phosphor/30" />
                <div className="absolute inset-0 bg-ink/60 rounded-lg opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1">
                  <button onClick={() => moveFeatured(i, -1)} disabled={i === 0}
                    className="text-phosphor disabled:opacity-30 text-lg px-1">←</button>
                  <button onClick={() => toggleFeatured(img.id)}
                    className="text-red-400 hover:text-red-300 text-lg px-1">✕</button>
                  <button onClick={() => moveFeatured(i, 1)} disabled={i === featured.length - 1}
                    className="text-phosphor disabled:opacity-30 text-lg px-1">→</button>
                </div>
                <span className="absolute top-1 left-1 bg-ink/80 text-[10px] px-1.5 py-0.5 rounded">{i + 1}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tüm Görseller */}
      <div>
        <p className="text-sm font-semibold mb-3">Tüm Görseller ({allImages.length})</p>
        <p className="text-xs text-phosphor/40 mb-3">Slider'a eklemek istediğin görsellere tıkla.</p>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
          {allImages.map(img => (
            <div key={img.id} onClick={() => toggleFeatured(img.id)}
              className={`relative aspect-[4/3] rounded-lg overflow-hidden cursor-pointer border-2 transition-all ${
                featuredIds.has(img.id) ? 'border-phosphor shadow-phosphor' : 'border-graphite-2 hover:border-phosphor/40'
              }`}>
              <img src={img.image_url} alt={img.title} className="w-full h-full object-cover" />
              {featuredIds.has(img.id) && (
                <div className="absolute top-2 right-2 bg-phosphor text-ink text-xs font-bold w-5 h-5 rounded-full flex items-center justify-center">✓</div>
              )}
              <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-ink/80 to-transparent p-1.5">
                <p className="text-[10px] truncate text-phosphor/80">{img.title || 'Başlıksız'}</p>
              </div>
            </div>
          ))}
        </div>
        {allImages.length === 0 && <p className="text-phosphor/30 text-sm">Henüz görsel yüklenmemiş.</p>}
      </div>

      {message && <p className="text-sm text-phosphor/70">{message}</p>}
    </div>
  )
}

export default AdminFeatured
