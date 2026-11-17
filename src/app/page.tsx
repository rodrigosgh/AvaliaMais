import Link from "next/link";

const etapas = [
  { titulo: "Escolha o modelo", texto: "Marca, modelo e armazenamento do aparelho." },
  { titulo: "Avalie cada item", texto: "Tela, carcaça, câmeras, biometria, bateria e mais — de 1 a 5." },
  { titulo: "Receba o valor", texto: "Depreciação aplicada e preço de compra com margem garantida." },
];

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-6 py-16">
      <div className="w-full max-w-3xl text-center">
        <span className="inline-block rounded-full bg-emerald-100 px-3 py-1 text-sm font-medium text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300">
          Em desenvolvimento
        </span>
        <h1 className="mt-6 text-4xl font-bold tracking-tight sm:text-5xl">
          Avalia <span className="text-emerald-600">Mais</span>
        </h1>
        <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-400">
          Avaliação rápida e padronizada de celulares usados, com o valor justo
          que a loja pode pagar.
        </p>

        <ol className="mt-12 grid gap-4 text-left sm:grid-cols-3">
          {etapas.map((etapa, i) => (
            <li
              key={etapa.titulo}
              className="rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600 text-sm font-semibold text-white">
                {i + 1}
              </span>
              <h2 className="mt-3 font-semibold">{etapa.titulo}</h2>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                {etapa.texto}
              </p>
            </li>
          ))}
        </ol>

        <Link
          href="/avaliacao/nova"
          className="mt-10 inline-block rounded-xl bg-emerald-600 px-6 py-3 font-semibold text-white hover:bg-emerald-700"
        >
          Iniciar avaliação
        </Link>
      </div>
    </main>
  );
}
