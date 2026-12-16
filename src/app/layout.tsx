import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });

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
    <html lang="pt-BR" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">{children}</body>
    </html>
  );
}
