interface DeleteConfirmModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void
  type: 'post' | 'poll'
}

export default function DeleteConfirmModal({ isOpen, onClose, onConfirm, type }: DeleteConfirmModalProps) {
  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#5c5c5c]/60 p-4">
      <div className="relative w-full max-w-sm rounded-[12px] bg-white p-6 shadow-[0px_8px_40px_rgba(0,0,0,0.18)]">
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute right-4 top-4 flex h-6 w-6 items-center justify-center text-[#8a7c82] hover:text-[#220814]"
        >
          <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
            <path d="M1 1L13 13M1 13L13 1" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>

        {/* Warning Icon */}
        <div className="mb-4 flex justify-center">
          <svg xmlns="http://www.w3.org/2000/svg" width="52" height="52" viewBox="0 0 52 52" fill="none">
  <path d="M11.531 20.98C16.7607 11.7263 19.3755 7.09944 22.9635 5.90841C24.9375 5.25318 27.0638 5.25318 29.0378 5.90841C32.6258 7.09944 35.2406 11.7263 40.4703 20.98C45.6999 30.2337 48.3147 34.8606 47.5303 38.6306C47.0988 40.7046 46.0356 42.5859 44.4932 44.0047C41.6895 46.5837 36.4599 46.5837 26.0007 46.5837C15.5414 46.5837 10.3118 46.5837 7.50807 44.0047C5.96566 42.5859 4.9025 40.7046 4.47097 38.6306C3.68657 34.8606 6.30139 30.2337 11.531 20.98Z" stroke="#EF62A4" stroke-width="1.5"/>
  <path d="M25.982 34.667H26.0015" stroke="#EF62A4" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
  <path d="M26 28.167L26 19.5003" stroke="#EF62A4" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
        </div>

        {/* Message */}
        <div className="mb-6 text-center">
          <p className="text-[14px] text-[#220814]">
            Are you sure you want to
            <br />
            <span className="font-semibold text-[14px]">Delete this {type === 'post' ? 'Post' : 'Poll'}?</span>
          </p>
        </div>

        {/* Buttons */}
        <div className="flex gap-3 px-10">
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] py-1.5 text-[12px] font-medium text-white border border-[#8A7C82]"
          >
            Yes
          </button>
          <button
            type="button"
            onClick={onClose}
            className="flex-1 rounded-[8px] bg-white py-1.5 text-[12px] font-medium text-[#220814] border border-[#8A7C82]"
          >
            No
          </button>
        </div>

        {/* <div className="flex items-center  gap-3">
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-[8px] bg-linear-to-br from-[#ef62a4] to-[#fc298c] px-4 py-1.5 text-[12px] font-medium text-white border border-[#8A7C82]"
          >
            Yes
          </button>

          <button
            type="button"
            onClick={onClose}
            className="rounded-[8px] border border-[#8A7C82] bg-white px-4 py-1.5 text-[12px] font-medium text-[#220814]"
          >
          No
          </button>
        </div> */}
      </div>
    </div>
  )
}
