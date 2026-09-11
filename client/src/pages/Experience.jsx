import { useEffect, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

function Experience() {
  const [experience, setExperience] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`${API_URL}/api/experience`)
      .then(r => r.json())
      .then(data => { setExperience(data); setLoading(false) })
  }, [])

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <header className="mb-12">
        <h1 className="text-3xl font-bold tracking-tight">Deneyim</h1>
        <p className="text-phosphor/50 mt-1">Profesyonel geçmişim</p>
      </header>

      {loading ? (
        <div className="text-center py-24 text-phosphor/40">Yükleniyor...</div>
      ) : experience.length === 0 ? (
        <div className="text-center py-24 text-phosphor/40">Henüz deneyim eklenmemiş.</div>
      ) : (
        <div className="relative border-l border-white/10 pl-8 space-y-10">
          {experience.map(exp => (
            <div key={exp.id} className="relative">
              <span className="absolute -left-[41px] top-1 w-3 h-3 rounded-full bg-phosphor shadow-phosphor" />
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <h2 className="text-lg font-semibold">{exp.role}</h2>
                <span className="text-sm text-phosphor/40">{exp.start_date} — {exp.end_date || 'Devam ediyor'}</span>
              </div>
              <p className="text-phosphor/70 mt-0.5">{exp.company}</p>
              {exp.description && (
                <p className="text-sm text-phosphor/50 mt-2 leading-relaxed">{exp.description}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default Experience