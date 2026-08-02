import { experience } from '../data/profile'

function Experience() {
  return (
    <div className="max-w-3xl mx-auto px-6 py-12">
      <header className="mb-12">
        <h1 className="text-3xl font-bold tracking-tight">Deneyim</h1>
        <p className="text-phosphor/50 mt-1">Profesyonel geçmişim</p>
      </header>

      <div className="relative border-l border-white/10 pl-8 space-y-10">
        {experience.map((exp, i) => (
          <div key={i} className="relative">
            <span className="absolute -left-[41px] top-1 w-3 h-3 rounded-full bg-phosphor shadow-phosphor" />
            <div className="flex flex-wrap items-baseline justify-between gap-x-4">
              <h2 className="text-lg font-semibold">{exp.role}</h2>
              <span className="text-sm text-phosphor/40">{exp.startDate} — {exp.endDate}</span>
            </div>
            <p className="text-phosphor/70 mt-0.5">{exp.company}</p>
            {exp.description && (
              <p className="text-sm text-phosphor/50 mt-2 leading-relaxed">{exp.description}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}

export default Experience