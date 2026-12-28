"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import type { Student } from "@/lib/types";

type Amount = ReturnType<typeof setTimeout>;

/**
 * Mantiene una copia local de los alumnos para que los cambios en línea
 * (estado del mensual, fecha de vencimiento, borrado) se vean al instante y
 * luego se sincronicen con el servidor.
 */
export function useStudentRows(initial: Student[]) {
  const router = useRouter();
  const [rows, setRows] = useState<Student[]>(initial);
  const [busyId, setBusyId] = useState<number | null>(null);
  const rowsRef = useRef<Student[]>(initial);

  useEffect(() => {
    rowsRef.current = initial;
    setRows(initial);
  }, [initial]);

  const commit = useCallback((next: Student[]) => {
    rowsRef.current = next;
    setRows(next);
  }, []);

  const patchStudent = useCallback(
    async (id: number, changes: Partial<Student>): Promise<string | null> => {
      const previous = rowsRef.current;
      commit(previous.map((s) => (s.id === id ? { ...s, ...changes } : s)));
      setBusyId(id);
      try {
        const response = await fetch(`/api/students/${id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(changes),
        });
        if (!response.ok) {
          const data = (await response.json().catch(() => null)) as
            | { error?: string }
            | null;
          commit(previous);
          return data?.error ?? "No se pudo actualizar al alumno.";
        }
        router.refresh();
        return null;
      } catch {
        commit(previous);
        return "Sin conexión con el servidor.";
      } finally {
        setBusyId(null);
      }
    },
    [commit, router],
  );

  const removeStudent = useCallback(
    async (id: number): Promise<string | null> => {
      const previous = rowsRef.current;
      commit(previous.filter((s) => s.id !== id));
      try {
        const response = await fetch(`/api/students/${id}`, { method: "DELETE" });
        if (!response.ok) {
          const data = (await response.json().catch(() => null)) as
            | { error?: string }
            | null;
          commit(previous);
          return data?.error ?? "No se pudo borrar al alumno.";
        }
        router.refresh();
        return null;
      } catch {
        commit(previous);
        return "Sin conexión con el servidor.";
      }
    },
    [commit, router],
  );

  return { rows, busyId, patchStudent, removeStudent };
}
