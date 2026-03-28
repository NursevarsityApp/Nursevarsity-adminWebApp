interface SuspendConfirmModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  adminName: string
}

export default function SuspendConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  adminName,
}: SuspendConfirmModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="relative w-[388px] overflow-hidden rounded-[8px] border border-[#d7d7d7] bg-white shadow-xl">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-[22px] top-[22px] text-[#8a7c82] transition-colors hover:text-[#220814]"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
            <path
              d="M15 5L5 15M5 5L15 15"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>

        {/* Content */}
        <div className="flex flex-col items-center px-8 py-12">
          {/* Alert Icon */}
          <svg xmlns="http://www.w3.org/2000/svg" width="52" height="52" viewBox="0 0 52 52" fill="none">
  <path d="M11.531 20.9795C16.7607 11.7258 19.3755 7.09895 22.9635 5.90793C24.9375 5.2527 27.0638 5.2527 29.0378 5.90793C32.6258 7.09895 35.2407 11.7258 40.4703 20.9795C45.6999 30.2332 48.3147 34.8601 47.5303 38.6301C47.0988 40.7041 46.0356 42.5854 44.4932 44.0042C41.6895 46.5832 36.4599 46.5832 26.0007 46.5832C15.5414 46.5832 10.3118 46.5832 7.50807 44.0042C5.96566 42.5854 4.9025 40.7041 4.47097 38.6301C3.68657 34.8601 6.30139 30.2332 11.531 20.9795Z" stroke="#EF62A4" stroke-width="1.5"/>
  <path d="M25.984 34.6665H26.0034" stroke="#EF62A4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M26 28.1665L26 19.4998" stroke="#EF62A4" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>

          {/* Message */}
          <p className="mb-8 text-center text-[16px] leading-normal text-[#220814]">
            Are you sure you want to <span className="font-normal">suspend </span>
            <span className="font-semibold">{adminName}</span>
            <span className="font-normal"> as admin?</span>
          </p>

          {/* Buttons */}
          <div className="flex gap-[8px]">
            <button
              type="button"
              onClick={onClose}
              className="h-[32px] w-[99px] rounded-[8px] border border-[#8a7c82] bg-white px-[20px] text-[12px] text-[#69324c] transition-colors hover:bg-[#fafafa]"
            >
              No
            </button>
            <button
              type="button"
              onClick={() => {
                onConfirm()
                onClose()
              }}
              className="h-[32px] w-[116px] rounded-[8px] border border-[#8a7c82] bg-linear-to-br from-[#ef62a4] to-[#fc298c] px-[20px] text-[12px] font-medium text-white transition-opacity hover:opacity-90"
            >
              Yes
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
