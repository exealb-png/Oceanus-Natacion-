import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import { PwaRegister } from "@/components/install-app";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Oceanus Natación · Alumnos, asistencia y mensualidades",
    template: "%s · Oceanus Natación",
  },
  description:
    "App personal para gestionar alumnos, asistencia, pagos y vencimientos de mensualidades de Oceanus Natación.",
  applicationName: "Oceanus Natación",
  appleWebApp: {
    capable: true,
    title: "Oceanus",
    statusBarStyle: "default",
  },
  formatDetection: { telephone: false },
  icons: {
    icon: [
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: [{ url: "/apple-icon.png", sizes: "180x180", type: "image/png" }],
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 5,
  themeColor: "#0c2b39",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Manrope:wght@400..700&family=Outfit:wght@500..700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="min-h-screen font-sans antialiased">
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 -z-10 overflow-hidden"
        >
          <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-lagoon-200/50 blur-3xl" />
          <div className="absolute right-[-10rem] top-1/4 h-[28rem] w-[28rem] rounded-full bg-ocean-200/50 blur-3xl" />
          <div className="absolute bottom-[-8rem] left-1/3 h-80 w-80 rounded-full bg-lagoon-100 blur-3xl" />
        </div>

        <SiteHeader />

        <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:px-8">
          {children}
        </main>

        <footer className="pb-10 text-center text-xs text-ocean-500">
          Oceanus Natación · control personal de alumnos, asistencia y mensualidades
        </footer>

        <PwaRegister />
      </body>
    </html>
  );
}
