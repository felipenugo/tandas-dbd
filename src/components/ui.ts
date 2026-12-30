// Shared Tailwind CSS v4 class strings for consistent design tokens, hover states, and focus rings.

export const CONTAINER_NARROW =
  'mx-auto w-full px-6 max-w-[760px] max-[780px]:px-[18px] max-[780px]:max-w-[580px] max-[365px]:px-3'

export const CONTAINER_WIDE =
  'mx-auto w-full px-6 max-w-[1080px] max-[780px]:px-[18px] max-[780px]:max-w-[580px] max-[365px]:px-3'

export const BTN_HOVER =
  'hover:bg-surface-3 hover:text-ink dark:hover:bg-[#304968] dark:hover:text-white disabled:hover:bg-transparent'

export const BTN_PRIMARY =
  'min-h-[54px] w-full bg-orange text-orange-ink text-[1.05rem] font-[760] hover:bg-orange-hover hover:text-orange-ink dark:hover:bg-[#ffa87c] dark:hover:text-[#152139] focus-visible:outline-[2.5px] focus-visible:outline-ink dark:focus-visible:outline-white focus-visible:outline-offset-2 disabled:opacity-42'

export const BTN_LIGHT = `bg-surface-2 ${BTN_HOVER}`

export const BTN_ICON = `w-[46px] p-0 ${BTN_HOVER}`

export const SUBHEAD = 'flex items-center justify-between gap-3'

export const SEGMENTS_WRAP =
  'flex items-center justify-between my-6 mb-[18px] gap-[3px] bg-surface-2 rounded-[12px] p-1 max-[780px]:gap-0 max-[365px]:flex-wrap'

export const SEG_BTN =
  'flex-1 rounded-[9px] px-2 py-[5px] text-[0.94rem] gap-1.5 max-[780px]:text-[0.88rem] max-[450px]:text-[0.82rem]'

export const SEG_BTN_ON = 'bg-surface dark:bg-blue-soft text-blue font-[775]'

export const SEG_BTN_OFF = BTN_HOVER

export const SEG_BADGE =
  'text-[0.78rem] font-bold px-[7px] py-[1px] rounded-full bg-surface-3 dark:bg-[#18273c] text-muted'

export const SEG_BADGE_ON =
  'text-[0.78rem] font-bold px-[7px] py-[1px] rounded-full bg-blue-soft dark:bg-[#152a4a] text-blue'

export const TRACK = 'block bg-surface-2 rounded-[4px] overflow-hidden'
