import { loadStage } from '../state/progress.ts'
import type { LoadStage } from '../types.ts'
import type { IconKey, StampKind } from '../types.ts'

const ICON_PATHS: Record<IconKey, string> = {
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
  loop: 'M4 7A9 9 0 1 1 3 16M4 2V8H10',
  share: 'M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13',
  headphones:
    'M4 15v-3a8 8 0 0 1 16 0v3M4 15a2 2 0 0 1 2-2h1v6H6a2 2 0 0 1-2-2v-2Zm16 0a2 2 0 0 0-2-2h-1v6h1a2 2 0 0 0 2-2v-2Z',
  external: 'M14 5h5v5M19 5l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4'
}

export function Icon({ name, filled = false }: { name: IconKey; filled?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  )
}

export function SlidersIcon() {
  return (
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
    >
      <path d="M3 7h3m6 0h9M3 17h9m6 0h3" />
      <circle cx="9" cy="7" r="3" />
      <circle cx="15" cy="17" r="3" />
    </svg>
  )
}

export function ThemeIcon({ dark }: { dark: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="23"
      height="23"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {dark ? (
        <>
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5" />
        </>
      ) : (
        <path d="M20.7 14.3A9 9 0 0 1 9.7 3.3a9 9 0 1 0 11 11Z" />
      )}
    </svg>
  )
}

export function FocusIcon({ active }: { active: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 9V6a2 2 0 0 1 2-2h3M20 9V6a2 2 0 0 0-2-2h-3M4 15v3a2 2 0 0 0 2 2h3M20 15v3a2 2 0 0 1-2 2h-3" />
      <circle cx="12" cy="12" r={active ? 3.2 : 3.5} fill={active ? 'currentColor' : 'none'} />
    </svg>
  )
}

export function GearIcon() {
  return (
    <svg
      aria-hidden="true"
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.604.852.997 1.51 1H21a2 2 0 1 1 0 4h-.09c-.658.003-1.25.396-1.51 1Z" />
    </svg>
  )
}

export function SearchIcon() {
  return (
    <svg
      width="21"
      height="21"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <circle cx="10" cy="10" r="7" />
      <path d="M15 15l6 6" />
    </svg>
  )
}

export function WrenchIcon() {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z" />
    </svg>
  )
}

export function GitHubIcon() {
  return (
    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
      <path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.18-3.37-1.18-.45-1.15-1.11-1.46-1.11-1.46-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.53 2.35 1.09 2.92.83.09-.65.35-1.09.64-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.56 9.56 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.69-4.57 4.94.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2Z" />
    </svg>
  )
}

export function LinkedInIcon() {
  return (
    <svg aria-hidden="true" width="17" height="17" viewBox="0 0 24 24" fill="currentColor">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77Z" />
    </svg>
  )
}

export function BrandMark() {
  const levels: ReadonlyArray<readonly [number, string, boolean?]> = [
    [90, '#4a70b5'],
    [78.5, '#5f86ce'],
    [67, '#739ae2'],
    [55.5, '#86adef'],
    [44, '#a0c8ff'],
    [32.5, '#c6dfff', true]
  ]
  return (
    <svg
      className="brand-mark h-8 w-8 rounded-[7px] dark:shadow-[0_0_0_1.5px_#8eb8ff59]"
      aria-hidden="true"
      width="32"
      height="32"
      viewBox="0 0 128 128"
    >
      <defs>
        <linearGradient id="br-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1a3154" />
          <stop offset="100%" stopColor="#0d192b" />
        </linearGradient>
        <linearGradient id="br-top" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#e4f1ff" />
          <stop offset="100%" stopColor="#b4d4ff" />
        </linearGradient>
      </defs>
      <rect width="128" height="128" rx="28" fill="url(#br-bg)" />
      <g stroke="#0f203a" strokeWidth="2.2" strokeLinejoin="round">
        {levels.map(([y, fill, isTop]) => (
          <g key={y} transform={`translate(0 ${y})`}>
            <path d="M29 0v9.5a35 10.5 0 0 0 70 0V0" fill={fill} />
            <ellipse cx="64" cy="0" rx="35" ry="10.5" fill={isTop ? 'url(#br-top)' : fill} />
          </g>
        ))}
      </g>
      <path
        d="M103 10l3.2 9.3 9.3 3.2-9.3 3.2-3.2 9.3-3.2-9.3-9.3-3.2 9.3-3.2zM16.5 52l2.2 6.3 6.3 2.2-6.3 2.2-2.2 6.3-2.2-6.3-6.3-2.2 6.3-2.2z"
        fill="#ff9562"
      />
      <path
        d="M14 92C28 119 78 103 111 58C118 48 117 41 110 39"
        fill="none"
        stroke="#f5fbff"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
      <circle cx="99.6" cy="71.8" r="5" fill="#ff9562" />
    </svg>
  )
}

export function StudyStamp({ kind }: { kind: StampKind }) {
  return (
    <svg
      className="study-stamp w-[clamp(64px,10vw,88px)]"
      viewBox="0 0 84 78"
      aria-hidden="true"
      fill="none"
    >
      <g stroke="#142746" strokeWidth="1.8" strokeLinejoin="round">
        <path d="M12 19v31a24 8 0 0 0 48 0V19" fill="#739ae2" />
        <path d="M12 19v20a24 8 0 0 0 48 0V19" fill="#86adef" />
        <path d="M12 19v10a24 8 0 0 0 48 0V19" fill="#a0c8ff" />
        <ellipse cx="36" cy="19" rx="24" ry="8" fill="#c6dfff" />
        <circle cx="59" cy="54" r="15" fill="#ff9562" />
        {kind === 'wrong' && <path d="M52 54l5 5 9-10" strokeWidth="2.6" strokeLinecap="round" />}
        {kind === 'due' && <path d="M59 46v8l5 3" strokeWidth="2.6" strokeLinecap="round" />}
        {kind === 'pins' && (
          <path d="M54 47h10v15l-5-3-5 3z" strokeWidth="2.4" strokeLinecap="round" />
        )}
        {kind === 'all' && (
          <path d="M56 47.5l9 6.5-9 6.5z" strokeWidth="2.4" strokeLinecap="round" />
        )}
        {kind === 'search' && (
          <>
            <circle cx="57.5" cy="52.5" r="5" strokeWidth="2.4" />
            <path d="M61.4 56.4l4.1 4.1" strokeWidth="2.6" strokeLinecap="round" />
          </>
        )}
      </g>
      <path
        d="M68 1l2.4 6.6L77 10l-6.6 2.4L68 19l-2.4-6.6L59 10l6.6-2.4zM7 46l1.5 4.5L13 52l-4.5 1.5L7 58l-1.5-4.5L1 52l4.5-1.5z"
        fill="#ff8753"
      />
    </svg>
  )
}

function starPath(cx: number, cy: number, r: number): string {
  const k = +(r * 0.31).toFixed(1)
  return `M${cx} ${cy - r}L${cx + k} ${cy - k}L${cx + r} ${cy}L${cx + k} ${cy + k}L${cx} ${cy + r}L${cx - k} ${cy + k}L${cx - r} ${cy}L${cx - k} ${cy - k}Z`
}

const STACK_PALETTES: Record<LoadStage, readonly string[]> = {
  normal: ['#4a70b5', '#5f86ce', '#739ae2', '#86adef', '#a0c8ff', '#c6dfff'],
  goal: ['#ff8b55', '#ff8b55', '#ff8b55', '#ff8b55', '#ff8b55', '#ff8b55'],
  overload: ['#c84b28', '#dd6030', '#ef7839', '#ff9244', '#ffae54', '#ffc766'],
  critical: ['#b4263b', '#cc3b3a', '#e35538', '#f57338', '#ff963f', '#ffbc4d'],
  legend: ['#7a1026', '#9e1b30', '#c62e2f', '#e24b2c', '#f56d32', '#ff9138']
}

const STACK_TOP_CAPS: Record<LoadStage, string> = {
  normal: '#ffbf90',
  goal: '#ffbf90',
  overload: '#ffe294',
  critical: '#ffe07d',
  legend: '#ffbc47'
}

export function StackSvg({
  count,
  goal = 30,
  className = 'w-[32%] max-w-[145px] shrink min-w-0',
  stageOverride
}: {
  count: number
  goal?: number
  className?: string
  stageOverride?: LoadStage
}) {
  const stage = stageOverride ?? loadStage(count, goal)
  const step = Math.max(1, goal) / 6
  const palette = STACK_PALETTES[stage]
  const yBase = 92
  const primaryBack = 'M136 74A64 22 0 0 0 8 74'
  const primaryFront = 'M8 74A64 22 0 0 0 136 74'
  const counterBack = 'M134 68A62 19 0 0 0 10 68'
  const counterFront = 'M10 68A62 19 0 0 0 134 68'
  const eqBack = 'M137 69A65 14 0 0 0 7 69'
  const eqFront = 'M7 69A65 14 0 0 0 137 69'

  return (
    <svg className={`stack stack--${stage} ${className}`} aria-hidden="true" viewBox="0 0 144 124">
      {stage === 'goal' && (
        <g transform="rotate(-28 72 74)">
          <path
            d={primaryBack}
            fill="none"
            stroke="#ffe5c4"
            strokeWidth="1.6"
            strokeLinecap="round"
            opacity="0.45"
          />
        </g>
      )}
      {stage === 'overload' && (
        <>
          <g transform="rotate(24 72 68)">
            <path
              d={counterBack}
              fill="none"
              stroke="#ffd166"
              strokeWidth="1.5"
              strokeDasharray="7 5"
              opacity="0.42"
            />
          </g>
          <g transform="rotate(-28 72 74)">
            <path
              d={primaryBack}
              fill="none"
              stroke="#ffe294"
              strokeWidth="1.8"
              strokeLinecap="round"
              opacity="0.45"
            />
          </g>
        </>
      )}
      {stage === 'critical' && (
        <>
          <g transform="rotate(24 72 68)">
            <ellipse
              cx="72"
              cy="68"
              rx="66"
              ry="22"
              fill="none"
              stroke="#ffe38a"
              strokeWidth="1.2"
              strokeDasharray="4 7"
              opacity="0.38"
            />
            <path
              d={counterBack}
              fill="none"
              stroke="#e04f39"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.48"
            />
          </g>
          <g transform="rotate(-28 72 74)">
            <path
              d={primaryBack}
              fill="none"
              stroke="#ff963f"
              strokeWidth="2.6"
              strokeLinecap="round"
              opacity="0.48"
            />
          </g>
        </>
      )}
      {stage === 'legend' && (
        <>
          <g transform="rotate(-28 72 74)">
            <ellipse
              className="stack-outer-flow"
              cx="72"
              cy="74"
              rx="68"
              ry="24.5"
              fill="none"
              stroke="#ffd257"
              strokeWidth="1.4"
              strokeDasharray="5 6"
              opacity="0.62"
            />
          </g>
          <g transform="rotate(-4 72 69)">
            <path
              d={eqBack}
              fill="none"
              stroke="#ffbc47"
              strokeWidth="1.7"
              strokeDasharray="6 5"
              opacity="0.58"
            />
          </g>
          <g transform="rotate(24 72 68)">
            <path
              d={counterBack}
              fill="none"
              stroke="#e24b2c"
              strokeWidth="2.7"
              strokeLinecap="round"
              opacity="0.58"
            />
          </g>
          <g transform="rotate(-28 72 74)">
            <path
              d={primaryBack}
              fill="none"
              stroke="#ff9138"
              strokeWidth="2.9"
              strokeLinecap="round"
              opacity="0.6"
            />
          </g>
        </>
      )}
      {palette.map((c, i) => {
        const y = yBase - i * 12
        const lit = stage !== 'normal' || count >= Math.ceil((i + 1) * step)
        const bodyFill = stage === 'normal' ? (lit ? '#ff8b55' : c) : c
        const topFill =
          stage === 'normal'
            ? lit
              ? STACK_TOP_CAPS.normal
              : c
            : i === 5
              ? STACK_TOP_CAPS[stage]
              : c
        const led1 = stage === 'legend' ? '#ffd257' : '#142746'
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
        const ledClass = stage === 'legend' ? 'stack-led' : undefined
        const levelStroke = stage === 'legend' ? '#2d0c18' : '#142746'
        return (
          <g key={i} transform={`translate(0 ${y})`}>
            <path
              d="M34 0v9a38 11.5 0 0 0 76 0V0"
              fill={bodyFill}
              stroke={levelStroke}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
            <ellipse
              cx="72"
              cy="0"
              rx="38"
              ry="11.5"
              fill={topFill}
              stroke={levelStroke}
              strokeWidth="1.5"
            />
            {stage === 'legend' && i === 5 && (
              <ellipse
                className="stack-ripple"
                cx="72"
                cy="0"
                rx="23"
                ry="6.2"
                fill="none"
                stroke="#ffe885"
                strokeWidth="1.7"
                opacity="0.92"
              />
            )}
            <circle className={ledClass} cx="95.5" cy="13.2" r="1.9" fill={led1} />
            <circle className={ledClass} cx="102.2" cy="10.8" r="1.9" fill={led2} />
          </g>
        )
      })}
      {stage === 'legend' && (
        <>
          <g transform="rotate(-4 72 69)">
            <path
              d={eqFront}
              fill="none"
              stroke="#2d0c18"
              strokeWidth="3.6"
              strokeDasharray="6 5"
              opacity="0.46"
            />
            <path
              className="stack-eq-flow"
              d={eqFront}
              fill="none"
              stroke="#ffe885"
              strokeWidth="1.9"
              strokeDasharray="6 5"
            />
            <circle
              className="stack-node"
              cx="126"
              cy="76.8"
              r="3.4"
              fill="#ffd257"
              stroke="#2d0c18"
              strokeWidth="1.1"
            />
          </g>
          <g transform="rotate(24 72 68)">
            <path
              d={counterFront}
              fill="none"
              stroke="#2d0c18"
              strokeWidth="5.2"
              strokeLinecap="round"
              opacity="0.5"
            />
            <path
              d={counterFront}
              fill="none"
              stroke="#e24b2c"
              strokeWidth="3.6"
              strokeLinecap="round"
            />
            <path
              d={counterFront}
              fill="none"
              stroke="#ffd257"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
            <path
              className="stack-flow-rev"
              d={counterFront}
              fill="none"
              stroke="#fff4cc"
              strokeWidth="2.3"
              strokeLinecap="round"
              strokeDasharray="15 130"
            />
            <circle
              className="stack-node"
              cx="32"
              cy="82.5"
              r="4.2"
              fill="#ffd257"
              stroke="#2d0c18"
              strokeWidth="1.1"
            />
          </g>
        </>
      )}
      {(stage === 'overload' || stage === 'critical') && (
        <g transform="rotate(24 72 68)">
          <path
            d={counterFront}
            fill="none"
            stroke="#0e1d35"
            strokeWidth={stage === 'critical' ? 5 : 3.6}
            strokeLinecap="round"
            strokeDasharray={stage === 'overload' ? '7 5' : undefined}
            opacity={stage === 'critical' ? 0.42 : 0.35}
          />
          <path
            d={counterFront}
            fill="none"
            stroke={stage === 'critical' ? '#e04f39' : '#ffd166'}
            strokeWidth={stage === 'critical' ? 3.4 : 1.8}
            strokeLinecap="round"
            strokeDasharray={stage === 'overload' ? '7 5' : undefined}
          />
          {stage === 'critical' && (
            <path
              d={counterFront}
              fill="none"
              stroke="#ffe38a"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          )}
          <circle
            className="stack-node"
            cx="32"
            cy="82.5"
            r={stage === 'critical' ? 3.8 : 3.2}
            fill={stage === 'critical' ? '#ffe38a' : '#ffd166'}
            stroke="#142746"
            strokeWidth={stage === 'critical' ? 1.1 : 1}
          />
        </g>
      )}
      <g transform="rotate(-28 72 74)">
        <path
          d={primaryFront}
          fill="none"
          stroke={stage === 'legend' ? '#2d0c18' : '#0e1d35'}
          strokeWidth={
            stage === 'legend'
              ? 5.6
              : stage === 'critical'
                ? 5.2
                : stage === 'overload'
                  ? 4.6
                  : stage === 'normal'
                    ? 4
                    : 4.4
          }
          strokeLinecap="round"
          opacity={
            stage === 'normal' ? 0.38 : stage === 'goal' ? 0.4 : stage === 'legend' ? 0.52 : 0.42
          }
        />
        {stage === 'critical' || stage === 'legend' ? (
          <>
            <path
              d={primaryFront}
              fill="none"
              stroke={stage === 'legend' ? '#f56d32' : '#e04f39'}
              strokeWidth={stage === 'legend' ? 3.9 : 3.6}
              strokeLinecap="round"
            />
            <path
              d={primaryFront}
              fill="none"
              stroke={stage === 'legend' ? '#ffe885' : '#ffe8a8'}
              strokeWidth={stage === 'legend' ? 1.9 : 1.7}
              strokeLinecap="round"
            />
          </>
        ) : (
          <path
            d={primaryFront}
            fill="none"
            stroke={stage === 'normal' ? '#f1faf9' : stage === 'overload' ? '#ffe294' : '#ffe5c4'}
            strokeWidth={stage === 'normal' ? 1.8 : stage === 'overload' ? 2.2 : 2.1}
            strokeLinecap="round"
          />
        )}
        {stage === 'legend' && (
          <path
            className="stack-flow"
            d={primaryFront}
            fill="none"
            stroke="#fff8de"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="19 140"
          />
        )}
        <circle
          className={stage === 'normal' ? undefined : 'stack-node'}
          cx="116"
          cy="90"
          r={
            stage === 'legend'
              ? 4.8
              : stage === 'critical'
                ? 4.5
                : stage === 'overload'
                  ? 4.4
                  : stage === 'normal'
                    ? 4.2
                    : 4.3
          }
          fill={stage === 'legend' ? '#ffe885' : stage === 'critical' ? '#fff0a6' : '#ff9562'}
          stroke={stage === 'legend' ? '#2d0c18' : '#142746'}
          strokeWidth="1.1"
        />
        {(stage === 'overload' || stage === 'critical' || stage === 'legend') && (
          <circle
            className="stack-node"
            cx="28"
            cy="90"
            r={stage === 'legend' ? 3.7 : stage === 'critical' ? 3.4 : 3.2}
            fill={stage === 'legend' ? '#ff9138' : stage === 'critical' ? '#ff963f' : '#ffe294'}
            stroke={stage === 'legend' ? '#2d0c18' : '#142746'}
            strokeWidth="1"
          />
        )}
      </g>
      {stage === 'overload' ? (
        <>
          <path className="stack-spark" d={starPath(120, 15, 9)} fill="#ffd166" />
          <path
            className="stack-spark"
            d={`${starPath(17, 56, 6)}${starPath(24, 24, 4.5)}`}
            fill="#ff9562"
          />
        </>
      ) : stage === 'critical' ? (
        <>
          <path className="stack-spark" d={starPath(121, 15, 9.5)} fill="#ffe066" />
          <path className="stack-spark" d={starPath(22, 23, 5.5)} fill="#ff9562" />
          <path className="stack-spark" d={starPath(15, 68, 5.5)} fill="#ffd166" />
        </>
      ) : stage === 'legend' ? (
        <>
          <path className="stack-spark" d={starPath(122, 16, 9.2)} fill="#ffe885" />
          <path className="stack-spark" d={starPath(20, 20, 5.8)} fill="#ff9138" />
          <path className="stack-spark" d={starPath(14, 68, 5.2)} fill="#ffd257" />
          <path className="stack-spark" d={starPath(128, 90, 4.4)} fill="#ffbc47" />
          <circle className="stack-ember" cx="56" cy="14" r="2.2" fill="#ff9138" />
          <circle className="stack-ember" cx="88" cy="10" r="1.9" fill="#ffd257" />
        </>
      ) : (
        <path
          className="stack-spark"
          d={`${starPath(120, 16, 9)}${starPath(17, 56, 6)}`}
          fill="#ff9562"
        />
      )}
    </svg>
  )
}
