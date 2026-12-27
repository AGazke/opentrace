import Link from "next/link";

export function SiteHeader({ action = true }: { action?: boolean }) {
  return (
    <header className="wrap flex w-full items-center justify-between gap-4 pt-4">
      <Link
        href="/"
        className="flex min-h-11 items-center text-[1.375rem] font-bold tracking-[-0.03em]"
      >
        OpenTrace
      </Link>
      {action && (
        <Link
          href="/"
          className="flex min-h-11 items-center rounded-full bg-deep px-5 font-semibold text-white"
        >
          Neuer Scan
        </Link>
      )}
    </header>
  );
}
