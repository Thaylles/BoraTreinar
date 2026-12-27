import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { SwRegister } from "@/components/pwa/sw-register";
import { ConnectionStatus } from "@/components/pwa/connection-status";
import { appUrl } from "@/lib/env";

/**
 * Fontes guardadas em src/fonts (os mesmos arquivos do Google Fonts): o build não depende de baixar nada.
 * Os arquivos "-ext" (acentos de outros idiomas) só são baixados pelo aparelho quando a página usa um deles;
 * por isso vêm antes na lista do globals.css, limitados pelo unicode-range.
 */
const inter = localFont({ src: "../fonts/inter-latin.woff2", variable: "--font-inter", weight: "100 900" });
const interExt = localFont({
  src: "../fonts/inter-latin-ext.woff2",
  variable: "--font-inter-ext",
  weight: "100 900",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF",
    },
  ],
});
const baloo = localFont({ src: "../fonts/baloo-2-latin.woff2", variable: "--font-baloo", weight: "600 800" });
const balooExt = localFont({
  src: "../fonts/baloo-2-latin-ext.woff2",
  variable: "--font-baloo-ext",
  weight: "600 800",
  preload: false,
  adjustFontFallback: false,
  declarations: [
    {
      prop: "unicode-range",
      value:
        "U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF",
    },
  ],
});

/** Tamanhos de tela do iPhone (largura, altura em pontos, densidade) com imagem em /public/splash. */
const SPLASH: [number, number, number][] = [
  [440, 956, 3], [430, 932, 3], [428, 926, 3], [402, 874, 3], [393, 852, 3],
  [390, 844, 3], [375, 812, 3], [414, 896, 3], [414, 896, 2], [375, 667, 2],
];

export const metadata: Metadata = {
  // Endereço completo da imagem do link (src/app/opengraph-image.png) no WhatsApp e nas redes.
  metadataBase: new URL(appUrl),
  title: {
    default: "BoraTreinar — bora treinar?",
    template: "%s · BoraTreinar",
  },
  description:
    "Registro e acompanhamento de treinos de academia para Personal e Aluno.",
  applicationName: "BoraTreinar",
  appleWebApp: {
    capable: true,
    title: "BoraTreinar",
    statusBarStyle: "default",
    // Tela de abertura do app instalado no iPhone (sem ela o iOS mostra uma tela branca)
    startupImage: SPLASH.map(([w, h, r]) => ({
      url: `/splash/${w * r}x${h * r}.png`,
      media: `(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)`,
    })),
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#009C3B" },
    { media: "(prefers-color-scheme: dark)", color: "#0b1424" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body className={`${inter.variable} ${interExt.variable} ${baloo.variable} ${balooExt.variable} antialiased`}>
        <ConnectionStatus />
        {children}
        <SwRegister />
      </body>
    </html>
  );
}
