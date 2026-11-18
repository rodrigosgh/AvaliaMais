/** Esqueleto exibido enquanto a próxima página carrega. */
export default function Carregando() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 animate-pulse px-4 py-8" aria-busy="true">
      <span className="sr-only">Carregando…</span>
      <div className="h-8 w-48 rounded-lg bg-zinc-200 dark:bg-zinc-800" />
      <div className="mt-3 h-4 w-72 max-w-full rounded bg-zinc-200 dark:bg-zinc-800" />
      <div className="mt-6 h-24 rounded-2xl bg-zinc-200 dark:bg-zinc-800" />
      <div className="mt-8 space-y-3">
        <div className="h-16 rounded-2xl bg-zinc-100 dark:bg-zinc-900" />
        <div className="h-16 rounded-2xl bg-zinc-100 dark:bg-zinc-900" />
        <div className="h-16 rounded-2xl bg-zinc-100 dark:bg-zinc-900" />
      </div>
    </main>
  );
}
