import type { StatCardData } from '../../types/dashboard'

type StatCardProps = {
  card: StatCardData
}

export function StatCardSkeleton() {
  return (
    <article className="bg-white py-2 xl:border-r xl:border-gray-200 sm:border-r sm:border-gray-200 last:border-r-0">
      <div className="h-3 w-24 animate-pulse rounded bg-[#ebe7e9]" />
      <div className="mt-3 h-8 w-20 animate-pulse rounded-md bg-[#f1edef]" />
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <div className="h-3 w-14 animate-pulse rounded bg-[#ebe7e9]" />
          <div className="h-4 w-12 animate-pulse rounded bg-[#f5e6ff]" />
        </div>
        <div className="space-y-2">
          <div className="h-3 w-14 animate-pulse rounded bg-[#ebe7e9]" />
          <div className="h-4 w-10 animate-pulse rounded bg-[#e7faef]" />
        </div>
      </div>
    </article>
  )
}

export default function StatCard({ card }: StatCardProps) {
  return (
    <article className="bg-white py-2 xl:border-r xl:border-gray-200 sm:border-r sm:border-gray-200 last:border-r-0">
      <p className="text-xs text-[#613d4e]">{card.title}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight text-[#220814]">
        {card.total}
      </p>

      <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
        <div>
          <p className="text-[#ac9ba3]">New today</p>
          <p className="font-medium text-[#8f56ff]">{card.newToday}</p>
        </div>
        <div>
          <p className="text-[#ac9ba3]">Active now</p>
          <p className="font-medium text-[#2a9f47]">{card.activeNow}</p>
        </div>
      </div>
    </article>
  )
}
