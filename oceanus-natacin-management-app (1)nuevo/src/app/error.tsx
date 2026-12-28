"use client";

import { useEffect } from "react";

import { AlertIcon } from "@/components/icons";
import { btnPrimary, btnGhost } from "@/components/ui";

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="animate-rise mx-auto max-w-lg rounded-3xl border border-white/70 bg-white/90 p-8 text-center shadow-[0_18px_50px_-32px_rgba(6,26,36,0.55)]">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-rose-50 text-rose-500">
        <AlertIcon className="h-7 w-7" />
      </span>
      <h1 className="mt-4 font-display text-xl font-bold text-ocean-950">
        No se pudo cargar la información
      </h1>
      <p className="mt-2 text-sm text-ocean-600">
        Revisa que la base de datos esté disponible e intenta de nuevo.
      </p>
      <div className="mt-6 flex flex-col justify-center gap-2 sm:flex-row">
        <button type="button" className={btnPrimary} onClick={() => reset()}>
          Reintentar
        </button>
        <a className={btnGhost} href="/">
          Ir al inicio
        </a>
      </div>
    </div>
  );
}
