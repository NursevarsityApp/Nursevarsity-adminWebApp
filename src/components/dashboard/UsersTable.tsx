import { Link } from 'react-router-dom'
import type { UserRowData } from '../../types/dashboard'

type UsersTableProps = {
  rows: UserRowData[]
  isLoading?: boolean
  error?: string | null
  /** Shown next to "New Users" (e.g. users who joined today, from /users/admin/stats). */
  newTodayCount?: number | null
}

const badgeColors: Record<UserRowData['subscription'], string> = {
  Basic: 'bg-[#f2f2f2] text-[#613d4e]',
  Enhanced: 'bg-[#e7faef] text-[#2a9f47]',
  Comprehensive: 'bg-[#ffeef6] text-[#ef62a4]',
}

const SKELETON_ROWS = 6

export default function UsersTable({
  rows,
  isLoading,
  error,
  newTodayCount,
}: UsersTableProps) {
  const badge =
    newTodayCount != null ? (
      <span className="text-xs font-medium text-[#8f56ff] tabular-nums">
        +{newTodayCount.toLocaleString()}
      </span>
    ) : null

  return (
    <section className="rounded-xl border border-[#ebe7e9] bg-white">
      <div className="flex items-center justify-between border-b border-[#ebe7e9] bg-[#FAFAFA] px-3 py-2 rounded-t-xl md:px-6">
        <div className="flex items-center gap-2">
          <h2 className="text-[12px] font-semibold text-[#220814]">New Users</h2>
          {badge}
        </div>
        <Link
          to="/users"
          className="text-xs font-medium text-[#ef62a4] transition-opacity hover:opacity-80"
        >
          See Users
        </Link>
      </div>

      <div className="overflow-x-auto">
        <table className="min-w-[900px] w-full border-collapse text-left text-sm">
          <thead className="bg-white text-[12px] text-[#613d4e]">
            <tr>
              <th className="px-4 py-3 font-medium md:px-6">Name</th>
              <th className="px-4 py-3 font-medium">Subscription</th>
              <th className="px-4 py-3 font-medium">User type</th>
              <th className="px-4 py-3 font-medium">Gender</th>
              <th className="px-4 py-3 font-medium">Location</th>
              {/* <th className="px-4 py-3 font-medium">Educational level</th> */}
              <th className="px-4 py-3 font-medium">Date</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              Array.from({ length: SKELETON_ROWS }, (_, i) => (
                <tr key={i} className="border-t border-[#ebe7e9]">
                  <td className="px-4 py-3 md:px-6">
                    <div className="h-4 w-36 animate-pulse rounded bg-[#f1edef]" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-6 w-16 animate-pulse rounded bg-[#ebe7e9]" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-4 w-28 animate-pulse rounded bg-[#f1edef]" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-4 w-16 animate-pulse rounded bg-[#f1edef]" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-4 w-24 animate-pulse rounded bg-[#f1edef]" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-4 w-40 animate-pulse rounded bg-[#f1edef]" />
                  </td>
                  <td className="px-4 py-3">
                    <div className="h-4 w-28 animate-pulse rounded bg-[#f1edef]" />
                  </td>
                </tr>
              ))
            ) : error ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-[12px] text-red-600 md:px-6">
                  {error}
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-[12px] text-[#613d4e] md:px-6">
                  No users yet.
                </td>
              </tr>
            ) : (
              rows.map((row) => (
                <tr key={row.id} className="border-t border-[#ebe7e9] text-[#220814] text-[12px]">
                  <td className="px-4 py-3 md:px-6">{row.name}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded px-2 py-1 text-[10px] font-medium ${badgeColors[row.subscription]}`}
                    >
                      {row.subscription}
                    </span>
                  </td>
                  <td className="px-4 py-3">{row.userType}</td>
                  <td className="px-4 py-3">{row.gender}</td>
                  <td className="px-4 py-3">{row.location}</td>
                  {/* <td className="px-4 py-3">{row.education}</td> */}
                  <td className="px-4 py-3 text-[#613d4e]">{row.date}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  )
}
