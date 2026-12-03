import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { AlternarTema } from "@/components/AlternarTema";
import { CalculadoraEconomia } from "@/components/apresentacao/CalculadoraEconomia";
import { obterUsuario } from "@/lib/auth";

export const metadata: Metadata = {
  title: "Avalia Mais · Avaliação de celulares usados para lojas",
  description:
    "Avalie celulares usados com um passo a passo padronizado e calcule o valor de compra com a margem da sua loja. Proposta pronta para o cliente.",
  openGraph: {
    title: "Avalia Mais · Avaliação de celulares usados para lojas",
    description:
      "Passo a passo de avaliação, depreciação configurável e valor de compra calculado com a margem da sua loja.",
    locale: "pt_BR",
    type: "website",
  },
};

/** Link de contato (WhatsApp) configurado na Vercel; sem ele, leva aos planos. */
function linkContato() {
  const numero = process.env.CONTATO_WHATSAPP?.replace(/\D/g, "");
  if (!numero) return { href: "#preco", externo: false };
  const texto = encodeURIComponent("Olá! Quero conhecer o Avalia Mais para a minha loja.");
  return { href: `https://wa.me/${numero}?text=${texto}`, externo: true };
}

export default async function Apresentacao() {
  const usuario = await obterUsuario();
  const contato = linkContato();
  const acesso = usuario
    ? { href: "/inicio", rotulo: "Abrir o sistema" }
    : { href: "/login", rotulo: "Acessar" };

  return (
    <div data-apresentacao className="flex flex-1 flex-col">
      <Topo acesso={acesso} />
      <main className="flex-1">
        <Destaque contato={contato} />
        <Beneficios />
        <ComoFunciona />
        <Recursos />
        <Economia />
        <Preco contato={contato} />
        <Perguntas />
        <Chamada contato={contato} acesso={acesso} />
      </main>
      <Rodape />
    </div>
  );
}

type Contato = ReturnType<typeof linkContato>;
type Acesso = { href: string; rotulo: string };

// ---------------------------------------------------------------------
// Peças reutilizadas
// ---------------------------------------------------------------------

function BotaoContato({ contato, children, claro }: { contato: Contato; children: ReactNode; claro?: boolean }) {
  return (
    <a
      href={contato.href}
      {...(contato.externo ? { target: "_blank", rel: "noopener noreferrer" } : {})}
      className={`inline-flex items-center justify-center rounded-xl px-6 py-3 font-semibold transition ${
        claro
          ? "bg-white text-zinc-950 hover:bg-zinc-100"
          : "bg-amber-400 text-zinc-950 hover:bg-amber-500 active:bg-amber-600"
      }`}
    >
      {children}
    </a>
  );
}

function Secao({
  id,
  rotulo,
  titulo,
  descricao,
  children,
  fundo,
}: {
  id?: string;
  rotulo: string;
  titulo: string;
  descricao?: string;
  children: ReactNode;
  fundo?: boolean;
}) {
  return (
    <section
      id={id}
      className={`scroll-mt-16 px-4 py-20 sm:py-24 ${fundo ? "bg-zinc-50 dark:bg-zinc-900/40" : ""}`}
    >
      <div className="mx-auto max-w-5xl">
        <div className="max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
            {rotulo}
          </p>
          <h2 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{titulo}</h2>
          {descricao && <p className="mt-4 text-lg text-zinc-600 dark:text-zinc-400">{descricao}</p>}
        </div>
        <div className="mt-12">{children}</div>
      </div>
    </section>
  );
}

const tracado = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

function Icone({ children }: { children: ReactNode }) {
  return (
    <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400">
      <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden {...tracado}>
        {children}
      </svg>
    </span>
  );
}

// ---------------------------------------------------------------------
// Seções
// ---------------------------------------------------------------------

function Topo({ acesso }: { acesso: Acesso }) {
  return (
    <header className="sticky top-0 z-30 border-b border-zinc-200/70 bg-background/85 backdrop-blur dark:border-zinc-800/70">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-4 px-4">
        <Link href="/" className="text-lg font-bold tracking-tight">
          Avalia <span className="text-amber-500">Mais</span>
        </Link>
        <nav aria-label="Seções" className="hidden items-center gap-6 text-sm font-medium text-zinc-600 md:flex dark:text-zinc-400">
          <a href="#como-funciona" className="hover:text-zinc-950 dark:hover:text-white">Como funciona</a>
          <a href="#recursos" className="hover:text-zinc-950 dark:hover:text-white">Recursos</a>
          <a href="#economia" className="hover:text-zinc-950 dark:hover:text-white">Economia</a>
          <a href="#preco" className="hover:text-zinc-950 dark:hover:text-white">Preço</a>
        </nav>
        <div className="flex items-center gap-2">
          <AlternarTema />
          <Link
            href={acesso.href}
            className="rounded-xl bg-zinc-950 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            {acesso.rotulo}
          </Link>
        </div>
      </div>
    </header>
  );
}

function Destaque({ contato }: { contato: Contato }) {
  return (
    <section className="relative overflow-hidden px-4 pb-20 pt-14 sm:pt-20">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-[28rem] w-[56rem] -translate-x-1/2 rounded-full bg-amber-300/25 blur-3xl dark:bg-amber-500/10"
      />
      <div className="relative mx-auto grid max-w-5xl items-center gap-12 md:grid-cols-[1.1fr_0.9fr]">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-300">
            Feito para lojas de celular
          </p>
          <h1 className="mt-5 text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">
            Compre celulares usados pelo <span className="text-amber-500">preço certo</span>.
          </h1>
          <p className="mt-5 max-w-xl text-lg text-zinc-600 dark:text-zinc-400">
            O Avalia Mais guia o atendente na checagem do aparelho e calcula o valor de compra com
            as margens da sua loja. Toda avaliação segue o mesmo critério, e o cliente recebe uma
            proposta clara.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <BotaoContato contato={contato}>Quero conhecer</BotaoContato>
            <a
              href="#como-funciona"
              className="inline-flex items-center justify-center rounded-xl border border-zinc-300 px-6 py-3 font-semibold hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
            >
              Ver como funciona
            </a>
          </div>
          <p className="mt-5 text-sm text-zinc-500">Funciona no navegador do celular e do computador. Nada para instalar.</p>
        </div>
        <ExemploAvaliacao />
      </div>
    </section>
  );
}

/** Ilustração de uma avaliação concluída (valores fictícios). */
function ExemploAvaliacao() {
  const itens = [
    { aspecto: "Tela", nota: 5 },
    { aspecto: "Carcaça", nota: 4 },
    { aspecto: "Bateria (saúde 86%)", nota: 4 },
    { aspecto: "Câmeras", nota: 5 },
    { aspecto: "Face ID", nota: 5 },
  ];
  return (
    <div className="relative mx-auto w-full max-w-sm" aria-label="Exemplo de avaliação" role="img">
      <div className="rotate-1 rounded-3xl border border-zinc-200 bg-white p-6 shadow-xl shadow-zinc-900/5 dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-black/30">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-zinc-500">Avaliação #00128</p>
            <p className="mt-0.5 font-semibold">iPhone 13 · 128 GB</p>
          </div>
          <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs font-semibold text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            Concluída
          </span>
        </div>
        <ul className="mt-5 space-y-2.5">
          {itens.map((i) => (
            <li key={i.aspecto} className="flex items-center justify-between text-sm">
              <span className="text-zinc-600 dark:text-zinc-400">{i.aspecto}</span>
              <span className="flex gap-1" aria-hidden>
                {[1, 2, 3, 4, 5].map((n) => (
                  <span
                    key={n}
                    className={`h-2 w-5 rounded-full ${n <= i.nota ? "bg-amber-400" : "bg-zinc-200 dark:bg-zinc-700"}`}
                  />
                ))}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-5 rounded-2xl bg-zinc-950 p-4 text-white dark:bg-black">
          <p className="text-xs text-zinc-400">Valor de compra sugerido</p>
          <p className="mt-0.5 text-3xl font-bold tracking-tight text-amber-400">R$ 1.640,00</p>
          <p className="mt-1 text-xs text-zinc-400">Já com depreciação e a margem da loja</p>
        </div>
      </div>
    </div>
  );
}

function Beneficios() {
  const itens = [
    {
      titulo: "Fim da avaliação no olho",
      texto: "Cada aspecto do aparelho recebe uma nota de 1 a 5, e a depreciação é aplicada sozinha. Dois atendentes chegam ao mesmo valor.",
      icone: <path d="M9 12l2 2 4-4M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z" />,
    },
    {
      titulo: "Sua margem protegida",
      texto: "A margem de lucro e o custo de preparação entram no cálculo, então nenhuma compra sai abaixo do que a loja precisa ganhar.",
      icone: <path d="M3 17l6-6 4 4 8-8M15 7h6v6" />,
    },
    {
      titulo: "Atendimento mais rápido",
      texto: "Em poucos minutos o cliente tem uma proposta clara, com o motivo de cada desconto. Menos negociação, mais confiança.",
      icone: (
        <>
          <circle cx="12" cy="13" r="8" />
          <path d="M12 9v4l2.5 2M9 2h6" />
        </>
      ),
    },
  ];
  return (
    <section className="border-y border-zinc-200 bg-zinc-50 px-4 py-16 dark:border-zinc-800 dark:bg-zinc-900/40">
      <div className="mx-auto grid max-w-5xl gap-10 md:grid-cols-3">
        {itens.map((i) => (
          <div key={i.titulo}>
            <Icone>{i.icone}</Icone>
            <h3 className="mt-4 text-lg font-semibold">{i.titulo}</h3>
            <p className="mt-2 text-zinc-600 dark:text-zinc-400">{i.texto}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function ComoFunciona() {
  const passos = [
    { titulo: "Escolha o modelo", texto: "Busque o aparelho e o armazenamento no catálogo, que já vem com preços de referência." },
    { titulo: "Avalie a condição", texto: "Siga o passo a passo: tela, carcaça, bateria, câmeras e o que mais a sua loja verificar." },
    { titulo: "Feche a compra", texto: "O valor de compra aparece na hora. Gere a proposta em PDF e registre se o cliente aceitou." },
  ];
  return (
    <Secao
      id="como-funciona"
      rotulo="Como funciona"
      titulo="Do balcão à proposta em três passos"
      descricao="O atendente não precisa decorar tabela nem fazer conta. O sistema conduz a avaliação do começo ao fim."
    >
      <ol className="grid gap-6 md:grid-cols-3">
        {passos.map((p, i) => (
          <li key={p.titulo} className="rounded-2xl border border-zinc-200 p-6 dark:border-zinc-800">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-400 font-bold text-zinc-950">
              {i + 1}
            </span>
            <h3 className="mt-4 text-lg font-semibold">{p.titulo}</h3>
            <p className="mt-2 text-zinc-600 dark:text-zinc-400">{p.texto}</p>
          </li>
        ))}
      </ol>
    </Secao>
  );
}

function Recursos() {
  const itens = [
    {
      titulo: "Regras da sua loja",
      texto: "Margem, custo fixo e quanto cada defeito desconta: você ajusta tudo e vale para as próximas avaliações.",
      icone: (
        <>
          <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12" />
          <circle cx="16" cy="6" r="2" />
          <circle cx="10" cy="12" r="2" />
          <circle cx="18" cy="18" r="2" />
        </>
      ),
    },
    {
      titulo: "Catálogo pronto",
      texto: "Modelos e preços de referência já cadastrados. Ajuste os preços ou inclua modelos próprios quando quiser.",
      icone: (
        <>
          <rect x="6" y="2" width="12" height="20" rx="2.5" />
          <path d="M11 18h2" />
        </>
      ),
    },
    {
      titulo: "Proposta em PDF",
      texto: "Proposta com os dados da loja, a condição do aparelho e o valor, pronta para enviar ou imprimir.",
      icone: (
        <>
          <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
          <path d="M14 3v5h5M9 13h6M9 17h4" />
        </>
      ),
    },
    {
      titulo: "Histórico completo",
      texto: "Todas as avaliações ficam registradas, com busca, situação da negociação e quem atendeu.",
      icone: (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3 2" />
        </>
      ),
    },
    {
      titulo: "Equipe com permissões",
      texto: "Atendentes avaliam, administradores configuram. Cada pessoa com o próprio acesso.",
      icone: (
        <>
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.8.7 3 2.5 3.5 5.2" />
        </>
      ),
    },
    {
      titulo: "Dados protegidos",
      texto: "Os dados de cada loja ficam isolados, em servidores no Brasil, com acesso controlado conforme a LGPD.",
      icone: (
        <>
          <rect x="4" y="10" width="16" height="11" rx="2" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        </>
      ),
    },
  ];
  return (
    <Secao
      id="recursos"
      rotulo="Recursos"
      titulo="Tudo o que a loja precisa para comprar usados"
      fundo
    >
      <div className="grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
        {itens.map((i) => (
          <div key={i.titulo}>
            <Icone>{i.icone}</Icone>
            <h3 className="mt-4 font-semibold">{i.titulo}</h3>
            <p className="mt-1.5 text-zinc-600 dark:text-zinc-400">{i.texto}</p>
          </div>
        ))}
      </div>
    </Secao>
  );
}

function Economia() {
  return (
    <Secao
      id="economia"
      rotulo="Economia"
      titulo="Quanto a sua loja deixa na mesa?"
      descricao="Pequenas diferenças em cada compra somam no fim do mês. Ajuste os números para a realidade da sua loja."
    >
      <CalculadoraEconomia />
      <p className="mt-4 text-sm text-zinc-500">Simulação ilustrativa. O resultado real depende do volume e dos preços praticados pela loja.</p>
    </Secao>
  );
}

function Preco({ contato }: { contato: Contato }) {
  const incluso = [
    "Avaliações ilimitadas",
    "Toda a equipe da loja",
    "Catálogo com preços de referência",
    "Proposta em PDF para o cliente",
    "Configuração de margens e descontos",
    "Atualizações incluídas",
  ];
  return (
    <Secao id="preco" rotulo="Preço" titulo="Um plano simples, sem surpresas" fundo>
      <div className="mx-auto max-w-md rounded-3xl border-2 border-amber-400 bg-white p-8 shadow-lg shadow-amber-500/10 dark:bg-zinc-900">
        <p className="font-semibold">Plano Loja</p>
        <p className="mt-3 flex items-baseline gap-1">
          <span className="text-5xl font-bold tracking-tight">R$ 34,90</span>
          <span className="text-zinc-500">/mês</span>
        </p>
        <p className="mt-2 text-sm text-zinc-500">Por loja. Comece com um período de teste grátis.</p>
        <ul className="mt-6 space-y-3">
          {incluso.map((i) => (
            <li key={i} className="flex items-start gap-3">
              <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 flex-none text-amber-500" aria-hidden {...tracado} strokeWidth={2.5}>
                <path d="M5 12l5 5L20 7" />
              </svg>
              <span>{i}</span>
            </li>
          ))}
        </ul>
        <div className="mt-8 grid">
          <BotaoContato contato={contato}>
            {contato.externo ? "Falar no WhatsApp" : "Cadastro de novas lojas em breve"}
          </BotaoContato>
        </div>
      </div>
    </Secao>
  );
}

function Perguntas() {
  const perguntas = [
    {
      p: "Preciso instalar alguma coisa?",
      r: "Não. O Avalia Mais funciona no navegador do celular, do tablet ou do computador. Basta entrar com a sua conta.",
    },
    {
      p: "Consigo usar as minhas próprias margens e descontos?",
      r: "Sim. O administrador da loja define a margem de lucro, o custo fixo e quanto cada defeito desconta. O cálculo segue essas regras.",
    },
    {
      p: "E se um modelo não estiver no catálogo?",
      r: "A loja pode cadastrar os próprios modelos e ajustar os preços de referência dos que já existem.",
    },
    {
      p: "Os dados dos meus clientes ficam seguros?",
      r: "Cada loja enxerga apenas os próprios dados. As informações ficam em servidores no Brasil, e todo acesso de suporte é registrado.",
    },
  ];
  return (
    <Secao rotulo="Dúvidas" titulo="Perguntas frequentes">
      <div className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
        {perguntas.map((q) => (
          <details key={q.p} className="group p-5">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-semibold [&::-webkit-details-marker]:hidden">
              {q.p}
              <span aria-hidden className="text-xl text-zinc-400 transition group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 text-zinc-600 dark:text-zinc-400">{q.r}</p>
          </details>
        ))}
      </div>
    </Secao>
  );
}

function Chamada({ contato, acesso }: { contato: Contato; acesso: Acesso }) {
  return (
    <section className="px-4 pb-20">
      <div className="mx-auto max-w-5xl rounded-3xl bg-zinc-950 px-6 py-14 text-center text-white sm:px-12 dark:bg-zinc-900">
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Avaliações padronizadas a partir de hoje
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-zinc-400">
          Traga a sua loja para o Avalia Mais e compre usados com mais segurança.
        </p>
        <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
          <BotaoContato contato={contato}>Quero conhecer</BotaoContato>
          <Link
            href={acesso.href}
            className="inline-flex items-center justify-center rounded-xl border border-white/20 px-6 py-3 font-semibold hover:bg-white/10"
          >
            Já sou cliente
          </Link>
        </div>
      </div>
    </section>
  );
}

function Rodape() {
  return (
    <footer className="border-t border-zinc-200 px-4 py-8 dark:border-zinc-800">
      <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2 text-sm text-zinc-500 sm:flex-row">
        <p>
          <span className="font-semibold text-zinc-700 dark:text-zinc-300">
            Avalia <span className="text-amber-500">Mais</span>
          </span>{" "}
          · Avaliação de celulares usados
        </p>
        <p>© {new Date().getFullYear()} Avalia Mais</p>
      </div>
    </footer>
  );
}
