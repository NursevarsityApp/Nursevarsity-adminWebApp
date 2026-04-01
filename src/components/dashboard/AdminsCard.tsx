import { Link } from 'react-router-dom'
import type { AdminStatData } from '../../types/dashboard'
// import DailyDoseCard from './DailyDoseCard'

type AdminsCardProps = {
  admins: AdminStatData[]
  isLoading?: boolean
}

function AdminStatsSkeleton({ columns }: { columns: number }) {
  return (
    <div
      className="grid gap-3 p-4"
      style={{ gridTemplateColumns: `repeat(${Math.min(columns, 3)}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: columns }, (_, i) => (
        <div key={i} className="flex flex-col items-center gap-2 px-3 py-2">
          <div className="h-3 w-20 animate-pulse rounded bg-[#ebe7e9]" />
          <div className="h-8 w-12 animate-pulse rounded-md bg-[#f1edef]" />
          <div className="h-3 w-14 animate-pulse rounded bg-[#ebe7e9]" />
          <div className="h-4 w-8 animate-pulse rounded bg-[#e7faef]" />
        </div>
      ))}
    </div>
  )
}

export default function AdminsCard({ admins, isLoading }: AdminsCardProps) {
  const skeletonCols = admins.length > 0 ? admins.length : 3

  return (
    // <div className="flex flex-col gap-2">
      <section className="rounded-xl border border-[#ebe7e9] bg-white">
        <div className="bg-[#FAFAFA] flex items-center justify-between px-3 py-2 rounded-t-xl">
          <h3 className="text-[12px] font-semibold text-[#220814]">Admins</h3>
          <Link
            to="/admins"
            className="text-[12px] font-medium text-[#ef62a4] transition-opacity hover:opacity-80"
          >
            See Admins
          </Link>
        </div>

        {isLoading ? (
          <AdminStatsSkeleton columns={skeletonCols} />
        ) : (
          <div
            className="grid gap-4 p-4 sm:gap-3"
            style={{
              gridTemplateColumns: `repeat(${Math.min(Math.max(admins.length, 1), 3)}, minmax(0, 1fr))`,
            }}
          >
            {admins.map((admin, index) => (
              <article
                key={`${admin.role}-${index}`}
                className="p-3 text-center transition-opacity duration-300 ease-out"
              >
                <p className="text-[11px] text-[#613d4e]">{admin.role}</p>
                <p className="mt-2 text-2xl font-semibold tabular-nums text-[#220814]">{admin.total}</p>
                <p className="mt-1 text-[11px] text-[#ac9ba3]">Active Now</p>
                <p className="text-xs font-medium tabular-nums text-[#2a9f47]">{admin.activeNow}</p>
              </article>
            ))}
          </div>
        )}
      </section>
    //   <section>
    //     <DailyDoseCard />
    //   </section> 
    // </div>
  )
}
