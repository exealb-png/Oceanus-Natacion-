"use client";

import { useMemo, useState, type ReactNode } from "react";

import { ConfirmDialog, Flash } from "@/components/modal";
import { StudentDialog } from "@/components/student-dialog";
import {
  PencilIcon,
  PlusIcon,
  SearchIcon,
  TrashIcon,
  UsersIcon,
} from "@/components/icons";
import {
  Avatar,
  btnPrimary,
  btnSmall,
  Chip,
  DateField,
  EmptyState,
  IconButton,
  StatusSelect,
  inputClass,
} from "@/components/ui";
import { useStudentRows } from "@/components/use-student-rows";
import { cn, dueLabel, formatMoney } from "@/lib/format";
import {
  PAYMENT_STATUSES,
  PAYMENT_STATUS_META,
  planFee,
  planLabel,
  scheduleLabel,
  type PaymentStatus,
  type Student,
} from "@/lib/types";

type Props = { students: Student[]; today: string };

export function StudentsClient({ students, today }: Props) {
  const { rows, busyId, patchStudent, removeStudent } = useStudentRows(students);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<PaymentStatus | "all">("all");
  const [showInactive, setShowInactive] = useState(false);
  const [dialog, setDialog] = useState<{ student: Student | null } | null>(null);
  const [toDelete, setToDelete] = useState<Student | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);

  const activeCount = rows.filter((student) => student.active).length;
  const weeklyCount = rows.filter(
    (student) => student.active && student.planType === "weekly",
  ).length;

  const visible = useMemo(() => {
    const term = query.trim().toLowerCase();
    return rows.filter((student) => {
      if (!showInactive && !student.active) return false;
      if (statusFilter !== "all" && student.paymentStatus !== statusFilter) {
        return false;
      }
      if (!term) return true;
      const haystack = [
        student.fullName,
        student.guardianName ?? "",
        student.phone ?? "",
        student.level ?? "",
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(term);
    });
  }, [rows, showInactive, statusFilter, query]);

  async function updateStatus(student: Student, value: PaymentStatus) {
    const error = await patchStudent(student.id, { paymentStatus: value });
    if (error) setFlash(error);
  }

  async function updateDueDate(student: Student, value: string) {
    const error = await patchStudent(student.id, { dueDate: value || null });
    if (error) setFlash(error);
  }

  async function handleDelete() {
    if (!toDelete) return;
    const name = toDelete.fullName;
    setDeleting(true);
    const error = await removeStudent(toDelete.id);
    setDeleting(false);
    setToDelete(null);
    setFlash(error ?? `${name} fue eliminado de la lista.`);
  }

  return (
    <>
      <div className="animate-rise rounded-3xl border border-white/70 bg-white/85 p-4 shadow-[0_18px_50px_-32px_rgba(6,26,36,0.55)] backdrop-blur-sm sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative min-w-0 flex-1">
            <SearchIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ocean-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por alumno, tutor o teléfono"
              aria-label="Buscar alumno"
              className={cn(inputClass, "pl-10")}
            />
          </div>

          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto">
            <FilterPill
              active={statusFilter === "all"}
              onClick={() => setStatusFilter("all")}
              className="bg-ocean-900 text-white"
            >
              Todos
            </FilterPill>
            {PAYMENT_STATUSES.map((status) => (
              <FilterPill
                key={status}
                active={statusFilter === status}
                onClick={() => setStatusFilter(status)}
                className={PAYMENT_STATUS_META[status].chip}
              >
                <span
                  className={cn(
                    "h-1.5 w-1.5 rounded-full",
                    PAYMENT_STATUS_META[status].dot,
                  )}
                />
                {PAYMENT_STATUS_META[status].label}
              </FilterPill>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setDialog({ student: null })}
            className={btnPrimary}
          >
            <PlusIcon className="h-4 w-4" />
            Nuevo alumno
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-ocean-600">
          <span className="font-semibold text-ocean-700">
            {activeCount} activos
          </span>
          <span>{weeklyCount} con plan mensual</span>
          <span>{activeCount - weeklyCount} por clase</span>
          <label className="ml-auto flex cursor-pointer items-center gap-2 font-semibold text-ocean-600">
            <input
              type="checkbox"
              checked={showInactive}
              onChange={(event) => setShowInactive(event.target.checked)}
              className="h-4 w-4 accent-ocean-600"
            />
            Ver inactivos
          </label>
        </div>
      </div>

      {rows.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={UsersIcon}
            title="Todavía no hay alumnos"
            description="Agrega a tu primer alumno con su plan, sus días de clase y su mensualidad para empezar a tomar asistencia y controlar pagos."
            action={
              <button
                type="button"
                onClick={() => setDialog({ student: null })}
                className={btnPrimary}
              >
                <PlusIcon className="h-4 w-4" />
                Agregar alumno
              </button>
            }
          />
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-6">
          <EmptyState
            icon={SearchIcon}
            title="Ningún alumno coincide"
            description="Prueba con otro nombre o cambia los filtros de estado."
            action={
              <button
                type="button"
                className={btnSmall}
                onClick={() => {
                  setQuery("");
                  setStatusFilter("all");
                  setShowInactive(true);
                }}
              >
                Limpiar filtros
              </button>
            }
          />
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {visible.map((student) => {
            const busy = busyId === student.id;
            const due = dueLabel(student.dueDate, today);
            return (
              <li
                key={student.id}
                className={cn(
                  "animate-rise rounded-3xl border bg-white/90 p-4 shadow-[0_18px_50px_-34px_rgba(6,26,36,0.5)] transition sm:p-5",
                  student.active
                    ? "border-white/70"
                    : "border-dashed border-ocean-200 bg-white/60",
                  busy && "opacity-70",
                )}
              >
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Avatar name={student.fullName} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="truncate font-display text-base font-bold text-ocean-950">
                          {student.fullName}
                        </p>
                        {!student.active ? (
                          <Chip className="bg-slate-100 text-slate-600 ring-slate-200">
                            Inactivo
                          </Chip>
                        ) : null}
                        {student.level ? (
                          <Chip className="hidden bg-ocean-50 text-ocean-600 ring-ocean-100 sm:inline-flex">
                            {student.level}
                          </Chip>
                        ) : null}
                      </div>
                      <p className="mt-1 truncate text-xs text-ocean-600">
                        {planLabel(student)} · {scheduleLabel(student.scheduleDays)}
                      </p>
                      {student.guardianName || student.phone ? (
                        <p className="mt-0.5 truncate text-xs text-ocean-500">
                          {[student.guardianName, student.phone]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex items-baseline gap-2 lg:w-36 lg:justify-end">
                    <span className="font-display text-lg font-bold text-ocean-950">
                      {formatMoney(planFee(student))}
                    </span>
                    <span className="text-[0.65rem] font-bold uppercase tracking-wider text-ocean-500">
                      {student.planType === "weekly" ? "mensual" : "clase"}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-start gap-2 lg:w-[19rem]">
                    <StatusSelect
                      value={student.paymentStatus}
                      disabled={busy}
                      onChange={(value) => updateStatus(student, value)}
                    />
                    <div className="flex flex-col gap-1">
                      <DateField
                        value={student.dueDate ?? ""}
                        disabled={busy}
                        onChange={(value) => updateDueDate(student, value)}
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
                  </div>

                  <div className="flex items-center gap-1.5 lg:justify-end">
                    <IconButton
                      label="Editar alumno"
                      icon={PencilIcon}
                      onClick={() => setDialog({ student })}
                      disabled={busy}
                    />
                    <IconButton
                      label="Borrar alumno"
                      icon={TrashIcon}
                      tone="danger"
                      onClick={() => setToDelete(student)}
                      disabled={busy}
                    />
                  </div>
                </div>

                {student.notes ? (
                  <p className="mt-3 rounded-2xl bg-ocean-50/80 px-3 py-2 text-xs text-ocean-700">
                    {student.notes}
                  </p>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      {dialog ? (
        <StudentDialog
          student={dialog.student}
          onClose={() => setDialog(null)}
          onSaved={(message) => {
            setDialog(null);
            setFlash(message);
          }}
        />
      ) : null}

      <ConfirmDialog
        open={toDelete !== null}
        title="¿Borrar alumno?"
        message={
          toDelete
            ? `Se borrará a ${toDelete.fullName} junto con su asistencia y sus pagos registrados. Esta acción no se puede deshacer.`
            : ""
        }
        confirmLabel="Sí, borrar"
        busy={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={handleDelete}
      />

      <Flash message={flash} onDismiss={() => setFlash(null)} />
    </>
  );
}

function FilterPill({
  active,
  onClick,
  children,
  className,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ring-1 ring-inset transition",
        active
          ? cn("ring-transparent shadow-sm", className ?? "bg-ocean-900 text-white")
          : "bg-white text-ocean-600 ring-ocean-200 hover:bg-ocean-50",
      )}
    >
      {children}
    </button>
  );
}
