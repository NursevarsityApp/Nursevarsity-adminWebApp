type EngagementChartProps = {
  values: number[]
}

function toPoints(values: number[], width: number, height: number) {
  const max = Math.max(...values)
  const min = Math.min(...values)
  const range = max - min || 1

  return values
    .map((value, index) => {
      const x = (index / (values.length - 1)) * width
      const y = height - ((value - min) / range) * height
      return `${x},${y}`
    })
    .join(' ')
}

export default function EngagementChart({ values }: EngagementChartProps) {
  const points = toPoints(values, 100, 46)

  return (
    <div className="rounded-xl border border-[#ebe7e9] bg-white">
      <div className="bg-[#FAFAFA] flex items-center justify-between px-3 py-2 rounded-t-xl">
          <h3 className="text-[12px] font-semibold text-[#220814]">User Statistics</h3>
          <button type="button" className="text-[12px] font-medium text-[#ef62a4]">
          See All Activities
        </button>
      </div>

      <div className="mt-3 flex items-center justify-between px-4 py-2">
        <button
          type="button"
          className="rounded-md border border-[#ebe7e9] bg-[#fafafa] px-3 py-1.5 text-xs text-[#613d4e]"
        >
          Participations
        </button>
        <div className="flex items-center gap-3 text-xs text-[#613d4e] px-4">
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#ef62a4]" />
            Active
          </span>
          <span className="inline-flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-[#a6a0a3]" />
            Inactive
          </span>
        </div>
      </div>

      <p className="ml-4 text-[11px] text-[#ac9ba3]">Engagement patterns over time</p>
      <div className="mx-4 rounded-md border border-[#f1edef] p-3">
        <svg viewBox="0 0 100 50" className="h-36 w-full">
          <polyline
            fill="none"
            stroke="#ef62a4"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={points}
          />
        </svg>
        <div className="grid grid-cols-6 text-[10px] text-[#ac9ba3]">
          <span>03:00</span>
          <span>07:00</span>
          <span>11:00</span>
          <span>03:00</span>
          <span>07:00</span>
          <span>11:00</span>
        </div>
      </div>
    </div>
  )
}
