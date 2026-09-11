import { useEffect, useState, useCallback } from 'react'

function FeaturedSlider({ images }) {
  const [index, setIndex] = useState(0)
  const [paused, setPaused] = useState(false)
  const [selected, setSelected] = useState(null)

  const next = useCallback(() => setIndex(i => (i + 1) % images.length), [images.length])

  useEffect(() => {
    if (images.length <= 1 || paused) return
    const timer = setInterval(next, 4000)
    return () => clearInterval(timer)
  }, [images.length, paused, next])

  if (images.length === 0) return null

  const img = images[index]

  return (
    <div
      className="relative w-full max-w-lg mx-auto aspect-[4/5] rounded-2xl overflow-hidden border border-graphite-2 bg-graphite group"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <img
        src={img.image_url}
        alt={img.title}
        className="absolute inset-0 w-full h-full object-cover transition-opacity duration-700"
      />

      <div className="absolute inset-0 bg-gradient-to-t from-ink/95 via-ink/20 to-transparent flex flex-col justify-end p-6 md:p-8">
        {img.title && (
          <h3 className="text-xl md:text-2xl font-bold tracking-tight">{img.title}</h3>
        )}
        {img.description && (
          <p className="text-sm text-phosphor/60 mt-1 max-w-lg line-clamp-2">{img.description}</p>
        )}
        {img.tags && img.tags.length > 0 && (
          <div className="flex gap-2 mt-2 flex-wrap">
            {img.tags.slice(0, 3).map(t => (
              <span key={t} className="text-xs px-2 py-0.5 rounded-full bg-phosphor/10 text-phosphor/80">{t}</span>
            ))}
          </div>
        )}
      </div>

      {img.title && (
        <button
          onClick={(e) => { e.stopPropagation(); setSelected(img) }}
          className="absolute bottom-6 right-6 text-sm bg-ink/60 hover:bg-phosphor hover:text-ink backdrop-blur-md px-4 py-1.5 rounded-full border border-white/10 transition-all"
        >
          Görüntüle
        </button>
      )}

      {images.length > 1 && (
        <div className="absolute top-4 right-4 flex gap-2">
          {images.map((_, i) => (
            <button
              key={i}
              onClick={() => setIndex(i)}
              aria-label={`Slayt ${i + 1}`}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === index ? 'w-6 bg-phosphor' : 'w-1.5 bg-white/30 hover:bg-white/50'
              }`}
            />
          ))}
        </div>
      )}

      {selected && (
        <div
          onClick={() => setSelected(null)}
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-sm flex items-center justify-center p-6 cursor-zoom-out"
        >
          <button
            onClick={() => setSelected(null)}
            className="absolute top-6 right-6 text-phosphor/70 hover:text-phosphor text-3xl leading-none"
            aria-label="Kapat"
          >
            ✕
          </button>
          <img
            src={selected.image_url}
            alt={selected.title}
            onClick={(e) => e.stopPropagation()}
            className="max-w-full max-h-full object-contain rounded-lg cursor-default"
          />
          {selected.title && (
            <div
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-6 left-1/2 -translate-x-1/2 bg-ink/80 backdrop-blur-md px-5 py-2.5 rounded-full text-sm"
            >
              {selected.title}
            </div>
          )}
        </div>
      )}
    </div>
  )
}

export default FeaturedSlider