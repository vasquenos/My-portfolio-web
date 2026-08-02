function ImageGrid({ images, onImageClick }) {
  if (images.length === 0) {
    return (
      <div className="text-center py-24 text-phosphor/40">
        Bu etikette henüz görsel yok.
      </div>
    )
  }

  return (
    <div className="columns-1 sm:columns-2 lg:columns-3 gap-4 [column-fill:_balance]">
      {images.map((img) => (
        <div
          key={img.id}
          onClick={() => onImageClick(img)}
          className="group relative mb-4 break-inside-avoid overflow-hidden rounded-xl bg-graphite border border-graphite-2 hover:border-phosphor/40 transition-all duration-300 cursor-pointer"
        >
          <img
            src={img.image_url}
            alt={img.title}
            className="w-full h-auto block group-hover:scale-[1.02] transition-transform duration-500"
            loading="lazy"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-ink/90 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-4">
            <h3 className="font-semibold text-phosphor">{img.title}</h3>
            <div className="flex gap-1.5 mt-1 flex-wrap">
              {img.tags.map((t) => (
                <span key={t} className="text-xs px-2 py-0.5 rounded-full bg-phosphor/10 text-phosphor/80">
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

export default ImageGrid