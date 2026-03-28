const StatRow = ({
    leftLabel,
    leftValue,
    rightLabel,
    rightValue,
  }: {
    leftLabel: string
    leftValue: string | number
    rightLabel: string
    rightValue: string | number
  }) => {
    return (
      <div className="grid grid-cols-2 items-start px-5 bg-[#FAFAFA]">
  
        {/* LEFT */}
        <div className="space-y-1">
          <p className="text-[12px] text-[#5B3A47]">
            {leftLabel}
          </p>
          <p className="text-[12px] font-medium text-[#6B6F72]">
            {leftValue}
          </p>
        </div>
  
        {/* RIGHT */}
        <div className="border-l border-[#E3E0E2] pl-4 space-y-1">
          <p className="text-[12px] text-[#5B3A47]">
            {rightLabel}
          </p>
          <p className="text-[12px] font-medium text-[#2E9E44]">
            {rightValue}
          </p>
        </div>
  
      </div>
    )
  }

  const Divider = () => (
    <div className="h-px bg-[#E3E0E2]" />
  )

  export { StatRow, Divider }