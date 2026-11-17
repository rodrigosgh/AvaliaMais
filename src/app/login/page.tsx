import type { Metadata } from "next";
import { FormularioLogin } from "./FormularioLogin";

export const metadata: Metadata = { title: "Entrar · Avalia Mais" };

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <h1 className="text-center text-3xl font-bold tracking-tight">
          Avalia <span className="text-emerald-600">Mais</span>
        </h1>
        <p className="mt-2 text-center text-zinc-600 dark:text-zinc-400">
          Entre com a sua conta da loja.
        </p>
        <FormularioLogin />
      </div>
    </main>
  );
}
