import type { PropsWithChildren, ReactNode } from 'react'

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title?: string
  subtitle?: string
  rightAction?: ReactNode
  className?: string
}

export default function Modal({
  isOpen,
  onClose,
  title,
  subtitle,
  rightAction,
  className = '',
  children,
}: PropsWithChildren<ModalProps>) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 bg-[#23191f]/45 p-4" role="dialog" aria-modal="true">
      <button type="button" aria-label="Close modal" className="absolute inset-0" onClick={onClose} />
      <div
        className={`relative z-10 mx-auto w-full max-w-xl rounded-[10px] border border-[#ebe7e9] bg-white ${className}`}
      >
        {(title || subtitle || rightAction) && (
          <div className="flex items-start justify-between border-b border-[#ebe7e9] px-5 py-4">
            <div>
              {title ? <h3 className="text-lg font-medium text-[#220814]">{title}</h3> : null}
              {subtitle ? <p className="text-xs text-[#613d4e]">{subtitle}</p> : null}
            </div>
            <div className="flex items-center gap-3">
              {rightAction}
              <button
                type="button"
                onClick={onClose}
                className="text-2xl leading-none text-[#ac9ba3] hover:text-[#613d4e]"
              >
                ×
              </button>
            </div>
          </div>
        )}
        {children}
      </div>
    </div>
  )
}
