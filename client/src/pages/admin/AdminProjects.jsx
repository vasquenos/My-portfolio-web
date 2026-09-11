import { useEffect, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

function AdminProjects({ token }) {
  const [items, setItems] = useState([])
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({ title: '', description: '', link: '', image_url: '', tags: '' })
  const [message, setMessage] = useState('')

  const load = () => fetch(`${API_URL}/api/projects`).then(r => r.json()).then(setItems)
  useEffect(() => { load() }, [])

  const resetForm = () => setForm({ title: '', description: '', link: '', image_url: '', tags: '' })

  const handleAdd = async () => {
    if (!form.title) return
    setMessage('Ekleniyor...')
    const tagsArr = form.tags.split(',').map(t => t.trim()).filter(Boolean)
    const res = await fetch(`${API_URL}/api/projects`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...form, tags: tagsArr })
    })
    if (res.ok) { resetForm(); load(); setMessage('Eklendi ✔') }
    else setMessage('Eklenemedi')
  }

  const handleUpdate = async (id) => {
    setMessage('Güncelleniyor...')
    const tagsArr = form.tags.split(',').map(t => t.trim()).filter(Boolean)
    const res = await fetch(`${API_URL}/api/projects/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ...form, tags: tagsArr })
    })
    if (res.ok) { setEditingId(null); resetForm(); load(); setMessage('Güncellendi ✔') }
    else setMessage('Güncellenemedi')
  }

  const handleDelete = async (id) => {
    if (!confirm('Bu projeyi silmek istediğine emin misin?')) return
    await fetch(`${API_URL}/api/projects/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
    load()
  }

  const startEdit = (item) => {
    setEditingId(item.id)
    setForm({
      title: item.title,
      description: item.description || '',
      link: item.link || '',
      image_url: item.image_url || '',
      tags: (item.tags || []).join(', ')
    })
  }

  const moveItem = async (index, dir) => {
    const newItems = [...items]
    const swapIndex = index + dir
    if (swapIndex < 0 || swapIndex >= newItems.length) return
    ;[newItems[index], newItems[swapIndex]] = [newItems[swapIndex], newItems[index]]
    setItems(newItems)
    await fetch(`${API_URL}/api/projects/reorder`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ids: newItems.map(i => i.id) })
    })
  }

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h2 className="text-xl font-bold mb-1">Projeler</h2>
        <p className="text-xs text-phosphor/40">Portfolyoda görünecek projeler.</p>
      </div>

      <div className="border border-graphite-2 rounded-xl p-5 space-y-4">
        <p className="text-sm font-semibold">{editingId ? 'Projeyi Düzenle' : 'Yeni Proje Ekle'}</p>
        <div className="grid grid-cols-2 gap-3">
          <div className="col-span-2">
            <label className="block text-xs text-phosphor/50 mb-1">Başlık</label>
            <input value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
              className="w-full bg-ink border border-graphite-2 rounded-lg px-3 py-2 text-sm outline-none focus:border-phosphor/50" />
          </div>
          <div className="col-span-2">
            <label className="block text-xs text-phosphor/50 mb-1">Açıklama</label>
            <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3}
              className="w-full bg-ink border border-graphite-2 rounded-lg px-3 py-2 text-sm outline-none focus:border-phosphor/50 resize-none" />
          </div>
          <div>
            <label className="block text-xs text-phosphor/50 mb-1">Proje Linki</label>
            <input value={form.link} onChange={e => setForm(f => ({ ...f, link: e.target.value }))}
              placeholder="https://..." className="w-full bg-ink border border-graphite-2 rounded-lg px-3 py-2 text-sm outline-none focus:border-phosphor/50" />
          </div>
          <div>
            <label className="block text-xs text-phosphor/50 mb-1">Görsel URL</label>
            <input value={form.image_url} onChange={e => setForm(f => ({ ...f, image_url: e.target.value }))}
              placeholder="https://..." className="w-full bg-ink border border-graphite-2 rounded-lg px-3 py-2 text-sm outline-none focus:border-phosphor/50" />
          </div>
          <div className="col-span-2">
            <label className="block text-xs text-phosphor/50 mb-1">Etiketler (virgülle ayır)</label>
            <input value={form.tags} onChange={e => setForm(f => ({ ...f, tags: e.target.value }))}
              placeholder="UI/UX, React, Tasarım" className="w-full bg-ink border border-graphite-2 rounded-lg px-3 py-2 text-sm outline-none focus:border-phosphor/50" />
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={editingId ? () => handleUpdate(editingId) : handleAdd}
            className="bg-phosphor text-ink font-medium px-5 py-2 rounded-lg hover:shadow-phosphor transition-all text-sm">
            {editingId ? 'Güncelle' : 'Ekle'}
          </button>
          {editingId && (
            <button onClick={() => { setEditingId(null); resetForm() }}
              className="bg-graphite-2 text-phosphor/70 px-4 py-2 rounded-lg text-sm">İptal</button>
          )}
        </div>
      </div>

      <div className="space-y-3">
        {items.map((item, i) => (
          <div key={item.id} className="border border-graphite-2 rounded-xl p-4 flex items-start gap-4">
            {item.image_url && (
              <img src={item.image_url} alt={item.title} className="w-20 h-14 object-cover rounded-lg shrink-0" />
            )}
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-sm">{item.title}</p>
              {item.description && <p className="text-xs text-phosphor/50 mt-1 line-clamp-2">{item.description}</p>}
              <div className="flex gap-1.5 mt-2 flex-wrap">
                {(item.tags || []).map(t => (
                  <span key={t} className="text-[10px] px-1.5 py-0.5 rounded-full bg-phosphor/10 text-phosphor/60">{t}</span>
                ))}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button onClick={() => moveItem(i, -1)} disabled={i === 0}
                className="text-phosphor/30 hover:text-phosphor disabled:opacity-20 text-xs px-1">↑</button>
              <button onClick={() => moveItem(i, 1)} disabled={i === items.length - 1}
                className="text-phosphor/30 hover:text-phosphor disabled:opacity-20 text-xs px-1">↓</button>
              <button onClick={() => startEdit(item)}
                className="text-phosphor/50 hover:text-phosphor text-xs px-2 py-1">Düzenle</button>
              <button onClick={() => handleDelete(item.id)}
                className="text-red-400 hover:text-red-300 text-xs px-2 py-1">Sil</button>
            </div>
          </div>
        ))}
        {items.length === 0 && <p className="text-phosphor/30 text-sm">Henüz proje eklenmedi.</p>}
      </div>

      {message && <p className="text-sm text-phosphor/70">{message}</p>}
    </div>
  )
}

export default AdminProjects
