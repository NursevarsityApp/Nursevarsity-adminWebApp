import type { ButtonHTMLAttributes, PropsWithChildren } from 'react'

type ButtonVariant = 'primary' | 'outline' | 'soft'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  className?: string
}

const variantStyles: Record<ButtonVariant, string> = {
  primary: 'bg-[#ef62a4] text-white hover:bg-[#e75198] border border-transparent',
  outline: 'bg-white text-[#613d4e] border border-[#ac9ba3] hover:bg-[#fafafa]',
  soft: 'bg-[#FFEFF7] text-[#220814] border border-transparent hover:bg-[#FFEFF7]',
}

export default function Button({
  variant = 'primary',
  className = '',
  children,
  ...props
}: PropsWithChildren<ButtonProps>) {
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center rounded-[8px] px-4 py-2 text-sm font-medium transition ${variantStyles[variant]} ${className}`}
    >
      {children}
    </button>
  )
}
