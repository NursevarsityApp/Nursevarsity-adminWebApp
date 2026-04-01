import type { RecentUpdateData } from '../../types/dashboard'

type RecentUpdatesPanelProps = {
  updates: RecentUpdateData[]
}

export default function RecentUpdatesPanel({ updates }: RecentUpdatesPanelProps) {
  return (
    <section className="rounded-xl border border-[#ebe7e9] bg-white h-[250px] overflow-y-auto">
  
      <div className="bg-[#FAFAFA] flex items-center justify-between px-3 py-2 rounded-t-xl">
          <h3 className="text-[12px] font-semibold text-[#220814]">Recent Updates</h3>
          <button type="button" className="text-[12px] font-medium text-[#ef62a4]">
          See All Updates
        </button>
      </div>
      <div className="space-y-4 p-4">
        {updates.map((update) => (
          <article key={update.id} className="flex items-start gap-3">
            {/* <span className="mt-1 h-6 w-6 rounded-full border-2 border-[#ef62a4]" aria-hidden /> */}
            <svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 28 28" fill="none">
  <path d="M14.0007 2.3335C7.56065 2.3335 2.33398 7.56016 2.33398 14.0002C2.33398 20.4402 7.56065 25.6668 14.0007 25.6668C20.4407 25.6668 25.6673 20.4402 25.6673 14.0002C25.6673 7.56016 20.4407 2.3335 14.0007 2.3335ZM20.1257 14.9452C20.1257 15.1435 20.114 15.3302 20.0907 15.5168C19.9156 17.5818 18.6907 18.6085 16.4507 18.6085H16.1473C15.9607 18.6085 15.774 18.7018 15.6573 18.8535L14.7357 20.0785C14.3273 20.6268 13.674 20.6268 13.2657 20.0785L12.344 18.8535C12.239 18.7252 12.0173 18.6085 11.854 18.6085H11.5507C9.11232 18.6085 7.87565 18.0018 7.87565 14.9335V11.8652C7.87565 9.62516 8.91398 8.40016 10.9673 8.22516C11.154 8.2135 11.3523 8.2135 11.5507 8.2135H16.4507C18.889 8.2135 20.1257 9.4385 20.1257 11.8885V14.9452Z" fill="#EF62A4"/>
</svg>
            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-[12px] font-medium text-[#220814]">{update.title}</h4>
                <span className="text-[11px] text-[#ac9ba3]">{update.timeAgo}</span>
              </div>
              <p className="mt-1 text-[10px] text-[#613d4e]">{update.description}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
