import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import AdminProfile from './AdminProfile'
import AdminExperience from './AdminExperience'
import AdminProjects from './AdminProjects'
import AdminEvents from './AdminEvents'
import AdminFeatured from './AdminFeatured'
import AdminGallery from './AdminGallery'

const TABS = [
  { key: 'profile', label: 'Profil' },
  { key: 'experience', label: 'Deneyim' },
  { key: 'gallery', label: 'Galeri' },
  { key: 'featured', label: 'Öne Çıkan' },
  { key: 'projects', label: 'Projeler' },
  { key: 'events', label: 'Etkinlikler' },
]

function AdminPanel() {
  const [activeTab, setActiveTab] = useState('profile')
  const navigate = useNavigate()
  const token = localStorage.getItem('admin_token')

  useEffect(() => {
    if (!token) navigate('/admin')
  }, [token, navigate])

  if (!token) return null

  const renderTab = () => {
    switch (activeTab) {
      case 'profile': return <AdminProfile token={token} />
      case 'experience': return <AdminExperience token={token} />
      case 'gallery': return <AdminGallery token={token} />
      case 'featured': return <AdminFeatured token={token} />
      case 'projects': return <AdminProjects token={token} />
      case 'events': return <AdminEvents token={token} />
      default: return null
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold">Yönetim Paneli</h1>
        <button onClick={() => { localStorage.removeItem('admin_token'); navigate('/admin') }}
          className="text-sm text-phosphor/50 hover:text-phosphor">Çıkış Yap</button>
      </div>

      {/* Tab Bar */}
      <div className="flex gap-1 border-b border-graphite-2 mb-8 overflow-x-auto scrollbar-hide">
        {TABS.map(tab => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={`px-4 py-2.5 text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
              activeTab === tab.key
                ? 'border-phosphor text-phosphor'
                : 'border-transparent text-phosphor/40 hover:text-phosphor/70'
            }`}>
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="animate-fadein">
        {renderTab()}
      </div>
    </div>
  )
}

export default AdminPanel
