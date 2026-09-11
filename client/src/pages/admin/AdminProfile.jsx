import { useEffect, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

function AdminProfile({ token }) {
  const [profile, setProfile] = useState({ name: '', title: '', bio: '', about: '', socials: {} })
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`${API_URL}/api/profile`).then(r => r.json()).then(data => {
      setProfile(data)
      setLoading(false)
    })
  }, [])

  const handleSave = async () => {
    setMessage('Kaydediliyor...')
    const res = await fetch(`${API_URL}/api/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(profile)
    })
    if (res.ok) setMessage('Kaydedildi ✔')
    else setMessage('Kaydedilemedi')
  }

  const updateSocial = (key, value) => {
    setProfile(prev => ({ ...prev, socials: { ...prev.socials, [key]: value } }))
  }

  if (loading) return <div className="text-phosphor/40 py-8">Yükleniyor...</div>

  return (
    <div className="space-y-8 max-w-2xl">
      <div>
        <h2 className="text-xl font-bold mb-1">Profil Bilgileri</h2>
        <p className="text-xs text-phosphor/40">Hakkımda sayfasında ve hero bölümünde görünecek bilgiler.</p>
      </div>

      <div className="space-y-5">
        <div>
          <label className="block text-sm text-phosphor/60 mb-1.5">Ad Soyad</label>
          <input value={profile.name} onChange={e => setProfile(p => ({ ...p, name: e.target.value }))}
            className="w-full bg-graphite border border-graphite-2 rounded-lg px-4 py-2.5 outline-none focus:border-phosphor/50 text-sm" />
        </div>
        <div>
          <label className="block text-sm text-phosphor/60 mb-1.5">Unvan / Ünvan</label>
          <input value={profile.title} onChange={e => setProfile(p => ({ ...p, title: e.target.value }))}
            placeholder="örn: Grafik Tasarımcı"
            className="w-full bg-graphite border border-graphite-2 rounded-lg px-4 py-2.5 outline-none focus:border-phosphor/50 text-sm" />
        </div>
        <div>
          <label className="block text-sm text-phosphor/60 mb-1.5">Kısa Bio (Hero için)</label>
          <textarea value={profile.bio} onChange={e => setProfile(p => ({ ...p, bio: e.target.value }))} rows={2}
            placeholder="Site girişinde görünecek kısa tanıtım"
            className="w-full bg-graphite border border-graphite-2 rounded-lg px-4 py-2.5 outline-none focus:border-phosphor/50 text-sm resize-none" />
        </div>
        <div>
          <label className="block text-sm text-phosphor/60 mb-1.5">Hakkımda (Detaylı)</label>
          <textarea value={profile.about} onChange={e => setProfile(p => ({ ...p, about: e.target.value }))} rows={6}
            placeholder="Hakkımda sayfasında görünecek detaylı açıklama"
            className="w-full bg-graphite border border-graphite-2 rounded-lg px-4 py-2.5 outline-none focus:border-phosphor/50 text-sm resize-none" />
        </div>
      </div>

      <div className="border border-graphite-2 rounded-xl p-5 space-y-4">
        <p className="text-sm font-semibold">Sosyal Medya Linkleri</p>
        {['linkedin', 'behance', 'instagram', 'x', 'email'].map(key => (
          <div key={key}>
            <label className="block text-xs text-phosphor/50 mb-1 capitalize">{key}</label>
            <input value={profile.socials[key] || ''} onChange={e => updateSocial(key, e.target.value)}
              placeholder={key === 'email' ? 'mail@ornek.com' : `https://${key}.com/kullanici`}
              className="w-full bg-ink border border-graphite-2 rounded-lg px-3 py-2 text-sm outline-none focus:border-phosphor/50" />
          </div>
        ))}
      </div>

      {message && <p className="text-sm text-phosphor/70">{message}</p>}
      <button onClick={handleSave}
        className="bg-phosphor text-ink font-medium px-6 py-2.5 rounded-lg hover:shadow-phosphor transition-all duration-300 text-sm">
        Kaydet
      </button>
    </div>
  )
}

export default AdminProfile
