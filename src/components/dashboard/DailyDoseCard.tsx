import { useNavigate } from 'react-router-dom'
import { useDailyDose } from '../../context/DailyDoseContext'
import Book from '../../assets/images/book.png'

export default function DailyDoseCard() {
  const navigate = useNavigate()
  const { localTodayDateKey, localTodayDose, localTodayError } = useDailyDose()

  const today = new Date()
  const dateLine = today.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  })

  return (
    <section className="rounded-xl border border-[#ebe7e9] bg-white">
      <div className="flex items-center justify-between rounded-t-xl bg-[#FAFAFA] px-3 py-2">
        <h3 className="text-[12px] font-semibold text-[#220814]">Daily Dose</h3>
        <button
          type="button"
          onClick={() => navigate('/daily-dose')}
          className="text-[12px] font-medium text-[#ef62a4] hover:underline"
        >
          See schedule
        </button>
      </div>

      <div className="m-4 rounded-lg border border-[#ebe7e9] px-3 py-2">
        <p className="text-center text-[11px] font-medium text-[#613d4e]">{dateLine}</p>
        <p className="mt-1 text-center text-[9px] text-[#8a7c82]">Device timezone · {localTodayDateKey}</p>
      </div>

      {localTodayError && (
        <p className="mx-4 mb-2 text-center text-[10px] text-red-600">{localTodayError}</p>
      )}

      {localTodayDose === undefined ? (
        <div className="m-4 flex justify-center py-6">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-[#ef62a4] border-t-transparent" />
        </div>
      ) : localTodayDose ? (
        <div className="m-4 flex gap-3 rounded-lg border border-[#ebe7e9] bg-[#fafafa]/50 p-3">
          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-[#f8eaf1]">
            <img src={localTodayDose.imageUrl || Book} alt="" className="h-full w-full object-cover" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-medium text-[#ef62a4]">Today · {localTodayDateKey}</p>
            <p className="mt-0.5 line-clamp-2 text-[13px] font-semibold text-[#220814]">{localTodayDose.title}</p>
            <p className="mt-1 line-clamp-3 text-[11px] leading-relaxed text-[#613d4e]">
              {localTodayDose.description}
            </p>
          </div>
        </div>
      ) : (
        <p className="m-4 pb-2 text-center text-[11px] text-[#8a7c82]">
          No dose for your local today ({localTodayDateKey}).
        </p>
      )}
    </section>
  )
}
