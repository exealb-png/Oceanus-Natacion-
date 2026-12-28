import Image from "next/image";
import Link from "next/link";

import {
  AlertIcon,
  CalendarCheckIcon,
  DropletIcon,
  MoneyIcon,
  ShieldCheckIcon,
  UsersIcon,
} from "@/components/icons";
import {
  Avatar,
  Card,
  CardHeader,
  Chip,
  StatCard,
  StatusChip,
  btnSmall,
} from "@/components/ui";
import {
  cn,
  diffDays,
  dueLabel,
  formatDateLong,
  formatDateMedium,
  formatMoney,
  monthLabel,
  todayISO,
  toISO,
  weekdayOfISO,
} from "@/lib/format";
import { listAttendanceForDate, listPaymentsBetween, listStudents } from "@/lib/queries";
import {
  ATTENDANCE_META,
  PAYMENT_STATUSES,
  PAYMENT_STATUS_META,
  planFee,
  planLabel,
  scheduleLabel,
} from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const today = todayISO();
  const month = today.slice(0, 7);
  const [year, monthNumber] = today.split("-").map(Number);
  const monthStart = `${month}-01`;
  const monthEnd = toISO(new Date(year, monthNumber, 0));

  const [students, attendanceToday, monthPayments] = await Promise.all([
    listStudents(),
    listAttendanceForDate(today),
    listPaymentsBetween(monthStart, monthEnd),
  ]);

  const activeStudents = students.filter((student) => student.active);
  const weeklyCount = activeStudents.filter(
    (student) => student.planType === "weekly",
  ).length;
  const perClassCount = activeStudents.length - weeklyCount;

  const attendanceMap = new Map(
    attendanceToday.map((record) => [record.studentId, record.status]),
  );
  const weekday = weekdayOfISO(today);
  const todayList = activeStudents.filter(
    (student) =>
      student.scheduleDays.length === 0 ||
      student.scheduleDays.includes(weekday) ||
      attendanceMap.has(student.id),
  );
  const presentCount = attendanceToday.filter(
    (record) => record.status === "present" || record.status === "late",
  ).length;
  const absentCount = attendanceToday.filter(
    (record) => record.status === "absent",
  ).length;

  const collected = monthPayments.reduce((sum, payment) => sum + payment.amount, 0);
  const openStudents = activeStudents.filter(
    (student) => student.paymentStatus !== "paid",
  );
  const receivable = openStudents.reduce(
    (sum, student) => sum + planFee(student),
    0,
  );

  const upcoming = activeStudents
    .filter((student) => student.dueDate !== null)
    .filter((student) => {
      const days = diffDays(today, student.dueDate as string);
      return days <= 14;
    })
    .sort((a, b) => (a.dueDate as string).localeCompare(b.dueDate as string))
    .slice(0, 5);

  return (
    <>
      <section className="animate-rise relative overflow-hidden rounded-[2rem] bg-ocean-900 text-white shadow-2xl shadow-ocean-900/20">
        <Image
          src="/images/pool-hero.jpg"
          alt=""
          fill
          sizes="100vw"
          className="object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-ocean-950 via-ocean-950/90 to-ocean-900/40" />
        <div className="relative px-6 py-10 sm:px-10 sm:py-14">
          <Chip className="bg-white/10 text-lagoon-100 ring-white/20">
            <DropletIcon className="h-3.5 w-3.5" />
            {formatDateLong(today)}
          </Chip>
          <h1 className="mt-4 max-w-2xl font-display text-3xl font-bold leading-tight sm:text-4xl lg:text-[2.75rem]">
            Oceanus Natación,{" "}
            <span className="text-lagoon-300">todo bajo control</span>
          </h1>
          <p className="mt-3 max-w-xl text-sm text-ocean-100 sm:text-base">
            Alumnos, asistencia del día, mensualidades y vencimientos en un solo
            lugar. Cada dato se puede editar cuando lo necesites.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link
              href="/alumnos"
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-ocean-900 shadow-lg transition hover:bg-lagoon-50"
            >
              <UsersIcon className="h-4 w-4" />
              Gestionar alumnos
            </Link>
            <Link
              href="/asistencia"
              className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-bold text-white backdrop-blur transition hover:bg-white/20"
            >
              <CalendarCheckIcon className="h-4 w-4" />
              Tomar asistencia
            </Link>
          </div>
        </div>
      </section>

      <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Alumnos activos"
          value={String(activeStudents.length)}
          hint={`${weeklyCount} mensuales · ${perClassCount} por clase`}
          icon={UsersIcon}
          tone="ocean"
        />
        <StatCard
          label="Asistencia de hoy"
          value={`${presentCount}/${activeStudents.length}`}
          hint={`${presentCount} presentes · ${absentCount} faltas`}
          icon={CalendarCheckIcon}
          tone="lagoon"
        />
        <StatCard
          label={`Cobrado en ${monthLabel(today)}`}
          value={formatMoney(collected)}
          hint={`${monthPayments.length} ${monthPayments.length === 1 ? "pago" : "pagos"} registrados`}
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
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-5">
        <Card className="animate-rise lg:col-span-3">
          <CardHeader
            title="Asistencia de hoy"
            subtitle={`${todayList.length} alumnos agendados para hoy`}
            icon={CalendarCheckIcon}
            action={
              <Link href="/asistencia" className={btnSmall}>
                Tomar asistencia
              </Link>
            }
          />
          {todayList.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-ocean-200 px-4 py-6 text-center text-sm text-ocean-600">
              No hay alumnos agendados para hoy. Agrega sus días de clase en su
              ficha para verlos aquí.
            </p>
          ) : (
            <ul className="space-y-2">
              {todayList.map((student) => {
                const status = attendanceMap.get(student.id);
                return (
                  <li
                    key={student.id}
                    className="flex items-center gap-3 rounded-2xl border border-ocean-100 bg-white p-3"
                  >
                    <Avatar
                      name={student.fullName}
                      className="h-9 w-9 rounded-xl text-xs"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ocean-950">
                        {student.fullName}
                      </p>
                      <p className="truncate text-xs text-ocean-600">
                        {planLabel(student)} · {scheduleLabel(student.scheduleDays)}
                      </p>
                    </div>
                    {status ? (
                      <Chip className={ATTENDANCE_META[status].softChip}>
                        {ATTENDANCE_META[status].label}
                      </Chip>
                    ) : (
                      <Chip className="bg-ocean-50 text-ocean-500 ring-ocean-100">
                        Sin registro
                      </Chip>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <Card className="animate-rise lg:col-span-2">
          <CardHeader
            title="Próximos vencimientos"
            subtitle="Mensualidades que vencen en los próximos 14 días o ya vencieron"
            icon={MoneyIcon}
            action={
              <Link href="/pagos" className={btnSmall}>
                Ver pagos
              </Link>
            }
          />
          {upcoming.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-ocean-200 px-4 py-6 text-center text-sm text-ocean-600">
              Sin vencimientos próximos. Asigna una fecha de vencimiento a cada
              alumno para verlos aquí.
            </p>
          ) : (
            <ul className="space-y-2">
              {upcoming.map((student) => {
                const due = dueLabel(student.dueDate, today);
                return (
                  <li
                    key={student.id}
                    className="flex items-center gap-3 rounded-2xl border border-ocean-100 bg-white p-3"
                  >
                    <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-ocean-50 font-display text-sm font-bold text-ocean-800">
                      {(student.dueDate as string).slice(8, 10)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-bold text-ocean-950">
                        {student.fullName}
                      </p>
                      <p className="truncate text-xs text-ocean-600">
                        {formatDateMedium(student.dueDate as string)} ·{" "}
                        {formatMoney(planFee(student))}
                      </p>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <StatusChip status={student.paymentStatus} />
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
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      </div>

      <Card className="animate-rise mt-5">
        <CardHeader
          title="Estado de mensualidades"
          subtitle="Resumen de alumnos activos según el estado de su mensualidad"
          icon={ShieldCheckIcon}
          action={
            <Link href="/pagos" className={btnSmall}>
              Ir a pagos
            </Link>
          }
        />
        <div className="grid gap-3 sm:grid-cols-3">
          {PAYMENT_STATUSES.map((status) => {
            const meta = PAYMENT_STATUS_META[status];
            const group = activeStudents.filter(
              (student) => student.paymentStatus === status,
            );
            const total = group.reduce((sum, student) => sum + planFee(student), 0);
            return (
              <div
                key={status}
                className={cn(
                  "rounded-2xl p-4 ring-1 ring-inset",
                  meta.chip,
                )}
              >
                <p className="text-[0.7rem] font-bold uppercase tracking-[0.14em]">
                  {meta.label}
                </p>
                <p className="mt-1 font-display text-2xl font-bold">{group.length}</p>
                <p className="mt-1 text-xs opacity-80">
                  {formatMoney(total)} · {meta.hint}
                </p>
              </div>
            );
          })}
        </div>
      </Card>
    </>
  );
}
