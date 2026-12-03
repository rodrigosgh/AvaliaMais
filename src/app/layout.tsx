import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { cookies } from "next/headers";
import { Cabecalho } from "@/components/Cabecalho";
import { SomenteNoSistema } from "@/components/SomenteNoSistema";
import { COOKIE_TEMA, SCRIPT_TEMA_SISTEMA } from "@/lib/tema/constantes";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Avalia Mais",
  description:
    "Avaliação de celulares usados: condição do aparelho, depreciação e valor de compra.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#ffffff" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  // Tema escolhido pelo usuário (cookie) é aplicado já no HTML do servidor.
  const tema = (await cookies()).get(COOKIE_TEMA)?.value;

  return (
    <html
      lang="pt-BR"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased${
        tema === "escuro" ? " dark" : ""
      }`}
      suppressHydrationWarning
    >
      <head>
        {tema !== "escuro" && tema !== "claro" && (
          <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA_SISTEMA }} />
        )}
      </head>
      <body className="min-h-full flex flex-col">
        <SomenteNoSistema>
          <Cabecalho />
        </SomenteNoSistema>
        {children}
      </body>
    </html>
  );
}
