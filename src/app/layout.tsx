import type { Metadata, Viewport } from "next";
import { Cinzel, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import { BottomNav } from "@/components/layout/BottomNav";
import "./globals.css";

const cinzel = Cinzel({
  variable: "--font-cinzel",
  subsets: ["latin"],
  weight: ["400", "600", "700", "900"],
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  applicationName: "Lairen Companion",
  title: {
    default: "Lairen Companion — Contador de Vidas y Reglas",
    template: "%s · Lairen Companion",
  },
  description:
    "Compañero de mesa para Lairen: La Historia. Contador de vidas 1v1, reloj de ronda, dado D6 y consulta instantánea del manual, glosario, reglas de torneo y sanciones. Funciona offline.",
  keywords: [
    "Lairen",
    "La Historia",
    "TCG",
    "contador de vidas",
    "reglas",
    "torneo",
    "glosario",
    "juegos de cartas",
  ],
  authors: [{ name: "Lairen Companion" }],
  creator: "Lairen Companion",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Lairen Companion",
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "es_AR",
    siteName: "Lairen Companion",
    title: "Lairen Companion — Contador de Vidas y Reglas",
    description:
      "Contador de vidas 1v1, reloj de ronda y consulta instantánea de reglas para Lairen: La Historia. Pensado para jugar en mesa, incluso sin conexión.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Lairen Companion — Contador de Vidas y Reglas",
    description:
      "Contador de vidas 1v1, reloj de ronda y consulta instantánea de reglas para Lairen: La Historia.",
  },
  icons: {
    icon: "/icons/icon.svg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#0D0F14",
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="h-full">
      <body
        className={`${cinzel.variable} ${plusJakarta.variable} ${spaceGrotesk.variable} min-h-dvh bg-obsidian font-sans text-parchment antialiased`}
      >
        {children}
        <BottomNav />
      </body>
    </html>
  );
}
