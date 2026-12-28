"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { cn } from "@/lib/format";
import {
  DAYS_PER_WEEK_OPTIONS,
  LEVEL_OPTIONS,
  PAYMENT_STATUSES,
  PAYMENT_STATUS_META,
  WEEK_DAYS,
  type PaymentStatus,
  type PlanType,
  type Student,
} from "@/lib/types";
import { Modal } from "@/components/modal";
import { btnGhost, btnPrimary, inputClass, labelClass } from "@/components/ui";

type Props = {
  student: Student | null;
  onClose: () => void;
  onSaved: (message: string) => void;
};

export function StudentDialog({ student, onClose, onSaved }: Props) {
  const router = useRouter();
  const [fullName, setFullName] = useState(student?.fullName ?? "");
  const [guardianName, setGuardianName] = useState(student?.guardianName ?? "");
  const [phone, setPhone] = useState(student?.phone ?? "");
  const [level, setLevel] = useState(student?.level ?? "");
  const [planType, setPlanType] = useState<PlanType>(student?.planType ?? "weekly");
  const [daysPerWeek, setDaysPerWeek] = useState(
    String(student?.daysPerWeek ?? 3),
  );
  const [scheduleDays, setScheduleDays] = useState<number[]>(
    student?.scheduleDays ?? [],
  );
  const [monthlyFee, setMonthlyFee] = useState(
    student && student.monthlyFee > 0 ? String(student.monthlyFee) : "",
  );
  const [perClassFee, setPerClassFee] = useState(
    student && student.perClassFee > 0 ? String(student.perClassFee) : "",
  );
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(
    student?.paymentStatus ?? "pending",
  );
  const [dueDate, setDueDate] = useState(student?.dueDate ?? "");
  const [notes, setNotes] = useState(student?.notes ?? "");
  const [active, setActive] = useState(student?.active ?? true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isWeekly = planType === "weekly";

  function toggleDay(day: number) {
    setScheduleDays((current) =>
      current.includes(day)
        ? current.filter((value) => value !== day)
        : [...current, day],
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const name = fullName.trim();
    if (!name) {
      setError("Escribe el nombre del alumno.");
      return;
    }

    setError(null);
    setSaving(true);

    const payload = {
      fullName: name,
      guardianName: guardianName.trim() || null,
      phone: phone.trim() || null,
      level: level.trim() || null,
      planType,
      daysPerWeek: isWeekly ? Number(daysPerWeek) : null,
      scheduleDays,
      monthlyFee: Number(monthlyFee || 0),
      perClassFee: Number(perClassFee || 0),
      paymentStatus,
      dueDate: dueDate || null,
      notes: notes.trim() || null,
      active,
    };

    try {
      const response = await fetch(
        student ? `/api/students/${student.id}` : "/api/students",
        {
          method: student ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;

      if (!response.ok) {
        setError(data?.error ?? "No se pudo guardar al alumno.");
        setSaving(false);
        return;
      }

      router.refresh();
      onSaved(
        student
          ? "Cambios guardados."
          : `${name} se agregó a la lista de alumnos.`,
      );
    } catch {
      setError("Sin conexión con el servidor.");
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={student ? "Editar alumno" : "Nuevo alumno"}
      subtitle={
        student
          ? "Cambia cualquier dato: plan, días, mensualidad o vencimiento."
          : "Registra al alumno, su plan y cuándo vence su mensualidad."
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className={labelClass} htmlFor="student-name">
            Nombre completo *
          </label>
          <input
            id="student-name"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            className={inputClass}
            placeholder="Ej. Ana Sofía Ramírez"
            autoFocus
            maxLength={120}
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="student-guardian">
              Tutor o contacto
            </label>
            <input
              id="student-guardian"
              value={guardianName}
              onChange={(event) => setGuardianName(event.target.value)}
              className={inputClass}
              placeholder="Ej. Mariana Ramírez"
              maxLength={120}
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="student-phone">
              Teléfono
            </label>
            <input
              id="student-phone"
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              className={inputClass}
              placeholder="Ej. 55 1234 5678"
              inputMode="tel"
              maxLength={40}
            />
          </div>
        </div>

        <div>
          <label className={labelClass} htmlFor="student-level">
            Nivel o grupo
          </label>
          <input
            id="student-level"
            list="oceanus-levels"
            value={level}
            onChange={(event) => setLevel(event.target.value)}
            className={inputClass}
            placeholder="Principiante, Intermedio, Competitivo…"
            maxLength={60}
          />
          <datalist id="oceanus-levels">
            {LEVEL_OPTIONS.map((option) => (
              <option key={option} value={option} />
            ))}
          </datalist>
        </div>

        <div>
          <span className={labelClass}>Tipo de plan</span>
          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setPlanType("weekly")}
              className={cn(
                "rounded-2xl border p-3 text-left transition",
                isWeekly
                  ? "border-ocean-400 bg-ocean-50 ring-2 ring-ocean-200"
                  : "border-ocean-100 bg-white hover:border-ocean-200",
              )}
            >
              <span className="block text-sm font-bold text-ocean-900">Mensual</span>
              <span className="mt-0.5 block text-xs text-ocean-600">
                De 2 a 6 veces por semana
              </span>
            </button>
            <button
              type="button"
              onClick={() => setPlanType("per_class")}
              className={cn(
                "rounded-2xl border p-3 text-left transition",
                !isWeekly
                  ? "border-lagoon-400 bg-lagoon-50 ring-2 ring-lagoon-200"
                  : "border-ocean-100 bg-white hover:border-ocean-200",
              )}
            >
              <span className="block text-sm font-bold text-ocean-900">Por clase</span>
              <span className="mt-0.5 block text-xs text-ocean-600">
                Paga solo las clases a las que viene
              </span>
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {isWeekly ? (
            <div>
              <label className={labelClass} htmlFor="student-days">
                Veces por semana
              </label>
              <select
                id="student-days"
                value={daysPerWeek}
                onChange={(event) => setDaysPerWeek(event.target.value)}
                className={inputClass}
              >
                {DAYS_PER_WEEK_OPTIONS.map((option) => (
                  <option key={option} value={String(option)}>
                    {option} veces por semana
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div>
              <label className={labelClass} htmlFor="student-per-class">
                Costo por clase
              </label>
              <input
                id="student-per-class"
                value={perClassFee}
                onChange={(event) => setPerClassFee(event.target.value)}
                className={inputClass}
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                placeholder="150"
              />
            </div>
          )}

          {isWeekly ? (
            <div>
              <label className={labelClass} htmlFor="student-monthly">
                Mensualidad
              </label>
              <input
                id="student-monthly"
                value={monthlyFee}
                onChange={(event) => setMonthlyFee(event.target.value)}
                className={inputClass}
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                placeholder="1200"
              />
            </div>
          ) : (
            <div>
              <label className={labelClass} htmlFor="student-monthly-optional">
                Mensualidad (opcional)
              </label>
              <input
                id="student-monthly-optional"
                value={monthlyFee}
                onChange={(event) => setMonthlyFee(event.target.value)}
                className={inputClass}
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                placeholder="0"
              />
            </div>
          )}
        </div>

        <div>
          <span className={labelClass}>Días de clase</span>
          <div className="flex flex-wrap gap-1.5">
            {WEEK_DAYS.map((day) => {
              const selected = scheduleDays.includes(day.value);
              return (
                <button
                  key={day.value}
                  type="button"
                  onClick={() => toggleDay(day.value)}
                  aria-pressed={selected}
                  title={day.name}
                  className={cn(
                    "h-11 w-11 rounded-2xl border text-sm font-bold transition",
                    selected
                      ? "border-ocean-500 bg-ocean-600 text-white shadow-md shadow-ocean-500/25"
                      : "border-ocean-100 bg-white text-ocean-500 hover:border-ocean-200 hover:bg-ocean-50",
                  )}
                >
                  {day.label}
                </button>
              );
            })}
          </div>
          <p className="mt-2 text-xs text-ocean-600">
            Sirve para saber quién viene cada día al tomar asistencia.
          </p>
        </div>

        <div className="rounded-2xl border border-ocean-100 bg-ocean-50/60 p-4">
          <span className={labelClass}>Mensualidad</span>
          <div className="mt-1 grid gap-2 sm:grid-cols-[1fr_auto] sm:items-center">
            <div className="flex flex-wrap gap-1.5">
              {PAYMENT_STATUSES.map((status) => {
                const meta = PAYMENT_STATUS_META[status];
                const selected = paymentStatus === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setPaymentStatus(status)}
                    aria-pressed={selected}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold ring-1 ring-inset transition",
                      selected
                        ? meta.chip
                        : "bg-white text-ocean-500 ring-ocean-200 hover:bg-ocean-50",
                    )}
                  >
                    <span className={cn("h-1.5 w-1.5 rounded-full", meta.dot)} />
                    {meta.label}
                  </button>
                );
              })}
            </div>
            <div>
              <label className="sr-only" htmlFor="student-due">
                Fecha de vencimiento
              </label>
              <input
                id="student-due"
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.target.value)}
                className={cn(inputClass, "py-2")}
              />
            </div>
          </div>
          <p className="mt-2 text-xs text-ocean-600">
            Fecha en la que se vence el mensual. Déjala vacía si el alumno no
            tiene mensualidad.
          </p>
        </div>

        <div>
          <label className={labelClass} htmlFor="student-notes">
            Notas
          </label>
          <textarea
            id="student-notes"
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={2}
            maxLength={600}
            className={cn(inputClass, "resize-y")}
            placeholder="Ej. paga la primera semana de cada mes, entra a las 17:00…"
          />
        </div>

        <label className="flex items-center gap-3 rounded-2xl border border-ocean-100 bg-white px-4 py-3">
          <input
            type="checkbox"
            checked={active}
            onChange={(event) => setActive(event.target.checked)}
            className="h-4 w-4 accent-ocean-600"
          />
          <span className="text-sm font-semibold text-ocean-800">
            Alumno activo
          </span>
          <span className="ml-auto hidden text-xs text-ocean-600 sm:block">
            Los inactivos no aparecen al tomar asistencia
          </span>
        </label>

        {error ? (
          <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 ring-1 ring-inset ring-rose-200">
            {error}
          </p>
        ) : null}

        <div className="sticky bottom-0 -mx-5 -mb-5 flex flex-col-reverse gap-2 border-t border-ocean-100 bg-white/95 px-5 py-4 backdrop-blur sm:-mx-6 sm:-mb-6 sm:flex-row sm:justify-end sm:px-6">
          <button type="button" className={btnGhost} onClick={onClose} disabled={saving}>
            Cancelar
          </button>
          <button type="submit" className={btnPrimary} disabled={saving}>
            {saving
              ? "Guardando…"
              : student
                ? "Guardar cambios"
                : "Agregar alumno"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
