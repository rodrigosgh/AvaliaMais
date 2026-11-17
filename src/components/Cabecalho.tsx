import Link from "next/link";

export function Cabecalho() {
  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800">
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
        <Link href="/" className="text-lg font-bold tracking-tight">
          Avalia <span className="text-emerald-600">Mais</span>
        </Link>
        <nav>
          <Link
            href="/avaliacao/nova"
            className="rounded-lg bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-700"
          >
            Nova avaliação
          </Link>
        </nav>
      </div>
    </header>
  );
}
