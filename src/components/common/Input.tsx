import type { InputHTMLAttributes } from 'react'

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  className?: string
}

export default function Input({ className = '', ...props }: InputProps) {
  return (
    <input
      {...props}
      className={`h-10 w-full rounded-[8px] border border-[#ebe7e9] bg-white px-3 text-sm text-[#220814] outline-none placeholder:text-[#ac9ba3] focus:border-[#ef62a4] ${className}`}
    />
  )
}
