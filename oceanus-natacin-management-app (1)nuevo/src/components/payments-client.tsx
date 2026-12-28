"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";

import { ConfirmDialog, Flash } from "@/components/modal";
import { PaymentDialog } from "@/components/payment-dialog";
import {
  AlertIcon,
  MoneyIcon,
  PencilIcon,
  PlusIcon,
  TrashIcon,
} from "@/components/icons";
import {
  Avatar,
  btnPrimary,
  btnSmall,
  Card,
  CardHeader,
  DateField,
  EmptyState,
  IconButton,
  StatCard,
  StatusSelect,
} from "@/components/ui";
import { useStudentRows } from "@/components/use-student-rows";
import {
  cn,
  dueLabel,
  formatDateMedium,
  formatMoney,
  monthLabel,
} from "@/lib/format";
import {
  planFee,
  planLabel,
  type Payment,
  type PaymentStatus,
  type Student,
} from "@/lib/types";

type Props = { students: Student[]; payments: Payment[]; today: string };

const PRIORITY: Record<PaymentStatus, number> = {
  owing: 0,
  pending: 1,
  paid: 2,
};

export function PaymentsClient({ students, payments, today }: Props) {
  const router = useRouter();
  const { rows, busyId, patchStudent } = useStudentRows(students);
  const [history, setHistory] = useState<Payment[]>(payments);
  const [dialog, setDialog] = useState<{
    payment: Payment | null;
    studentId: number | null;
  } | null>(null);
  const [toDelete, setToDelete] = useState<Payment | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);

  useEffect(() => {
    setHistory(payments);
  }, [payments]);

  const month = today.slice(0, 7);

  const activeStudents = useMemo(
    () => rows.filter((student) => student.active),
    [rows],
  );

  const sortedStudents = useMemo(
    () =>
      activeStudents
        .slice()
        .sort((a, b) => {
          const priority = PRIORITY[a.paymentStatus] - PRIORITY[b.paymentStatus];
          if (priority !== 0) return priority;
          const dueA = a.dueDate ?? "9999-12-31";
          const dueB = b.dueDate ?? "9999-12-31";
          if (dueA !== dueB) return dueA < dueB ? -1 : 1;
          return a.fullName.localeCompare(b.fullName, "es");
        }),
    [activeStudents],
  );

  const monthPayments = useMemo(
    () => history.filter((payment) => payment.paidAt.startsWith(month)),
    [history, month],
  );

  const collected = monthPayments.reduce((sum, payment) => sum + payment.amount, 0);
  const openStudents = activeStudents.filter(
    (student) => student.paymentStatus !== "paid",
  );
  const receivable = openStudents.reduce(
    (sum, student) => sum + planFee(student),
    0,
  );
  const owingCount = activeStudents.filter(
    (student) => student.paymentStatus === "owing",
  ).length;

  async function updateStudent(
    student: Student,
    changes: Partial<Student>,
  ) {
    const error = await patchStudent(student.id, changes);
    if (error) setFlash(error);
  }

  async function handleDeletePayment() {
    if (!toDelete) return;
    const target = toDelete;
    const previous = history;
    setDeleting(true);
    setHistory((current) => current.filter((payment) => payment.id !== target.id));
    try {
      const response = await fetch(`/api/payments/${target.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        setHistory(previous);
        setFlash(data?.error ?? "No se pudo borrar el pago.");
      } else {
        router.refresh();
        setFlash("Pago eliminado del historial.");
      }
    } catch {
      setHistory(previous);
      setFlash("Sin conexión con el servidor.");
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  }

  return (
    <>
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label={`Cobrado en ${monthLabel(today)}`}
          value={formatMoney(collected)}
          hint={`${monthPayments.length} ${monthPayments.length === 1 ? "pago registrado" : "pagos registrados"}`}
          icon={MoneyIcon}
          tone="emerald"
        />
        <StatCard
          label="Por cobrar"
          value={formatMoney(receivable)}
          hint={`${openStudents.length} ${openStudents.length === 1 ? "alumno" : "alumnos"} con mensualidad abierta`}
          icon={AlertIcon}
          tone="amber"
        />
        <StatCard
          label="Alumnos con adeudo"
          value={String(owingCount)}
          hint="Marcados como “Debe” en su ficha"
          icon={AlertIcon}
          tone="rose"
        />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-5">
        <Card className="animate-rise lg:col-span-3">
          <CardHeader
            title="Mensualidades por alumno"
            subtitle="Cambia el estado o el vencimiento directamente aquí."
            icon={MoneyIcon}
            action={
              <button
                type="button"
                className={btnPrimary}
                onClick={() => setDialog({ payment: null, studentId: null })}
              >
                <PlusIcon className="h-4 w-4" />
                <span className="hidden sm:inline">Registrar pago</span>
                <span className="sm:hidden">Pago</span>
              </button>
            }
          />

          {sortedStudents.length === 0 ? (
            <EmptyState
              icon={MoneyIcon}
              title="Sin alumnos activos"
              description="Agrega alumnos para llevar el control de sus mensualidades."
            />
          ) : (
            <ul className="space-y-2.5">
              {sortedStudents.map((student) => {
                const busy = busyId === student.id;
                const due = dueLabel(student.dueDate, today);
                return (
                  <li
                    key={student.id}
                    className={cn(
                      "rounded-2xl border border-ocean-100 bg-white p-3 transition",
                      busy && "opacity-70",
                    )}
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                      <div className="flex min-w-0 flex-1 items-center gap-3">
                        <Avatar
                          name={student.fullName}
                          className="h-9 w-9 rounded-xl text-xs"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ocean-950">
                            {student.fullName}
                          </p>
                          <p className="truncate text-xs text-ocean-600">
                            {planLabel(student)} · {formatMoney(planFee(student))}
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <StatusSelect
                          value={student.paymentStatus}
                          disabled={busy}
                          onChange={(value) =>
                            updateStudent(student, { paymentStatus: value })
                          }
                        />
                        <div className="flex flex-col gap-0.5">
                          <DateField
                            value={student.dueDate ?? ""}
                            disabled={busy}
                            onChange={(value) =>
                              updateStudent(student, { dueDate: value || null })
                            }
                          />
                          <span
                            className={cn(
                              "text-[0.65rem] font-semibold",
                              due.tone === "overdue"
                                ? "text-rose-600"
                                : due.tone === "soon"
                                  ? "text-amber-600"
                                  : "text-ocean-500",
                            )}
                          >
                            {due.text}
                          </span>
                        </div>
                        <button
                          type="button"
                          className={btnSmall}
                          disabled={busy}
                          onClick={() =>
                            setDialog({ payment: null, studentId: student.id })
                          }
                        >
                          <MoneyIcon className="h-3.5 w-3.5" />
                          Pagar
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="animate-rise lg:col-span-2">
          <CardHeader
            title="Historial de pagos"
            subtitle="Los últimos pagos registrados."
            icon={PencilIcon}
          />

          {history.length === 0 ? (
            <EmptyState
              icon={MoneyIcon}
              title="Aún no hay pagos"
              description="Cuando registres un pago aparecerá aquí y podrás editarlo o borrarlo."
            />
          ) : (
            <ul className="space-y-2.5">
              {history.map((payment) => (
                <li
                  key={payment.id}
                  className="rounded-2xl border border-ocean-100 bg-white p-3"
                >
                  <div className="flex items-start gap-3">
                    <Avatar
                      name={payment.studentName}
                      className="h-9 w-9 rounded-xl text-xs"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate text-sm font-bold text-ocean-950">
                          {payment.studentName}
                        </p>
                        <p className="shrink-0 font-display text-base font-bold text-emerald-600">
                          {formatMoney(payment.amount)}
                        </p>
                      </div>
                      <p className="mt-0.5 text-xs text-ocean-600">
                        {formatDateMedium(payment.paidAt)}
                        {payment.method ? ` · ${payment.method}` : ""}
                      </p>
                      {payment.note ? (
                        <p className="mt-1 text-xs text-ocean-500">{payment.note}</p>
                      ) : null}
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <IconButton
                        label="Editar pago"
                        icon={PencilIcon}
                        onClick={() =>
                          setDialog({ payment, studentId: payment.studentId })
                        }
                      />
                      <IconButton
                        label="Borrar pago"
                        icon={TrashIcon}
                        tone="danger"
                        onClick={() => setToDelete(payment)}
                      />
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      {dialog ? (
        <PaymentDialog
          students={rows}
          payment={dialog.payment}
          defaultStudentId={dialog.studentId}
          today={today}
          onClose={() => setDialog(null)}
          onSaved={(message) => {
            setDialog(null);
            setFlash(message);
          }}
        />
      ) : null}

      <ConfirmDialog
        open={toDelete !== null}
        title="¿Borrar pago?"
        message={
          toDelete
            ? `Se borrará el pago de ${formatMoney(toDelete.amount)} de ${toDelete.studentName} (${formatDateMedium(toDelete.paidAt)}). Esta acción no se puede deshacer.`
            : ""
        }
        confirmLabel="Sí, borrar"
        busy={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={handleDeletePayment}
      />

      <Flash message={flash} onDismiss={() => setFlash(null)} />
    </>
  );
}
