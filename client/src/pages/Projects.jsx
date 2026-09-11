import { useEffect, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

function Projects() {
  const [projects, setProjects] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`${API_URL}/api/projects`)
      .then(r => r.json())
      .then(data => { setProjects(data); setLoading(false) })
  }, [])

  return (
    <div className="max-w-5xl mx-auto px-6 py-12">
      <header className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight">Projeler</h1>
        <p className="text-phosphor/50 mt-1">Üzerinde çalıştığım projeler</p>
      </header>

      {loading ? (
        <div className="text-center py-24 text-phosphor/40">Yükleniyor...</div>
      ) : projects.length === 0 ? (
        <div className="text-center py-24 text-phosphor/40">Henüz proje eklenmemiş.</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {projects.map(project => (
            <div key={project.id}
              className="group rounded-xl overflow-hidden bg-graphite border border-graphite-2 hover:border-phosphor/40 transition-all duration-300 flex flex-col">
              {project.image_url ? (
                <div className="relative aspect-video overflow-hidden">
                  <img
                    src={project.image_url}
                    alt={project.title}
                    className="absolute inset-0 w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                    loading="lazy"
                  />
                </div>
              ) : (
                <div className="aspect-video bg-graphite-2 flex items-center justify-center text-phosphor/20 text-4xl font-bold">
                  {project.title.charAt(0).toUpperCase()}
                </div>
              )}

              <div className="p-5 flex flex-col flex-1">
                <h3 className="font-semibold text-lg">{project.title}</h3>
                {project.description && (
                  <p className="text-sm text-phosphor/50 mt-1.5 leading-relaxed flex-1">{project.description}</p>
                )}
                {project.tags && project.tags.length > 0 && (
                  <div className="flex gap-1.5 mt-3 flex-wrap">
                    {project.tags.map(t => (
                      <span key={t} className="text-[10px] px-2 py-0.5 rounded-full bg-phosphor/10 text-phosphor/60">{t}</span>
                    ))}
                  </div>
                )}
                {project.link && (
                  <a
                    href={project.link}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-4 inline-flex items-center gap-1 text-sm text-phosphor/80 hover:text-phosphor transition-colors"
                  >
                    Projeyi Gör →
                  </a>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default Projects