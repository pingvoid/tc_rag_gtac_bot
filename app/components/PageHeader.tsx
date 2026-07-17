type HeaderProps = {
  heading: string;
  claim: string;
}

function PageHeader({
  heading,
  claim
}: HeaderProps) {
  return (
    <header className="border-b border-zinc-200 bg-white/70 backdrop-blur dark:border-zinc-900 dark:bg-zinc-950/80">
        <div className="flex items-center relative w-full">
         <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {heading}
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {claim}
          </p>
        </div>
        </div>
      </header>
  )
}

export default PageHeader;