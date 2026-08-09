import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

function AdminUpload() {
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [file, setFile] = useState(null)
  const [preview, setPreview] = useState(null)
  const [existingTags, setExistingTags] = useState([])
  const [selectedTags, setSelectedTags] = useState([])
  const [newTag, setNewTag] = useState('')
  const [newTagParent, setNewTagParent] = useState('')
  const [message, setMessage] = useState('')
  const [images, setImages] = useState([])

  const [editingId, setEditingId] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editDescription, setEditDescription] = useState('')
  const [editTags, setEditTags] = useState([])

  const [renamingTag, setRenamingTag] = useState(null)
  const [renameValue, setRenameValue] = useState('')
  const [tagDragIndex, setTagDragIndex] = useState(null)
  const [childDragIndex, setChildDragIndex] = useState(null)
  const [childDragParent, setChildDragParent] = useState(null)
  const [addChildFor, setAddChildFor] = useState(null)
  const [addChildValue, setAddChildValue] = useState('')

  const [filterTag, setFilterTag] = useState('')
  const [filterImages, setFilterImages] = useState([])
  const [filterDragIndex, setFilterDragIndex] = useState(null)

  const [globalDragIndex, setGlobalDragIndex] = useState(null)

  const navigate = useNavigate()
  const token = localStorage.getItem('admin_token')

  const loadTags = useCallback(() => fetch(`${API_URL}/api/tags`).then(r => r.json()).then(setExistingTags), [])
  const loadImages = useCallback(() => fetch(`${API_URL}/api/images`).then(r => r.json()).then(setImages), [])

  useEffect(() => {
    if (!token) { navigate('/admin'); return }
    loadTags()
    loadImages()
  }, [token, navigate, loadTags, loadImages])

  useEffect(() => {
    if (!filterTag) return
    fetch(`${API_URL}/api/images?tag=${encodeURIComponent(filterTag)}`).then(r => r.json()).then(setFilterImages)
  }, [filterTag])

  const handleFileChange = (e) => {
    const f = e.target.files[0]
    if (f && f.size > 25 * 1024 * 1024) {
      setMessage('Görsel 25MB\'dan büyük olamaz.')
      e.target.value = ''
      setFile(null)
      setPreview(null)
      return
    }
    setFile(f)
    setPreview(f ? URL.createObjectURL(f) : null)
    setMessage('')
  }

  const toggleTag = (tag) => {
    setSelectedTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag])
  }

  const allTagNames = existingTags.flatMap(t => [t.name, ...t.children.map(c => c.name)])

  const parentOf = {}
  existingTags.forEach(t => t.children.forEach(c => { parentOf[c.name] = t.name }))
  const formatTag = (name) => parentOf[name] ? `${parentOf[name]} > ${name}` : name

  const createNewTag = async () => {
    const clean = newTag.trim()
    if (!clean) return
    const res = await fetch(`${API_URL}/api/tags`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name: clean, parent: newTagParent || null })
    })
    const data = await res.json()
    if (res.ok) {
      await loadTags()
      if (!selectedTags.includes(clean)) setSelectedTags(prev => [...prev, clean])
      setNewTag(''); setNewTagParent('')
    } else {
      alert(data.error || 'Etiket eklenemedi')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!file) { setMessage('Görsel seçmelisin.'); return }
    if (selectedTags.length === 0) { setMessage('En az bir etiket seçmelisin.'); return }

    try {
      const signRes = await fetch(`${API_URL}/api/cloudinary/sign`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (signRes.status === 401) { navigate('/admin'); return }
      const sign = await signRes.json()
      if (!signRes.ok) { setMessage(sign.error || 'Yükleme imzası alınamadı'); return }

      setMessage('Cloudinary\'e yükleniyor...')
      const cloudForm = new FormData()
      cloudForm.append('file', file)
      cloudForm.append('api_key', sign.apiKey)
      cloudForm.append('timestamp', sign.timestamp)
      cloudForm.append('folder', sign.folder)
      cloudForm.append('signature', sign.signature)

      const cloudRes = await fetch(`https://api.cloudinary.com/v1_1/${sign.cloudName}/image/upload`, {
        method: 'POST',
        body: cloudForm
      })
      const cloudData = await cloudRes.json()
      if (!cloudRes.ok) { setMessage(cloudData.error?.message || 'Cloudinary yükleme hatası'); return }

      setMessage('Veritabanına kaydediliyor...')
      const res = await fetch(`${API_URL}/api/images`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({
          title,
          description,
          tags: selectedTags,
          image_url: cloudData.secure_url,
          public_id: cloudData.public_id
        })
      })
      if (res.status === 401) { navigate('/admin'); return }
      const data = await res.json()
      if (res.ok) {
        setMessage('Yüklendi ✔')
        setTitle(''); setDescription(''); setFile(null); setPreview(null); setSelectedTags([])
        loadTags(); loadImages()
      } else {
        setMessage(data.error || 'Hata oluştu')
      }
    } catch {
      setMessage('Sunucuya bağlanılamadı')
    }
  }

  const handleDelete = async (id) => {
    if (!confirm('Bu görseli silmek istediğine emin misin?')) return
    const res = await fetch(`${API_URL}/api/images/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
    if (res.status === 401) { navigate('/admin'); return }
    if (res.ok) { setImages(prev => prev.filter(img => img.id !== id)); loadTags() }
  }

  const startEdit = (img) => {
    setEditingId(img.id)
    setEditTitle(img.title || '')
    setEditDescription(img.description || '')
    setEditTags(img.tags)
  }

  const toggleEditTag = (tag) => {
    setEditTags(prev => prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag])
  }

  const saveEdit = async (id) => {
    await fetch(`${API_URL}/api/images/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ title: editTitle, description: editDescription })
    })
    await fetch(`${API_URL}/api/images/${id}/tags`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ tags: editTags })
    })
    setImages(prev => prev.map(img => img.id === id ? { ...img, title: editTitle, description: editDescription, tags: editTags } : img))
    setEditingId(null)
    loadTags()
  }

  const deleteGlobalTag = async (tag) => {
    if (!confirm(`"${tag}" etiketini tamamen silmek istediğine emin misin?`)) return
    const res = await fetch(`${API_URL}/api/tags/${encodeURIComponent(tag)}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
    if (res.ok) { loadTags(); loadImages(); setSelectedTags(prev => prev.filter(t => t !== tag)) }
  }

  const startRenameTag = (tag) => { setRenamingTag(tag); setRenameValue(tag) }

  const saveChildTag = async (parent) => {
    const clean = addChildValue.trim()
    if (!clean) return
    const res = await fetch(`${API_URL}/api/tags`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ name: clean, parent })
    })
    const data = await res.json()
    if (res.ok) { await loadTags(); setAddChildFor(null); setAddChildValue('') }
    else { alert(data.error || 'Alt etiket eklenemedi') }
  }

  const saveRenameTag = async (oldName) => {
    const clean = renameValue.trim()
    if (!clean || clean === oldName) { setRenamingTag(null); return }
    const res = await fetch(`${API_URL}/api/tags/${encodeURIComponent(oldName)}/rename`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ newName: clean })
    })
    if (res.ok) { loadTags(); loadImages(); setRenamingTag(null) }
    else { alert('Bu isimde bir etiket zaten var.') }
  }

  // Etiket sırası sürükle-bırak (ana etiketler)
  const handleTagDrop = async (index) => {
    if (tagDragIndex === null || tagDragIndex === index) return
    const reordered = [...existingTags]
    const [moved] = reordered.splice(tagDragIndex, 1)
    reordered.splice(index, 0, moved)
    setExistingTags(reordered)
    setTagDragIndex(null)
    await fetch(`${API_URL}/api/tags/reorder`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ order: reordered.map(t => t.name) })
    })
  }

  // Alt etiket sırası sürükle-bırak
  const handleChildDrop = async (parentName, index) => {
    if (childDragParent !== parentName || childDragIndex === null || childDragIndex === index) return
    const parent = existingTags.find(t => t.name === parentName)
    if (!parent) return
    const reordered = [...parent.children]
    const [moved] = reordered.splice(childDragIndex, 1)
    reordered.splice(index, 0, moved)
    setExistingTags(prev => prev.map(t => t.name === parentName ? { ...t, children: reordered } : t))
    setChildDragIndex(null)
    setChildDragParent(null)
    await fetch(`${API_URL}/api/tags/reorder`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ order: reordered.map(c => c.name), parent: parentName })
    })
  }

  // Genel görsel sırası (Yüklenenler listesi)
  const handleGlobalDrop = async (index) => {
    if (globalDragIndex === null || globalDragIndex === index) return
    const reordered = [...images]
    const [moved] = reordered.splice(globalDragIndex, 1)
    reordered.splice(index, 0, moved)
    setImages(reordered)
    setGlobalDragIndex(null)
    await fetch(`${API_URL}/api/images/reorder`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ids: reordered.map(img => img.id) })
    })
  }

  // Etiket içi görsel sırası
  const handleFilterDrop = async (index) => {
    if (filterDragIndex === null || filterDragIndex === index) return
    const reordered = [...filterImages]
    const [moved] = reordered.splice(filterDragIndex, 1)
    reordered.splice(index, 0, moved)
    setFilterImages(reordered)
    setFilterDragIndex(null)
    await fetch(`${API_URL}/api/images/reorder-in-tag`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ tag: filterTag, ids: reordered.map(img => img.id) })
    })
  }

  return (
    <div className="max-w-3xl mx-auto px-6 py-12 space-y-16">
      <div>
        <h1 className="text-2xl font-bold mb-8">Yeni Görsel Yükle</h1>
        <form onSubmit={handleSubmit} className="space-y-8 max-w-xl">
          <div>
            <label className="block text-sm text-phosphor/60 mb-2">Başlık</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-graphite border border-graphite-2 rounded-lg px-4 py-2.5 outline-none focus:border-phosphor/50" />
          </div>

          <div>
            <label className="block text-sm text-phosphor/60 mb-2">Açıklama</label>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3}
              className="w-full bg-graphite border border-graphite-2 rounded-lg px-4 py-2.5 outline-none focus:border-phosphor/50 resize-none" />
          </div>

          <div>
            <label className="block text-sm text-phosphor/60 mb-2">Görsel</label>
            <input type="file" accept="image/*" onChange={handleFileChange}
              className="w-full text-sm file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-phosphor file:text-ink file:font-medium" />
            {preview && <img src={preview} alt="önizleme" className="mt-3 max-h-64 rounded-lg border border-graphite-2" />}
          </div>

          <div className="border border-graphite-2 rounded-xl p-5 space-y-5">
            <div>
              <p className="text-sm font-semibold mb-3">Etiket Seç</p>
              <div className="flex flex-col gap-2">
                {existingTags.map(tag => (
                  <div key={tag.id} className="space-y-1.5">
                    <button type="button" onClick={() => toggleTag(tag.name)}
                      className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                        selectedTags.includes(tag.name) ? 'bg-phosphor text-ink border-phosphor font-medium' : 'bg-ink border-graphite-2 text-phosphor/70 hover:border-phosphor/40'
                      }`}>
                      {selectedTags.includes(tag.name) ? '✓ ' : ''}{tag.name}
                    </button>
                    {tag.children.length > 0 && (
                      <div className="flex flex-wrap gap-2 pl-4">
                        {tag.children.map(child => (
                          <button type="button" key={child.id} onClick={() => toggleTag(child.name)}
                            className={`px-3 py-1.5 rounded-full text-sm border transition-colors ${
                              selectedTags.includes(child.name) ? 'bg-phosphor text-ink border-phosphor font-medium' : 'bg-ink border-graphite-2 text-phosphor/60 hover:border-phosphor/40'
                            }`}>
                            {selectedTags.includes(child.name) ? '✓ ' : ''}{child.name}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
            <div className="pt-4 border-t border-graphite-2">
              <p className="text-sm font-semibold mb-3">Yeni Etiket Oluştur</p>
              <div className="flex flex-col gap-2">
                <select value={newTagParent} onChange={(e) => setNewTagParent(e.target.value)}
                  className="bg-ink border border-graphite-2 rounded-lg px-3 py-2 text-sm outline-none focus:border-phosphor/50">
                  <option value="">(Ana etiket)</option>
                  {existingTags.map(t => <option key={t.id} value={t.name}>{t.name}</option>)}
                </select>
                <div className="flex gap-2">
                  <input value={newTag} onChange={(e) => setNewTag(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), createNewTag())}
                    placeholder="örn: business, portrait"
                    className="flex-1 bg-ink border border-graphite-2 rounded-lg px-4 py-2 text-sm outline-none focus:border-phosphor/50" />
                  <button type="button" onClick={createNewTag} className="px-4 py-2 bg-graphite-2 rounded-lg text-sm">Ekle</button>
                </div>
              </div>
            </div>
          </div>

          {message && <p className="text-sm text-phosphor/70">{message}</p>}
          <button type="submit" className="w-full bg-phosphor text-ink font-medium py-3 rounded-lg hover:shadow-phosphor transition-all duration-300">Yükle</button>
        </form>
      </div>

      {/* Etiket yönetimi + sıralama */}
      <div className="pt-10 border-t border-graphite-2">
        <h2 className="text-xl font-bold mb-2">Etiketleri Yönet</h2>
        <p className="text-xs text-phosphor/40 mb-4">Sürükleyerek sırayı değiştir. Ana etiketlerin yanındaki <span className="text-phosphor">+</span> ile alt etiket ekle.</p>
        <div className="flex flex-col gap-3">
          {existingTags.map((tag, index) => (
            <div key={tag.id} className="space-y-2">
              <div draggable onDragStart={() => setTagDragIndex(index)} onDragOver={(e) => e.preventDefault()} onDrop={() => handleTagDrop(index)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-graphite border border-graphite-2 text-sm cursor-grab active:cursor-grabbing w-fit">
                {renamingTag === tag.name ? (
                  <>
                    <input value={renameValue} onChange={(e) => setRenameValue(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && saveRenameTag(tag.name)}
                      className="bg-ink border border-graphite-2 rounded px-2 py-0.5 text-xs w-24" autoFocus />
                    <button onClick={() => saveRenameTag(tag.name)} className="text-phosphor text-xs">✓</button>
                  </>
                ) : (
                  <>
                    <span>{tag.name}</span>
                    <button onClick={() => startRenameTag(tag.name)} className="text-phosphor/50 hover:text-phosphor text-xs">✎</button>
                    <button onClick={() => { setAddChildFor(tag.name); setAddChildValue('') }} className="text-phosphor/50 hover:text-phosphor text-xs font-bold" title="Alt etiket ekle">+</button>
                    <button onClick={() => deleteGlobalTag(tag.name)} className="text-red-400 hover:text-red-300 text-xs font-bold">✕</button>
                  </>
                )}
              </div>
              {addChildFor === tag.name && (
                <div className="pl-6 flex items-center gap-2">
                  <input value={addChildValue} onChange={(e) => setAddChildValue(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && saveChildTag(tag.name)}
                    placeholder={`"${tag.name}" alt etiketi`} autoFocus
                    className="bg-ink border border-graphite-2 rounded px-3 py-1 text-xs w-48 outline-none focus:border-phosphor/50" />
                  <button onClick={() => saveChildTag(tag.name)} className="text-phosphor text-xs">✓</button>
                  <button onClick={() => setAddChildFor(null)} className="text-phosphor/50 text-xs">✕</button>
                </div>
              )}
              {tag.children.length > 0 && (
                <div className="pl-6 flex flex-wrap gap-2">
                  {tag.children.map((child, childIndex) => (
                    <div key={child.id} draggable
                      onDragStart={() => { setChildDragParent(tag.name); setChildDragIndex(childIndex) }}
                      onDragOver={(e) => e.preventDefault()} onDrop={() => handleChildDrop(tag.name, childIndex)}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-ink border border-graphite-2 text-xs cursor-grab active:cursor-grabbing">
                      {renamingTag === child.name ? (
                        <>
                          <input value={renameValue} onChange={(e) => setRenameValue(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && saveRenameTag(child.name)}
                            className="bg-graphite border border-graphite-2 rounded px-2 py-0.5 text-xs w-24" autoFocus />
                          <button onClick={() => saveRenameTag(child.name)} className="text-phosphor text-xs">✓</button>
                        </>
                      ) : (
                        <>
                          <span>{child.name}</span>
                          <button onClick={() => startRenameTag(child.name)} className="text-phosphor/50 hover:text-phosphor text-xs">✎</button>
                          <button onClick={() => deleteGlobalTag(child.name)} className="text-red-400 hover:text-red-300 text-xs font-bold">✕</button>
                        </>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Etiket içi görsel sıralama */}
      <div className="pt-10 border-t border-graphite-2">
        <h2 className="text-xl font-bold mb-2">Etikete Göre Görsel Sırala</h2>
        <p className="text-xs text-phosphor/40 mb-4">Bir etiket seç, o etikete ait görselleri sürükleyerek sırala.</p>
        <select value={filterTag} onChange={(e) => setFilterTag(e.target.value)}
          className="bg-graphite border border-graphite-2 rounded-lg px-4 py-2 text-sm mb-4">
          <option value="">Etiket seç...</option>
          {allTagNames.map(tag => <option key={tag} value={tag}>{tag}</option>)}
        </select>
        {filterTag && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {filterImages.map((img, index) => (
              <div key={img.id} draggable onDragStart={() => setFilterDragIndex(index)} onDragOver={(e) => e.preventDefault()} onDrop={() => handleFilterDrop(index)}
                className="relative rounded-lg overflow-hidden border border-graphite-2 bg-graphite cursor-grab active:cursor-grabbing">
                <img src={img.image_url} className="w-full h-24 object-cover pointer-events-none" />
                <span className="absolute top-1 left-1 bg-ink/80 text-xs px-1.5 rounded">{index + 1}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tüm görseller: düzenle / sil / genel sırala */}
      <div className="pt-10 border-t border-graphite-2">
        <h2 className="text-xl font-bold mb-2">Yüklenenler ({images.length})</h2>
        <p className="text-xs text-phosphor/40 mb-6">Sürükleyerek genel sırayı ("Tümü" görünümü) değiştir.</p>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {images.map((img, index) => (
            <div key={img.id} draggable={editingId !== img.id}
              onDragStart={() => setGlobalDragIndex(index)} onDragOver={(e) => e.preventDefault()} onDrop={() => handleGlobalDrop(index)}
              className="relative group rounded-lg overflow-hidden border border-graphite-2 bg-graphite cursor-grab active:cursor-grabbing">
              <img src={img.image_url} className="w-full h-32 object-cover pointer-events-none" />
              <div className="p-2">
                {editingId === img.id ? (
                  <div className="space-y-2">
                    <input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} placeholder="Başlık"
                      className="w-full text-xs bg-ink border border-graphite-2 rounded px-2 py-1" />
                    <textarea value={editDescription} onChange={(e) => setEditDescription(e.target.value)} placeholder="Açıklama" rows={2}
                      className="w-full text-xs bg-ink border border-graphite-2 rounded px-2 py-1 resize-none" />
                    <div className="flex flex-col gap-1 max-h-40 overflow-y-auto pr-1">
                      {existingTags.map(tag => (
                        <div key={tag.id} className="space-y-1">
                          <button type="button" onClick={() => toggleEditTag(tag.name)}
                            className={`text-[10px] px-1.5 py-0.5 rounded-full border ${editTags.includes(tag.name) ? 'bg-phosphor text-ink border-phosphor' : 'bg-ink border-graphite-2 text-phosphor/60'}`}>
                            {editTags.includes(tag.name) ? '✓ ' : ''}{tag.name}
                          </button>
                          {tag.children.length > 0 && (
                            <div className="flex flex-wrap gap-1 pl-3">
                              {tag.children.map(child => (
                                <button key={child.id} type="button" onClick={() => toggleEditTag(child.name)}
                                  className={`text-[10px] px-1.5 py-0.5 rounded-full border ${editTags.includes(child.name) ? 'bg-phosphor text-ink border-phosphor' : 'bg-ink border-graphite-2 text-phosphor/50'}`}>
                                  {editTags.includes(child.name) ? '✓ ' : ''}{child.name}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => saveEdit(img.id)} className="flex-1 text-[10px] bg-phosphor text-ink rounded py-1 font-medium">Kaydet</button>
                      <button onClick={() => setEditingId(null)} className="flex-1 text-[10px] bg-graphite-2 rounded py-1">İptal</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <p className="text-xs truncate text-phosphor/70">{img.title || 'Başlıksız'}</p>
                    <div className="flex flex-wrap gap-1 mt-1">
                      {img.tags.map(t => <span key={t} className="text-[10px] px-1.5 py-0.5 rounded-full bg-phosphor/10 text-phosphor/60">{formatTag(t)}</span>)}
                    </div>
                  </>
                )}
              </div>
              {editingId !== img.id && (
                <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => startEdit(img)} className="bg-graphite-2 hover:bg-phosphor hover:text-ink text-white text-xs px-2 py-1 rounded-md">Düzenle</button>
                  <button onClick={() => handleDelete(img.id)} className="bg-red-500/90 hover:bg-red-500 text-white text-xs px-2 py-1 rounded-md">Sil</button>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export default AdminUpload