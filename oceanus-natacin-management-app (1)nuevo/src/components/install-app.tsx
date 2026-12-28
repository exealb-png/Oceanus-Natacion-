"use client";

import { useEffect, useState } from "react";

import { Modal } from "@/components/modal";
import {
  DownloadIcon,
  ShareIcon,
  SmartphoneIcon,
} from "@/components/icons";
import { btnGhost, btnPrimary } from "@/components/ui";
import { cn } from "@/lib/format";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
};

type Platform = "ios" | "android" | "desktop";

/** Registra el service worker que permite abrir la app sin conexión. */
export function PwaRegister() {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!("serviceWorker" in navigator)) return;
    if (window.location.protocol !== "https:" && window.location.hostname !== "localhost") {
      return;
    }

    const register = () => {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch((error) => {
        console.warn("No se pudo registrar el service worker", error);
      });
    };

    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });

    return () => window.removeEventListener("load", register);
  }, []);

  return null;
}

function detectPlatform(): Platform {
  const userAgent = navigator.userAgent;
  if (/iPhone|iPad|iPod/i.test(userAgent)) return "ios";
  if (/Android/i.test(userAgent)) return "android";
  // iPadOS 13+ se presenta como Macintosh con pantalla táctil.
  if (/Macintosh/i.test(userAgent) && navigator.maxTouchPoints > 1) return "ios";
  return "desktop";
}

function isStandalone(): boolean {
  if (typeof window === "undefined") return false;
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean })
    .standalone;
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    iosStandalone === true
  );
}

/**
 * Botón "Instalar app": usa el diálogo nativo del navegador cuando existe
 * y, si no, muestra los pasos manuales para Android, iPhone o escritorio.
 */
export function InstallApp({ tone = "light" }: { tone?: "light" | "dark" }) {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(null);
  const [open, setOpen] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [platform, setPlatform] = useState<Platform>("desktop");

  useEffect(() => {
    setPlatform(detectPlatform());
    setInstalled(isStandalone());

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
      setOpen(false);
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);

    const media = window.matchMedia("(display-mode: standalone)");
    const onDisplayChange = () => setInstalled(isStandalone());
    media.addEventListener("change", onDisplayChange);

    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
      media.removeEventListener("change", onDisplayChange);
    };
  }, []);

  if (installed) return null;

  async function handleInstall() {
    if (!deferred) return;
    await deferred.prompt();
    const choice = await deferred.userChoice.catch(() => null);
    if (choice?.outcome === "accepted") {
      setInstalled(true);
      setOpen(false);
    }
    setDeferred(null);
  }

  const steps =
    platform === "ios"
      ? [
          "Abre esta página en Safari (en iPhone no funciona desde Chrome).",
          "Toca el botón Compartir (el cuadro con la flecha hacia arriba).",
          "Elige “Agregar a pantalla de inicio” y confirma con “Agregar”.",
        ]
      : platform === "android"
        ? [
            "Abre esta página en Chrome.",
            "Toca el menú de tres puntos (⋮) arriba a la derecha.",
            "Elige “Instalar aplicación” o “Agregar a pantalla principal”.",
          ]
        : [
            "En Chrome o Edge, mira el ícono de instalar en la barra de direcciones.",
            "O abre el menú del navegador y elige “Instalar Oceanus Natación”.",
            "Se abrirá como una ventana propia, como cualquier programa.",
          ];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        title="Instalar en el teléfono"
        aria-label="Instalar app en el teléfono"
        className={cn(
          "inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-2 text-xs font-bold transition focus:outline-none focus-visible:ring-2 sm:text-sm",
          tone === "dark"
            ? "border border-white/30 bg-white/10 text-white hover:bg-white/20 focus-visible:ring-white/40"
            : "border border-ocean-200 bg-white text-ocean-700 hover:border-ocean-300 hover:bg-ocean-50 focus-visible:ring-ocean-200",
        )}
      >
        <SmartphoneIcon className="h-4 w-4" />
        <span className="hidden md:inline">Instalar app</span>
      </button>

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="Instalar Oceanus Natación"
        subtitle="Se agrega a la pantalla de inicio y se abre como una app, sin tienda de aplicaciones."
      >
        <div className="space-y-5">
          {deferred ? (
            <button
              type="button"
              onClick={handleInstall}
              className={cn(btnPrimary, "w-full")}
            >
              <DownloadIcon className="h-4 w-4" />
              Instalar ahora
            </button>
          ) : (
            <p className="rounded-2xl bg-ocean-50 px-4 py-3 text-sm text-ocean-700">
              Este navegador no ofrece el instalado automático. Sigue los pasos
              de abajo: funciona igual y el ícono queda en tu pantalla de inicio.
            </p>
          )}

          <ol className="space-y-3">
            {steps.map((step, index) => (
              <li key={step} className="flex gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ocean-900 text-xs font-bold text-white">
                  {index + 1}
                </span>
                <span className="pt-1 text-sm text-ocean-700">{step}</span>
              </li>
            ))}
          </ol>

          {platform === "ios" ? (
            <p className="flex items-start gap-2 rounded-2xl bg-lagoon-50 px-4 py-3 text-xs text-ocean-700 ring-1 ring-inset ring-lagoon-200">
              <ShareIcon className="mt-0.5 h-4 w-4 shrink-0" />
              En iPhone, el botón Compartir está en la barra inferior de Safari.
            </p>
          ) : null}

          <div className="rounded-2xl border border-ocean-100 bg-white px-4 py-3">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-ocean-500">
              Importante
            </p>
            <ul className="mt-2 space-y-1.5 text-xs text-ocean-700">
              <li>
                · No es un APK: es una app web instalable. No necesitas descargar
                nada ni desactivar la seguridad de tu teléfono.
              </li>
              <li>
                · Los alumnos y pagos viven en el servidor, así que se ven igual
                desde el celular y desde la computadora.
              </li>
              <li>
                · Instálala desde la dirección de la app (debe empezar con
                https://), no desde una captura o un archivo.
              </li>
            </ul>
          </div>

          <div className="flex justify-end">
            <button type="button" className={btnGhost} onClick={() => setOpen(false)}>
              Cerrar
            </button>
          </div>
        </div>
      </Modal>
    </>
  );
}
