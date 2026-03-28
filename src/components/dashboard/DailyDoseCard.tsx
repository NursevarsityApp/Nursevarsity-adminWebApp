export default function DailyDoseCard() {
  return (
    <section className="rounded-xl border border-[#ebe7e9] bg-white">
      <div className="bg-[#FAFAFA] flex items-center justify-between px-3 py-2 rounded-t-xl">
          <h3 className="text-[12px] font-semibold text-[#220814]">Daily Dose</h3>
          <button type="button" className="text-[12px] font-medium text-[#ef62a4]">
          See Schedule
        </button>
      </div>

      <div className="m-4  flex items-center justify-between rounded-lg border border-[#ebe7e9] px-3 py-2 text-sm text-[#220814]">
        <button type="button" className="h-6 w-6 rounded border border-[#ebe7e9] text-[#613d4e]">
          &#8249;
        </button>
        <span className="font-medium text-[12px]">Thursday, August 22, 2024</span>
        <button type="button" className="h-6 w-6 rounded border border-[#ebe7e9] text-[#613d4e]">
          &#8250;
        </button>
      </div>

      <p className="m-4 text-[10px] text-center text-[#613d4e]">
        Becoming a nurse is like going on a big, caring adventure. You&apos;ve totally got this! As a
        nursing student, you&apos;re not just learning; you&apos;re becoming a super important part of helping
        people feel better.
      </p>
    </section>
  )
}
