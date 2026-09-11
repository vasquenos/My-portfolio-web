import { useEffect, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

function AdminExperience({ token }) {
  const [items, setItems] = useState([])
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState({ company: '', role: '', start_date: '', end_date: '', description: '' })
  const [message, setMessage] = useState('')

  const load = () => fetch(`${API_URL}/api/experience`).then(r => r.json()).then(setItems)

  useEffect(() => { load() }, [])

  const resetForm = () => setForm({ company: '', role: '', start_date: '', end_date: '', description: '' })

  const handleAdd = async () => {
    if (!form.company && !form.role) return
    setMessage('Ekleniyor...')
    const res = await fetch(`${API_URL}/api/experience`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(form)
    })
    if (res.ok) { resetForm(); load(); setMessage('Eklendi ✔') }
    else setMessage('Eklenemedi')
  }

  const handleUpdate = async (id) => {
    setMessage('Güncelleniyor...')
    const res = await fetch(`${API_URL}/api/experience/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(form)
    })
    if (res.ok) { setEditingId(null); resetForm(); load(); setMessage('Güncellendi ✔') }
    else setMessage('Güncellenemedi')
  }

  const handleDelete = async (id) => {
    if (!confirm('Bu deneyimi silmek istediğine emin misin?')) return
    await fetch(`${API_URL}/api/experience/${id}`, { method: 'DELETE', headers: { Authorization: `Bearer ${token}` } })
    load()
  }

  const startEdit = (item) => {
    setEditingId(item.id)
    setForm({ company: item.company, role: item.role, start_date: item.start_date, end_date: item.end_date, description: item.description })
  }

  const moveItem = async (index, dir) => {
    const newItems = [...items]
    const swapIndex = index + dir
    if (swapIndex < 0 || swapIndex >= newItems.length) return
    ;[newItems[index], newItems[swapIndex]] = [newItems[swapIndex], newItems[index]]
    setItems(newItems)
    await fetch(`${API_URL}/api/experience/reorder`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ ids: newItems.map(i => i.id) })
    })
  }

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h2 className="text-xl font-bold mb-1">İş Deneyimleri</h2>
        <p className="text-xs text-phosphor/40">LinkedIn tarzında deneyim listesi. Sıralamak için okları kullan.</p>
      </div>

      {/* Yeni deneyim formu */}
      <div className="border border-graphite-2 rounded-xl p-5 space-y-4">
        <p className="text-sm font-semibold">{editingId ? 'Deneyimi Düzenle' : 'Yeni Deneyim Ekle'}</p>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-phosphor/50 mb-1">Şirket</label>
            <input value={form.company} onChange={e => setForm(f => ({ ...f, company: e.target.value }))}
              className="w-full bg-ink border border-graphite-2 rounded-lg px-3 py-2 text-sm outline-none focus:border-phosphor/50" />
          </div>
          <div>
            <label className="block text-xs text-phosphor/50 mb-1">Pozisyon</label>
            <input value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
              className="w-full bg-ink border border-graphite-2 rounded-lg px-3 py-2 text-sm outline-none focus:border-phosphor/50" />
          </div>
          <div>
            <label className="block text-xs text-phosphor/50 mb-1">Başlangıç</label>
            <input value={form.start_date} onChange={e => setForm(f => ({ ...f, start_date: e.target.value }))}
              placeholder="örn: 2023" className="w-full bg-ink border border-graphite-2 rounded-lg px-3 py-2 text-sm outline-none focus:border-phosphor/50" />
          </div>
          <div>
            <label className="block text-xs text-phosphor/50 mb-1">Bitiş</label>
            <input value={form.end_date} onChange={e => setForm(f => ({ ...f, end_date: e.target.value }))}
              placeholder="Devam ediyor" className="w-full bg-ink border border-graphite-2 rounded-lg px-3 py-2 text-sm outline-none focus:border-phosphor/50" />
          </div>
        </div>
        <div>
          <label className="block text-xs text-phosphor/50 mb-1">Açıklama</label>
          <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={3}
            className="w-full bg-ink border border-graphite-2 rounded-lg px-3 py-2 text-sm outline-none focus:border-phosphor/50 resize-none" />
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

      {/* Mevcut deneyimler */}
      <div className="space-y-3">
        {items.map((item, i) => (
          <div key={item.id} className="border border-graphite-2 rounded-xl p-4 flex items-start justify-between gap-4">
            <div className="flex-1 min-w-0">
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="font-semibold text-sm">{item.role}</span>
                <span className="text-xs text-phosphor/40">@ {item.company}</span>
              </div>
              <p className="text-xs text-phosphor/40 mt-0.5">{item.start_date} — {item.end_date || 'Devam ediyor'}</p>
              {item.description && <p className="text-xs text-phosphor/60 mt-1.5 line-clamp-2">{item.description}</p>}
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
        {items.length === 0 && <p className="text-phosphor/30 text-sm">Henüz deneyim eklenmedi.</p>}
      </div>

      {message && <p className="text-sm text-phosphor/70">{message}</p>}
    </div>
  )
}

export default AdminExperience
