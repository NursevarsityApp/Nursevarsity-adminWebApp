type PagePlaceholderProps = {
  title: string
  description: string
}

export default function PagePlaceholder({ title, description }: PagePlaceholderProps) {
  return (
    <section className="rounded-xl border border-[#ebe7e9] bg-white p-8 text-center">
      <h2 className="text-2xl font-semibold text-[#220814]">{title}</h2>
      <p className="mx-auto mt-2 max-w-xl text-sm text-[#613d4e]">{description}</p>
    </section>
  )
}
