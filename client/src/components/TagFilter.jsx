function TagFilter({ tags, activeTag, onSelect }) {
  const allTags = ['Tümü', ...tags]

  return (
    <div className="flex gap-3 overflow-x-auto pb-2 px-1 scrollbar-hide">
      {allTags.map((tag) => {
        const isActive = (tag === 'Tümü' && !activeTag) || tag === activeTag
        return (
          <button
            key={tag}
            onClick={() => onSelect(tag === 'Tümü' ? null : tag)}
            className={`
              whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-medium
              transition-all duration-300 border
              ${isActive
                ? 'bg-phosphor text-ink border-phosphor shadow-phosphor'
                : 'bg-graphite text-phosphor/70 border-graphite-2 hover:border-phosphor/40'}
            `}
          >
            {tag}
          </button>
        )
      })}
    </div>
  )
}

export default TagFilter