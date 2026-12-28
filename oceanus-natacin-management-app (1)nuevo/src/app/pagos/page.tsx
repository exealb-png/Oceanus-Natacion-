import { PaymentsClient } from "@/components/payments-client";
import { todayISO } from "@/lib/format";
import { listPayments, listStudents } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function PaymentsPage() {
  const [students, payments] = await Promise.all([
    listStudents(),
    listPayments(150),
  ]);
  const today = todayISO();

  return (
    <>
      <header className="animate-rise mb-5">
        <p className="text-[0.7rem] font-bold uppercase tracking-[0.24em] text-lagoon-600">
          Pagos
        </p>
        <h1 className="mt-1 font-display text-2xl font-bold text-ocean-950 sm:text-3xl">
          Mensualidades al día
        </h1>
        <p className="mt-1 max-w-2xl text-sm text-ocean-600">
          Consulta quién pagó, quién debe y quién está pendiente, con la fecha en
          que se vence cada mensual. Registra pagos y edítalos o bórralos cuando
          lo necesites.
        </p>
      </header>

      <PaymentsClient students={students} payments={payments} today={today} />
    </>
  );
}
