import type { Metadata, Viewport } from "next";
import { Cinzel, Plus_Jakarta_Sans, Space_Grotesk } from "next/font/google";
import { BottomNav } from "@/components/layout/BottomNav";
import { SplashScreen } from "@/components/layout/SplashScreen";
import { ServiceWorkerUpdateBanner } from "@/components/ui/ServiceWorkerUpdateBanner";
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
  metadataBase: new URL("https://aprendiendo-lairen.dev.ar"),
  applicationName: "Aprendiendo Lairen",
  title: {
    default: "Aprendiendo Lairen — Contador de Vidas y Reglas",
    template: "%s · Aprendiendo Lairen",
  },
  description:
    "Compañero de mesa para Lairen: La Historia. Contador de vidas 1v1, reloj de ronda, dado D6, catálogo de cartas y consulta instantánea del manual, glosario, reglas de torneo y sanciones. Funciona offline.",
  keywords: [
    "Lairen",
    "Aprendiendo Lairen",
    "La Historia",
    "TCG",
    "contador de vidas",
    "reglas",
    "torneo",
    "glosario",
    "juegos de cartas",
  ],
  authors: [{ name: "Manuel Caporaso", url: "https://manuelcaporaso.online" }],
  creator: "Caporaso DEV",
  manifest: "/manifest.json",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "Aprendiendo Lairen",
  },
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "es_AR",
    url: "https://aprendiendo-lairen.dev.ar",
    siteName: "Aprendiendo Lairen",
    title: "Aprendiendo Lairen — Contador de Vidas y Reglas",
    description:
      "Contador de vidas 1v1, reloj de ronda y consulta instantánea de reglas para Lairen: La Historia. Pensado para jugar en mesa, incluso sin conexión.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Aprendiendo Lairen — Contador de Vidas y Reglas",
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
        <SplashScreen />
        {children}
        <BottomNav />
        <ServiceWorkerUpdateBanner />
      </body>
    </html>
  );
}