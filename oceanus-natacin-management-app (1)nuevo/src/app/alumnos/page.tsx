import { StudentsClient } from "@/components/students-client";
import { todayISO } from "@/lib/format";
import { listStudents } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function StudentsPage() {
  const students = await listStudents();
  const today = todayISO();

  return (
    <>
      <header className="animate-rise mb-5">
        <p className="text-[0.7rem] font-bold uppercase tracking-[0.24em] text-lagoon-600">
          Alumnos
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-ocean-950 sm:text-3xl">
          Tus nadadores
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-ocean-600">
          Agrega, edita o borra alumnos. Ajusta su plan, los días que vienen a
          clase, su mensualidad, el estado del pago y la fecha de vencimiento.
        </p>
      </header>

      <StudentsClient students={students} today={today} />
    </>
  );
}
