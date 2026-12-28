import { AttendanceClient } from "@/components/attendance-client";
import { isISODate, todayISO } from "@/lib/format";
import { listAttendanceForDate, listStudents } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ fecha?: string | string[] }>;
}) {
  const params = await searchParams;
  const raw = Array.isArray(params.fecha) ? params.fecha[0] : params.fecha;
  const today = todayISO();
  const date = isISODate(raw) ? raw : today;

  const [students, records] = await Promise.all([
    listStudents(),
    listAttendanceForDate(date),
  ]);

  return (
    <>
      <header className="animate-rise mb-5">
        <p className="text-[0.7rem] font-bold uppercase tracking-[0.24em] text-lagoon-600">
          Asistencia
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-ocean-950 sm:text-3xl">
          ¿Quién vino a nadar?
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-ocean-600">
          Marca presente, tarde, falta o justificado a cada alumno. Puedes
          cambiar cualquier día y corregir la marca cuando quieras.
        </p>
      </header>

      <AttendanceClient
        students={students}
        date={date}
        records={records}
        today={today}
      />
    </>
  );
}
