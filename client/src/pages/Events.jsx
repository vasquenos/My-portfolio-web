import { useEffect, useState } from 'react'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:4000'

function Events() {
  const [events, setEvents] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    fetch(`${API_URL}/api/events`)
      .then(r => r.json())
      .then(data => { setEvents(data); setLoading(false) })
  }, [])

  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <header className="mb-12">
        <h1 className="text-3xl font-bold tracking-tight">Etkinlikler</h1>
        <p className="text-phosphor/50 mt-1">Katıldığım ve düzenlediğim etkinlikler</p>
      </header>

      {loading ? (
        <div className="text-center py-24 text-phosphor/40">Yükleniyor...</div>
      ) : events.length === 0 ? (
        <div className="text-center py-24 text-phosphor/40">Henüz etkinlik eklenmemiş.</div>
      ) : (
        <div className="relative border-l border-white/10 pl-8 space-y-10">
          {events.map(event => (
            <div key={event.id} className="relative">
              <span className="absolute -left-[41px] top-1 w-3 h-3 rounded-full bg-phosphor shadow-phosphor" />
              {event.image_url ? (
                <img
                  src={event.image_url}
                  alt={event.title}
                  className="w-full max-h-72 object-cover rounded-xl border border-graphite-2 mb-4"
                  loading="lazy"
                />
              ) : (
                <div className="w-full aspect-[16/7] rounded-xl border border-graphite-2 bg-graphite-2 mb-4 flex items-center justify-center text-phosphor/20 text-4xl font-semibold">
                  {event.title.charAt(0).toUpperCase()}
                </div>
              )}
              <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                <h2 className="text-lg font-semibold">{event.title}</h2>
                {event.date && <span className="text-sm text-phosphor/40">{event.date}</span>}
              </div>
              {event.location && (
                <p className="text-phosphor/70 mt-0.5 text-sm">{event.location}</p>
              )}
              {event.description && (
                <p className="text-sm text-phosphor/50 mt-2 leading-relaxed">{event.description}</p>
              )}
              {event.link && (
                <a href={event.link} target="_blank" rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1 text-sm text-phosphor/80 hover:text-phosphor transition-colors">
                  Detaylar →
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export default Events