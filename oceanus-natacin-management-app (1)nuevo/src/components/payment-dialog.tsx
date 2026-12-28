"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { Modal } from "@/components/modal";
import { btnGhost, btnPrimary, inputClass, labelClass } from "@/components/ui";
import { cn, formatMoney } from "@/lib/format";
import {
  PAYMENT_METHODS,
  planFee,
  type Payment,
  type Student,
} from "@/lib/types";

type Props = {
  students: Student[];
  payment: Payment | null;
  defaultStudentId?: number | null;
  today: string;
  onClose: () => void;
  onSaved: (message: string) => void;
};

export function PaymentDialog({
  students,
  payment,
  defaultStudentId = null,
  today,
  onClose,
  onSaved,
}: Props) {
  const router = useRouter();
  const initialStudentId = payment?.studentId ?? defaultStudentId ?? null;
  const initialStudent =
    initialStudentId !== null
      ? students.find((student) => student.id === initialStudentId) ?? null
      : null;

  const [studentId, setStudentId] = useState<string>(
    initialStudentId !== null ? String(initialStudentId) : "",
  );
  const [amount, setAmount] = useState<string>(
    payment
      ? String(payment.amount)
      : initialStudent && planFee(initialStudent) > 0
        ? String(planFee(initialStudent))
        : "",
  );
  const [paidAt, setPaidAt] = useState(payment?.paidAt ?? today);
  const [method, setMethod] = useState(payment?.method ?? "Efectivo");
  const [note, setNote] = useState(payment?.note ?? "");
  const [markAsPaid, setMarkAsPaid] = useState(true);
  const [renewDueDate, setRenewDueDate] = useState(
    initialStudent ? initialStudent.planType === "weekly" : true,
  );
  const [amountTouched, setAmountTouched] = useState(payment !== null);
  const [renewTouched, setRenewTouched] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const editId = payment?.id ?? null;
  const isEdit = editId !== null;
  const selectable = students.filter(
    (student) => student.active || student.id === initialStudentId,
  );

  function handleStudentChange(value: string) {
    setStudentId(value);
    const student = students.find((item) => item.id === Number(value)) ?? null;
    if (!amountTouched && student && planFee(student) > 0) {
      setAmount(String(planFee(student)));
    }
    if (!renewTouched) {
      setRenewDueDate(student ? student.planType === "weekly" : true);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;

    const parsedAmount = Number(amount);
    if (!isEdit && !studentId) {
      setError("Selecciona un alumno.");
      return;
    }
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Escribe un monto mayor a 0.");
      return;
    }
    if (!paidAt) {
      setError("Elige la fecha del pago.");
      return;
    }

    setError(null);
    setSaving(true);

    const payload = isEdit
      ? {
          amount: parsedAmount,
          paidAt,
          method: method.trim() || null,
          note: note.trim() || null,
        }
      : {
          studentId: Number(studentId),
          amount: parsedAmount,
          paidAt,
          method: method.trim() || null,
          note: note.trim() || null,
          markAsPaid,
          renewDueDate,
        };

    try {
      const response = await fetch(
        editId !== null ? `/api/payments/${editId}` : "/api/payments",
        {
          method: editId !== null ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        },
      );
      const data = (await response.json().catch(() => null)) as
        | { error?: string }
        | null;

      if (!response.ok) {
        setError(data?.error ?? "No se pudo guardar el pago.");
        setSaving(false);
        return;
      }

      router.refresh();
      onSaved(isEdit ? "Pago actualizado." : "Pago registrado.");
    } catch {
      setError("Sin conexión con el servidor.");
      setSaving(false);
    }
  }

  return (
    <Modal
      open
      onClose={onClose}
      title={isEdit ? "Editar pago" : "Registrar pago"}
      subtitle={
        isEdit
          ? "Corrige el monto, la fecha o la nota del pago."
          : "Registra lo que pagó el alumno y actualiza su mensualidad."
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div>
          <label className={labelClass} htmlFor="payment-student">
            Alumno
          </label>
          <select
            id="payment-student"
            value={studentId}
            disabled={isEdit}
            onChange={(event) => handleStudentChange(event.target.value)}
            className={inputClass}
            required
          >
            <option value="">Selecciona un alumno…</option>
            {selectable.map((student) => (
              <option key={student.id} value={String(student.id)}>
                {student.fullName}
              </option>
            ))}
          </select>
          {isEdit ? (
            <p className="mt-1.5 text-xs text-ocean-500">
              El alumno no se puede cambiar en un pago existente.
            </p>
          ) : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="payment-amount">
              Monto
            </label>
            <input
              id="payment-amount"
              value={amount}
              onChange={(event) => {
                setAmount(event.target.value);
                setAmountTouched(true);
              }}
              className={inputClass}
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              placeholder="1200"
              required
            />
          </div>
          <div>
            <label className={labelClass} htmlFor="payment-date">
              Fecha del pago
            </label>
            <input
              id="payment-date"
              type="date"
              value={paidAt}
              onChange={(event) => setPaidAt(event.target.value)}
              className={inputClass}
              required
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="payment-method">
              Método
            </label>
            <select
              id="payment-method"
              value={method}
              onChange={(event) => setMethod(event.target.value)}
              className={inputClass}
            >
              {PAYMENT_METHODS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass} htmlFor="payment-note">
              Nota (opcional)
            </label>
            <input
              id="payment-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              className={inputClass}
              maxLength={300}
              placeholder="Ej. mensualidad de marzo"
            />
          </div>
        </div>

        {!isEdit ? (
          <div className="space-y-2 rounded-2xl border border-ocean-100 bg-ocean-50/60 p-4">
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={markAsPaid}
                onChange={(event) => setMarkAsPaid(event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-ocean-600"
              />
              <span>
                <span className="block text-sm font-bold text-ocean-800">
                  Marcar el mensual como pagado
                </span>
                <span className="block text-xs text-ocean-600">
                  El alumno queda como “Pagado” en su ficha.
                </span>
              </span>
            </label>
            <label className="flex cursor-pointer items-start gap-3">
              <input
                type="checkbox"
                checked={renewDueDate}
                onChange={(event) => {
                  setRenewDueDate(event.target.checked);
                  setRenewTouched(true);
                }}
                className="mt-0.5 h-4 w-4 accent-ocean-600"
              />
              <span>
                <span className="block text-sm font-bold text-ocean-800">
                  Recorrer la fecha de vencimiento (+1 mes)
                </span>
                <span className="block text-xs text-ocean-600">
                  Suma un mes a su vencimiento actual (o a la fecha de pago si
                  estaba vacío).
                </span>
              </span>
            </label>
          </div>
        ) : null}

        {error ? (
          <p
            className={cn(
              "rounded-2xl bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700 ring-1 ring-inset ring-rose-200",
            )}
          >
            {error}
          </p>
        ) : null}

        <div className="sticky bottom-0 -mx-5 -mb-5 flex flex-col-reverse gap-2 border-t border-ocean-100 bg-white/95 px-5 py-4 backdrop-blur sm:-mx-6 sm:-mb-6 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="hidden text-xs text-ocean-500 sm:block">
            {amount && Number(amount) > 0 ? formatMoney(Number(amount)) : ""}
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <button
              type="button"
              className={btnGhost}
              onClick={onClose}
              disabled={saving}
            >
              Cancelar
            </button>
            <button type="submit" className={btnPrimary} disabled={saving}>
              {saving
                ? "Guardando…"
                : isEdit
                  ? "Guardar cambios"
                  : "Registrar pago"}
            </button>
          </div>
        </div>
      </form>
    </Modal>
  );
}
