import { useEffect, useRef } from 'react'
import { Icon } from './Icons.tsx'

export function ModalDialog({
  title,
  titleId,
  className = 'builder',
  dialogRef,
  onClose,
  children
}: {
  title: string
  titleId: string
  className?: string
  dialogRef?: React.RefObject<HTMLDialogElement | null>
  onClose: () => void
  children: React.ReactNode
}) {
  const internalRef = useRef<HTMLDialogElement>(null)
  const ref = dialogRef ?? internalRef

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (!dialog.open) dialog.showModal()
    const handleClose = () => onClose()
    dialog.addEventListener('close', handleClose)
    return () => {
      dialog.removeEventListener('close', handleClose)
      if (dialog.open) dialog.close()
    }
  }, [ref, onClose])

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
      <div className="builder-head">
        <h2 id={titleId}>{title}</h2>
        <button
          type="button"
          className="icon"
          aria-label="Cerrar"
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
