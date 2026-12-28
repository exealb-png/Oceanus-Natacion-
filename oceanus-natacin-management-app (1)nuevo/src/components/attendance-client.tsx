"use client";

import {
  useEffect,
  useMemo,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";

import { Flash } from "@/components/modal";
import {
  CalendarCheckIcon,
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  ClockIcon,
  ShieldCheckIcon,
  XCircleIcon,
  type IconProps,
} from "@/components/icons";
import { Avatar, btnSmall, Chip, EmptyState, IconButton, inputClass } from "@/components/ui";
import { addDaysISO, cn, formatDateLong, weekdayOfISO } from "@/lib/format";
import {
  ATTENDANCE_META,
  ATTENDANCE_STATUSES,
  planLabel,
  scheduleLabel,
  type AttendanceRecord,
  type AttendanceStatus,
  type Student,
} from "@/lib/types";

type Props = {
  students: Student[];
  date: string;
  records: AttendanceRecord[];
  today: string;
};

const STATUS_ICONS: Record<AttendanceStatus, ComponentType<IconProps>> = {
  present: CheckIcon,
  late: ClockIcon,
  absent: XCircleIcon,
  justified: ShieldCheckIcon,
};

const EMPTY_COUNTS: Record<AttendanceStatus, number> = {
  present: 0,
  late: 0,
  absent: 0,
  justified: 0,
};

function toMap(records: AttendanceRecord[]): Record<number, AttendanceStatus> {
  const map: Record<number, AttendanceStatus> = {};
  for (const record of records) map[record.studentId] = record.status;
  return map;
}

export function AttendanceClient({ students, date, records, today }: Props) {
  const router = useRouter();
  const [map, setMap] = useState<Record<number, AttendanceStatus>>(() =>
    toMap(records),
  );
  const [dateValue, setDateValue] = useState(date);
  const [scope, setScope] = useState<"scheduled" | "all">("scheduled");
  const [pendingId, setPendingId] = useState<number | null>(null);
  const [flash, setFlash] = useState<string | null>(null);

  useEffect(() => {
    setMap(toMap(records));
  }, [records]);

  useEffect(() => {
    setDateValue(date);
  }, [date]);

  const weekday = weekdayOfISO(date);

  const roster = useMemo(
    () => students.filter((student) => student.active),
    [students],
  );

  const scheduled = useMemo(
    () =>
      roster.filter(
        (student) =>
          student.scheduleDays.length === 0 ||
          student.scheduleDays.includes(weekday) ||
          Boolean(map[student.id]),
      ),
    [roster, weekday, map],
  );

  const list = scope === "scheduled" ? scheduled : roster;

  const counts = useMemo(() => {
    const totals = { ...EMPTY_COUNTS };
    for (const student of roster) {
      const status = map[student.id];
      if (status) totals[status] += 1;
    }
    return totals;
  }, [roster, map]);

  const registered =
    counts.present + counts.late + counts.absent + counts.justified;
  const missing = roster.length - registered;

  function goTo(nextDate: string) {
    if (!nextDate) return;
    router.push(`/asistencia?fecha=${nextDate}`);
  }

  async function toggle(studentId: number, status: AttendanceStatus) {
    const previous = map;
    const nextStatus = map[studentId] === status ? null : status;

    setMap((current) => {
      const copy = { ...current };
      if (nextStatus === null) delete copy[studentId];
      else copy[studentId] = nextStatus;
      return copy;
    });

    setPendingId(studentId);
    try {
      const response = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId, date, status: nextStatus }),
      });
      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        setMap(previous);
        setFlash(data?.error ?? "No se pudo guardar la asistencia.");
      }
    } catch {
      setMap(previous);
      setFlash("Sin conexión con el servidor.");
    } finally {
      setPendingId(null);
    }
  }

  return (
    <>
      <div className="animate-rise rounded-3xl border border-white/70 bg-white/85 p-4 shadow-[0_18px_50px_-32px_rgba(6,26,36,0.55)] backdrop-blur-sm sm:p-5">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
          <div className="flex items-center gap-2">
            <IconButton
              label="Día anterior"
              icon={ChevronLeftIcon}
              onClick={() => goTo(addDaysISO(date, -1))}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <p className="font-display text-base font-bold text-ocean-950 sm:text-lg">
                  {formatDateLong(date)}
                </p>
                {date === today ? (
                  <Chip className="bg-lagoon-100 text-lagoon-600 ring-lagoon-200">
                    Hoy
                  </Chip>
                ) : null}
              </div>
              <p className="text-xs text-ocean-600">
                {registered} de {roster.length} alumnos registrados
              </p>
            </div>
            <IconButton
              label="Día siguiente"
              icon={ChevronRightIcon}
              onClick={() => goTo(addDaysISO(date, 1))}
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 lg:ml-auto">
            <input
              type="date"
              value={dateValue}
              onChange={(event) => {
                setDateValue(event.target.value);
                goTo(event.target.value);
              }}
              aria-label="Elegir fecha"
              className={cn(inputClass, "w-auto py-2 text-sm font-semibold")}
            />
            {date !== today ? (
              <button
                type="button"
                className={btnSmall}
                onClick={() => {
                  setDateValue(today);
                  goTo(today);
                }}
              >
                Ir a hoy
              </button>
            ) : null}
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-2 border-t border-ocean-100 pt-4">
          {ATTENDANCE_STATUSES.map((status) => (
            <span
              key={status}
              className="inline-flex items-center gap-1.5 rounded-full bg-ocean-50 px-3 py-1.5 text-xs font-bold text-ocean-700"
            >
              <span
                className={cn("h-1.5 w-1.5 rounded-full", ATTENDANCE_META[status].dot)}
              />
              {ATTENDANCE_META[status].label}: {counts[status]}
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-ocean-50 px-3 py-1.5 text-xs font-bold text-ocean-500">
            Sin registro: {missing}
          </span>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-full bg-ocean-100/70 p-1">
          <ScopeButton
            active={scope === "scheduled"}
            onClick={() => setScope("scheduled")}
          >
            Agendados hoy ({scheduled.length})
          </ScopeButton>
          <ScopeButton active={scope === "all"} onClick={() => setScope("all")}>
            Todos ({roster.length})
          </ScopeButton>
        </div>
        <p className="text-xs text-ocean-600">
          Toca de nuevo la misma opción para quitar la marca.
        </p>
      </div>

      <div className="mt-4">
        {roster.length === 0 ? (
          <EmptyState
            icon={CalendarCheckIcon}
            title="No hay alumnos activos"
            description="Agrega alumnos en la sección Alumnos para poder tomar asistencia."
          />
        ) : list.length === 0 ? (
          <EmptyState
            icon={CalendarCheckIcon}
            title="Nadie agendado para este día"
            description="Cambia a “Todos” para registrar a cualquier alumno o asigna días de clase en su ficha."
          />
        ) : (
          <ul className="space-y-3">
            {list.map((student) => (
              <li
                key={student.id}
                className={cn(
                  "animate-rise flex flex-col gap-3 rounded-3xl border border-white/70 bg-white/90 p-4 shadow-[0_18px_50px_-34px_rgba(6,26,36,0.5)] sm:flex-row sm:items-center",
                  pendingId === student.id && "opacity-70",
                )}
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <Avatar name={student.fullName} />
                  <div className="min-w-0">
                    <p className="truncate font-display text-base font-bold text-ocean-950">
                      {student.fullName}
                    </p>
                    <p className="truncate text-xs text-ocean-600">
                      {planLabel(student)} · {scheduleLabel(student.scheduleDays)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-1.5 sm:flex sm:items-center">
                  {ATTENDANCE_STATUSES.map((status) => {
                    const active = map[student.id] === status;
                    const Icon = STATUS_ICONS[status];
                    return (
                      <button
                        key={status}
                        type="button"
                        onClick={() => toggle(student.id, status)}
                        disabled={pendingId === student.id}
                        aria-pressed={active}
                        className={cn(
                          "flex flex-col items-center justify-center gap-1 rounded-2xl px-2 py-2 text-[0.68rem] font-bold ring-1 ring-inset transition focus:outline-none focus-visible:ring-2 sm:flex-row sm:gap-1.5 sm:px-3",
                          active
                            ? ATTENDANCE_META[status].activeChip
                            : "bg-white text-ocean-500 ring-ocean-200 hover:bg-ocean-50",
                        )}
                      >
                        <Icon className="h-4 w-4" />
                        {ATTENDANCE_META[status].label}
                      </button>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Flash message={flash} onDismiss={() => setFlash(null)} />
    </>
  );
}

function ScopeButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-full px-4 py-2 text-xs font-bold transition sm:text-sm",
        active
          ? "bg-ocean-900 text-white shadow-md shadow-ocean-900/20"
          : "text-ocean-700 hover:bg-white/70",
      )}
    >
      {children}
    </button>
  );
}
