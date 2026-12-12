import { useId, useState } from 'react'
import type { ChapterVisual, Door, VisualPoint } from './content'

const actors = ['Direção', 'Desenvolvimento', 'Revisão', 'Erros']

function Queues() {
  return (
    <div className="case-queues">
      <p className="case-diagram-label">Simulação · Filas independentes</p>
      {['Projeto A', 'Projeto B'].map((label) => (
        <div className="case-queue" key={label}>
          <p>{label}</p>
          <ol className="case-queue-track" aria-label={label}>
            {actors.map((actor, index) => (
              <li key={actor}><span>{String(index + 1).padStart(2, '0')}</span>{actor}</li>
            ))}
          </ol>
        </div>
      ))}
    </div>
  )
}

function Pipeline({ points, handoff = false }: { points: readonly VisualPoint[]; handoff?: boolean }) {
  const [active, setActive] = useState(0)
  const detail = useId()

  return (
    <div className="case-pipeline" data-handoff={handoff}>
      <p className="case-diagram-label">{handoff ? 'Transferência entre agentes · Google Gemini' : 'Fluxo de execução'}</p>
      <ol>
        {points.map(({ label }, index) => (
          <li key={label}>
            <button type="button" aria-pressed={active === index} aria-controls={detail} onClick={() => setActive(index)}
              onPointerEnter={(event) => { if (event.pointerType === 'mouse') setActive(index) }}>
              <span>{String(index + 1).padStart(2, '0')}</span>{label}
            </button>
          </li>
        ))}
      </ol>
      <p className="case-flow-detail" id={detail} aria-live="polite">{points[active].detail}</p>
    </div>
  )
}

export function RoomVisual({ visual, door }: { visual: ChapterVisual; door: Door }) {
  switch (visual.kind) {
    case 'queues':
      return <Queues />
    case 'flow':
      return <Pipeline points={visual.points} />
    case 'captures':
      return (
        <div className="case-captures" data-captures={door.id}>
          {door.captures?.map(({ src, width, height, alt, caption }) => (
            <figure key={src}>
              <img src={`${import.meta.env.BASE_URL}previews/${src}`} width={width} height={height} alt={alt} loading="lazy" decoding="async" />
              <figcaption>{caption}</figcaption>
            </figure>
          ))}
        </div>
      )
    case 'agents':
      return <Pipeline points={visual.points} handoff />
    case 'facts':
      return (
        <dl className="case-facts">
          {visual.points.map(({ label, detail }) => <div key={label}><dt>{label}</dt><dd>{detail}</dd></div>)}
        </dl>
      )
  }
}
