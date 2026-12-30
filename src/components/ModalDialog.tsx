import { useEffect, useRef } from 'react'
import { useI18n } from '../i18n/I18nProvider.tsx'
import { Icon } from './Icons.tsx'
import { BTN_ICON } from './ui.ts'

export function ModalDialog({
  title,
  titleId,
  className = 'builder',
  dialogRef,
  headClassName = '',
  onClose,
  children
}: {
  title: string
  titleId: string
  className?: string
  dialogRef?: React.RefObject<HTMLDialogElement | null>
  headClassName?: string
  onClose: () => void
  children: React.ReactNode
}) {
  const i18n = useI18n()
  const internalRef = useRef<HTMLDialogElement>(null)
  const ref = dialogRef ?? internalRef
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    const handleClose = () => onCloseRef.current()
    dialog.addEventListener('close', handleClose)
    return () => {
      dialog.removeEventListener('close', handleClose)
      if (dialog.open) dialog.close()
    }
  }, [ref])

  return (
    <dialog
      ref={ref}
      className={className}
      aria-labelledby={titleId}
      onClick={(e) => {
        const dialog = ref.current
        if (!dialog || e.target !== dialog) return
        const bounds = dialog.getBoundingClientRect()
        if (
          e.clientX < bounds.left ||
          e.clientX > bounds.right ||
          e.clientY < bounds.top ||
          e.clientY > bounds.bottom
        ) {
          dialog.close()
        }
      }}
    >
      <div
        className={`builder-head flex items-center justify-between px-(--gutter) pt-[13px] flex-none [@media(max-height:520px)]:pt-0.5 ${headClassName}`}
      >
        <h2
          id={titleId}
          className="m-0 text-[1.45rem] tracking-[-0.03em] max-[600px]:text-[1.3rem] [@media(max-height:440px)_and_(min-width:550px)]:text-[1.2rem]"
        >
          {title}
        </h2>
        <button
          type="button"
          className={`${BTN_ICON} -mr-2.5 text-muted`}
          aria-label={i18n.t('common.close')}
          autoFocus
          onClick={() => ref.current?.close()}
        >
          <Icon name="close" />
        </button>
      </div>
      {children}
    </dialog>
  )
}
