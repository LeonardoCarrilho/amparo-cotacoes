import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Public_Sans } from "next/font/google";
import "./globals.css";

// Título: Bricolage Grotesque, de traço quente e humano (o "amparo"), usada só nos títulos e valores.
// Texto: Public Sans, clara em telas pequenas e com algarismos de largura fixa.
const fonteTitulo = Bricolage_Grotesque({ variable: "--fonte-titulo", subsets: ["latin"] });
const fonteTexto = Public_Sans({ variable: "--fonte-texto", subsets: ["latin"] });

const urlDoSite = process.env.NEXT_PUBLIC_URL_DO_SITE ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(urlDoSite),
  title: { default: "Amparo — Cotações de proteção veicular", template: "%s · Amparo" },
  description: "Sistema de cotações da Amparo Proteção Veicular: do cliente à proposta em minutos.",
  applicationName: "Amparo",
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Amparo Proteção Veicular",
    title: "Amparo — Cotações de proteção veicular",
    description: "Do cliente à proposta em minutos.",
  },
};

export const viewport: Viewport = { themeColor: "#0e4a5a" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${fonteTitulo.variable} ${fonteTexto.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
