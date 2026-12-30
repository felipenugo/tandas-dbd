import { loadStage } from '../state/progress.ts'
import type { IconKey, LoadStage, StampKind } from '../types.ts'

export const paths: Record<IconKey, string> = {
  download: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  upload: 'M12 16V4m-5 5 5-5 5 5M4 15v5h16v-5',
  home: 'M3 11 12 3 21 11V21H15V14H9V21H3Z',
  back: 'M15 6L9 12L15 18',
  pin: 'M6 3H18V21L12 17 6 21Z',
  score: 'M4 20V12M12 20V4M20 20V8',
  book: 'M12 6C10 4 5 4 2 5V19C5 18 10 18 12 20C14 18 19 18 22 19V5C19 4 14 4 12 6V20',
  close: 'M5 5L19 19M19 5L5 19',
  yes: 'M4 12L9 17 20 6',
  test: 'M7 5H4V22H20V5H17M9 2H15V7H9ZM8 12H16M8 16H13',
  play: 'M7 4L20 12 7 20Z',
  loop: 'M4 7A9 9 0 1 1 3 16M4 2V8H10'
}

export function ico(k: IconKey, fill = false): string {
  return `<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="${fill ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
}

export const sliders =
  '<svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 7h3m6 0h9M3 17h9m6 0h3"/><circle cx="9" cy="7" r="3"/><circle cx="15" cy="17" r="3"/></svg>'

export const brandMark = `<svg class="brand-mark" aria-hidden="true" width="32" height="32" viewBox="0 0 128 128"><defs><linearGradient id="br-bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#1a3154"/><stop offset="100%" stop-color="#0d192b"/></linearGradient><linearGradient id="br-top" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#e4f1ff"/><stop offset="100%" stop-color="#b4d4ff"/></linearGradient></defs><rect width="128" height="128" rx="28" fill="url(#br-bg)"/><g stroke="#0f203a" stroke-width="2.2" stroke-linejoin="round"><g transform="translate(0 90)"><path d="M29 0v9.5a35 10.5 0 0 0 70 0V0" fill="#4a70b5"/><ellipse cx="64" cy="0" rx="35" ry="10.5" fill="#4a70b5"/></g><g transform="translate(0 78.5)"><path d="M29 0v9.5a35 10.5 0 0 0 70 0V0" fill="#5f86ce"/><ellipse cx="64" cy="0" rx="35" ry="10.5" fill="#5f86ce"/></g><g transform="translate(0 67)"><path d="M29 0v9.5a35 10.5 0 0 0 70 0V0" fill="#739ae2"/><ellipse cx="64" cy="0" rx="35" ry="10.5" fill="#739ae2"/></g><g transform="translate(0 55.5)"><path d="M29 0v9.5a35 10.5 0 0 0 70 0V0" fill="#86adef"/><ellipse cx="64" cy="0" rx="35" ry="10.5" fill="#86adef"/></g><g transform="translate(0 44)"><path d="M29 0v9.5a35 10.5 0 0 0 70 0V0" fill="#a0c8ff"/><ellipse cx="64" cy="0" rx="35" ry="10.5" fill="#a0c8ff"/></g><g transform="translate(0 32.5)"><path d="M29 0v9.5a35 10.5 0 0 0 70 0V0" fill="#c6dfff"/><ellipse cx="64" cy="0" rx="35" ry="10.5" fill="url(#br-top)"/></g></g><path d="M103 10l3.2 9.3 9.3 3.2-9.3 3.2-3.2 9.3-3.2-9.3-9.3-3.2 9.3-3.2zM16.5 52l2.2 6.3 6.3 2.2-6.3 2.2-2.2 6.3-2.2-6.3-6.3-2.2 6.3-2.2z" fill="#ff9562"/><path d="M14 92C28 119 78 103 111 58C118 48 117 41 110 39" fill="none" stroke="#f5fbff" stroke-width="3.4" stroke-linecap="round"/><circle cx="99.6" cy="71.8" r="5" fill="#ff9562"/></svg>`

export const button = (s: string | number, action: string, cl = '', attrs = ''): string =>
  `<button type="button" class="${cl}" data-a="${action}" ${attrs}>${s}</button>`

// La insignia identifica la lista vacía. El texto y la fecha se leen también sin el SVG.
export function studyStamp(kind: StampKind): string {
  const symbols: Record<StampKind, string> = {
    wrong: '<path d="M52 54l5 5 9-10" stroke-width="2.6" stroke-linecap="round"/>',
    due: '<path d="M59 46v8l5 3" stroke-width="2.6" stroke-linecap="round"/>',
    pins: '<path d="M54 47h10v15l-5-3-5 3z" stroke-width="2.4" stroke-linecap="round"/>',
    all: '<path d="M56 47.5l9 6.5-9 6.5z" stroke-width="2.4" stroke-linecap="round"/>',
    search:
      '<circle cx="57.5" cy="52.5" r="5" stroke-width="2.4"/><path d="M61.4 56.4l4.1 4.1" stroke-width="2.6" stroke-linecap="round"/>'
  }
  return `<svg class="study-stamp" viewBox="0 0 84 78" aria-hidden="true" fill="none">
    <g stroke="#142746" stroke-width="1.8" stroke-linejoin="round">
      <path d="M12 19v31a24 8 0 0 0 48 0V19" fill="#739ae2"/>
      <path d="M12 19v20a24 8 0 0 0 48 0V19" fill="#86adef"/>
      <path d="M12 19v10a24 8 0 0 0 48 0V19" fill="#a0c8ff"/>
      <ellipse cx="36" cy="19" rx="24" ry="8" fill="#c6dfff"/>
      <circle cx="59" cy="54" r="15" fill="#ff9562"/>
      ${symbols[kind]}
    </g>
    <path d="M68 1l2.4 6.6L77 10l-6.6 2.4L68 19l-2.4-6.6L59 10l6.6-2.4zM7 46l1.5 4.5L13 52l-4.5 1.5L7 58l-1.5-4.5L1 52l4.5-1.5z" fill="#ff8753"/>
  </svg>`
}

export function stack(count: number, goal = 30): string {
  const stage = loadStage(count, goal)
  const step = Math.max(1, goal) / 6
  const starPath = (cx: number, cy: number, r: number): string => {
    const k = +(r * 0.31).toFixed(1)
    return `M${cx} ${cy - r}L${cx + k} ${cy - k}L${cx + r} ${cy}L${cx + k} ${cy + k}L${cx} ${cy + r}L${cx - k} ${cy + k}L${cx - r} ${cy}L${cx - k} ${cy - k}Z`
  }
  const palettes: Record<LoadStage, readonly string[]> = {
    normal: ['#4a70b5', '#5f86ce', '#739ae2', '#86adef', '#a0c8ff', '#c6dfff'],
    goal: ['#ff8b55', '#ff8b55', '#ff8b55', '#ff8b55', '#ff8b55', '#ff8b55'],
    overload: ['#c84b28', '#dd6030', '#ef7839', '#ff9244', '#ffae54', '#ffc766'],
    critical: ['#b4263b', '#cc3b3a', '#e35538', '#f57338', '#ff963f', '#ffbc4d'],
    legend: ['#8c1430', '#b82238', '#dc3d34', '#f56333', '#ff8c38', '#ffb642']
  }
  const topCaps: Record<LoadStage, string> = {
    normal: '#ffbf90',
    goal: '#ffbf90',
    overload: '#ffe294',
    critical: '#ffe07d',
    legend: '#ffd257'
  }
  const yBase = 92
  const levels = palettes[stage]
    .map((c, i) => {
      const y = yBase - i * 12
      const lit = stage !== 'normal' || count >= Math.ceil((i + 1) * step)
      const bodyFill = stage === 'normal' ? (lit ? '#ff8b55' : c) : c
      const topFill = stage === 'normal' ? (lit ? topCaps.normal : c) : i === 5 ? topCaps[stage] : c
      const coreRing =
        stage === 'legend' && i === 5
          ? '<ellipse class="stack-ripple" cx="72" cy="0" rx="22" ry="6" fill="none" stroke="#fff0a6" stroke-width="1.6" opacity="0.9"/>'
          : ''
      const led1 = stage === 'legend' ? '#ffe885' : '#142746'
      const led2 =
        stage === 'legend'
          ? '#fff4b8'
          : stage === 'critical'
            ? '#fff4cc'
            : stage === 'goal'
              ? '#76e3bd'
              : stage === 'overload'
                ? '#fff'
                : lit
                  ? '#fff'
                  : '#142746'
      const ledClass = stage === 'legend' ? ' class="stack-led"' : ''
      return `<g transform="translate(0 ${y})"><path d="M34 0v9a38 11.5 0 0 0 76 0V0" fill="${bodyFill}" stroke="#142746" stroke-width="1.5" stroke-linejoin="round"/><ellipse cx="72" cy="0" rx="38" ry="11.5" fill="${topFill}" stroke="#142746" stroke-width="1.5"/>${coreRing}<circle${ledClass} cx="95.5" cy="13.2" r="1.9" fill="${led1}"/><circle${ledClass} cx="102.2" cy="10.8" r="1.9" fill="${led2}"/></g>`
    })
    .join('')

  // Órbitas reales tipo Saturno: mitad trasera antes de los discos, mitad frontal después.
  let orbitBack = ''
  let orbitFront: string
  const primaryBack = 'M136 74A64 22 0 0 0 8 74'
  const primaryFront = 'M8 74A64 22 0 0 0 136 74'
  const counterBack = 'M134 68A62 19 0 0 0 10 68'
  const counterFront = 'M10 68A62 19 0 0 0 134 68'
  const eqBack = 'M137 69A65 14 0 0 0 7 69'
  const eqFront = 'M7 69A65 14 0 0 0 137 69'

  if (stage === 'normal') {
    orbitFront = `<g transform="rotate(-28 72 74)"><path d="${primaryFront}" fill="none" stroke="#0e1d35" stroke-width="4" stroke-linecap="round" opacity="0.38"/><path d="${primaryFront}" fill="none" stroke="#f1faf9" stroke-width="1.8" stroke-linecap="round"/><circle cx="116" cy="90" r="4.2" fill="#ff9562" stroke="#142746" stroke-width="1.1"/></g>`
  } else if (stage === 'goal') {
    orbitBack = `<g transform="rotate(-28 72 74)"><path d="${primaryBack}" fill="none" stroke="#ffe5c4" stroke-width="1.6" stroke-linecap="round" opacity="0.45"/></g>`
    orbitFront = `<g transform="rotate(-28 72 74)"><path d="${primaryFront}" fill="none" stroke="#0e1d35" stroke-width="4.4" stroke-linecap="round" opacity="0.4"/><path d="${primaryFront}" fill="none" stroke="#ffe5c4" stroke-width="2.1" stroke-linecap="round"/><circle class="stack-node" cx="116" cy="90" r="4.3" fill="#ff9562" stroke="#142746" stroke-width="1.1"/></g>`
  } else if (stage === 'overload') {
    orbitBack = `<g transform="rotate(24 72 68)"><path d="${counterBack}" fill="none" stroke="#ffd166" stroke-width="1.5" stroke-dasharray="7 5" opacity="0.42"/></g><g transform="rotate(-28 72 74)"><path d="${primaryBack}" fill="none" stroke="#ffe294" stroke-width="1.8" stroke-linecap="round" opacity="0.45"/></g>`
    orbitFront = `<g transform="rotate(24 72 68)"><path d="${counterFront}" fill="none" stroke="#0e1d35" stroke-width="3.6" stroke-dasharray="7 5" opacity="0.35"/><path d="${counterFront}" fill="none" stroke="#ffd166" stroke-width="1.8" stroke-dasharray="7 5"/><circle class="stack-node" cx="32" cy="82.5" r="3.2" fill="#ffd166" stroke="#142746" stroke-width="1"/></g><g transform="rotate(-28 72 74)"><path d="${primaryFront}" fill="none" stroke="#0e1d35" stroke-width="4.6" stroke-linecap="round" opacity="0.42"/><path d="${primaryFront}" fill="none" stroke="#ffe294" stroke-width="2.2" stroke-linecap="round"/><circle class="stack-node" cx="116" cy="90" r="4.4" fill="#ff9562" stroke="#142746" stroke-width="1.1"/><circle class="stack-node" cx="28" cy="90" r="3.2" fill="#ffe294" stroke="#142746" stroke-width="1"/></g>`
  } else if (stage === 'critical') {
    orbitBack = `<g transform="rotate(24 72 68)"><ellipse cx="72" cy="68" rx="66" ry="22" fill="none" stroke="#ffe38a" stroke-width="1.2" stroke-dasharray="4 7" opacity="0.38"/><path d="${counterBack}" fill="none" stroke="#e04f39" stroke-width="2.4" stroke-linecap="round" opacity="0.48"/></g><g transform="rotate(-28 72 74)"><path d="${primaryBack}" fill="none" stroke="#ff963f" stroke-width="2.6" stroke-linecap="round" opacity="0.48"/></g>`
    orbitFront = `<g transform="rotate(24 72 68)"><path d="${counterFront}" fill="none" stroke="#0e1d35" stroke-width="5" stroke-linecap="round" opacity="0.42"/><path d="${counterFront}" fill="none" stroke="#e04f39" stroke-width="3.4" stroke-linecap="round"/><path d="${counterFront}" fill="none" stroke="#ffe38a" stroke-width="1.6" stroke-linecap="round"/><circle class="stack-node" cx="32" cy="82.5" r="3.8" fill="#ffe38a" stroke="#142746" stroke-width="1.1"/></g><g transform="rotate(-28 72 74)"><path d="${primaryFront}" fill="none" stroke="#0e1d35" stroke-width="5.2" stroke-linecap="round" opacity="0.42"/><path d="${primaryFront}" fill="none" stroke="#e04f39" stroke-width="3.6" stroke-linecap="round"/><path d="${primaryFront}" fill="none" stroke="#ffe8a8" stroke-width="1.7" stroke-linecap="round"/><circle class="stack-node" cx="116" cy="90" r="4.5" fill="#fff0a6" stroke="#142746" stroke-width="1.1"/><circle class="stack-node" cx="28" cy="90" r="3.4" fill="#ff963f" stroke="#142746" stroke-width="1"/></g>`
  } else {
    // Turbo (100+): paleta cálida volcánica (sin tapa blanca), 3 anillos fluidos + brackets cinéticos exteriores.
    orbitBack = `<g class="stack-brackets" fill="none" stroke-linecap="round"><path d="M12 42Q4 62 12 82" stroke="#ffb642" stroke-width="2"/><path d="M7 48Q1 62 7 76" stroke="#ff8c38" stroke-width="1.35" opacity="0.7"/><path d="M132 42Q140 62 132 82" stroke="#ffb642" stroke-width="2"/><path d="M137 48Q143 62 137 76" stroke="#ff8c38" stroke-width="1.35" opacity="0.7"/></g><g transform="rotate(-4 72 69)"><path d="${eqBack}" fill="none" stroke="#ffd257" stroke-width="1.7" stroke-dasharray="6 5" opacity="0.56"/></g><g transform="rotate(24 72 68)"><path d="${counterBack}" fill="none" stroke="#dc3d34" stroke-width="2.6" stroke-linecap="round" opacity="0.54"/></g><g transform="rotate(-28 72 74)"><path d="${primaryBack}" fill="none" stroke="#ff8c38" stroke-width="2.8" stroke-linecap="round" opacity="0.56"/></g>`
    orbitFront = `<g transform="rotate(-4 72 69)"><path d="${eqFront}" fill="none" stroke="#0e1d35" stroke-width="3.6" stroke-dasharray="6 5" opacity="0.4"/><path class="stack-eq-flow" d="${eqFront}" fill="none" stroke="#ffe885" stroke-width="1.8" stroke-dasharray="6 5"/><circle class="stack-node" cx="126" cy="76.8" r="3.4" fill="#ffe885" stroke="#142746" stroke-width="1"/></g><g transform="rotate(24 72 68)"><path d="${counterFront}" fill="none" stroke="#0e1d35" stroke-width="5.2" stroke-linecap="round" opacity="0.44"/><path d="${counterFront}" fill="none" stroke="#dc3d34" stroke-width="3.5" stroke-linecap="round"/><path d="${counterFront}" fill="none" stroke="#ffd257" stroke-width="1.6" stroke-linecap="round"/><path class="stack-flow-rev" d="${counterFront}" fill="none" stroke="#fff4cc" stroke-width="2.2" stroke-linecap="round" stroke-dasharray="14 130"/><circle class="stack-node" cx="32" cy="82.5" r="4" fill="#ffd257" stroke="#142746" stroke-width="1.1"/></g><g transform="rotate(-28 72 74)"><path d="${primaryFront}" fill="none" stroke="#0e1d35" stroke-width="5.6" stroke-linecap="round" opacity="0.46"/><path d="${primaryFront}" fill="none" stroke="#f56333" stroke-width="3.8" stroke-linecap="round"/><path d="${primaryFront}" fill="none" stroke="#ffe885" stroke-width="1.8" stroke-linecap="round"/><path class="stack-flow" d="${primaryFront}" fill="none" stroke="#fff8de" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="18 140"/><circle class="stack-node" cx="116" cy="90" r="4.6" fill="#ffe885" stroke="#142746" stroke-width="1.1"/><circle class="stack-node" cx="28" cy="90" r="3.6" fill="#ff8c38" stroke="#142746" stroke-width="1"/></g>`
  }

  let stars = `<path class="stack-spark" d="${starPath(120, 16, 9)}${starPath(17, 56, 6)}" fill="#ff9562"/>`
  if (stage === 'overload') {
    stars = `<path class="stack-spark" d="${starPath(120, 15, 9)}" fill="#ffd166"/><path class="stack-spark" d="${starPath(17, 56, 6)}${starPath(24, 24, 4.5)}" fill="#ff9562"/>`
  } else if (stage === 'critical') {
    stars = `<path class="stack-spark" d="${starPath(121, 15, 9.5)}" fill="#ffe066"/><path class="stack-spark" d="${starPath(22, 23, 5.5)}" fill="#ff9562"/><path class="stack-spark" d="${starPath(15, 68, 5.5)}" fill="#ffd166"/>`
  } else if (stage === 'legend') {
    stars = `<path class="stack-spark" d="${starPath(122, 15, 9.5)}" fill="#ffe066"/><path class="stack-spark" d="${starPath(21, 21, 5.8)}" fill="#ff963f"/><path class="stack-spark" d="${starPath(18, 86, 5)}" fill="#fff4cc"/><path class="stack-spark" d="${starPath(126, 92, 4.6)}" fill="#ffb642"/>`
  }

  return `<svg class="stack stack--${stage}" aria-hidden="true" viewBox="0 0 144 124">${orbitBack}${levels}${orbitFront}${stars}</svg>`
}
