import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { payments, students } from "@/db/schema";
import { toNumber } from "@/lib/queries";
import {
  firstIssue,
  normalizePaymentUpdate,
  paymentUpdateSchema,
} from "@/lib/validation";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

async function resolveId(context: Context): Promise<number | null> {
  const { id } = await context.params;
  const parsed = Number(id);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export async function PATCH(request: Request, context: Context) {
  const paymentId = await resolveId(context);
  if (paymentId === null) {
    return NextResponse.json({ error: "Pago inválido." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const parsed = paymentUpdateSchema.safeParse(normalizePaymentUpdate(body));
  if (!parsed.success) {
    return NextResponse.json({ error: firstIssue(parsed.error) }, { status: 400 });
  }

  const values: Partial<typeof payments.$inferInsert> = {};
  if (parsed.data.amount !== undefined) values.amount = parsed.data.amount.toFixed(2);
  if (parsed.data.paidAt !== undefined) values.paidAt = parsed.data.paidAt;
  if (parsed.data.method !== undefined) values.method = parsed.data.method;
  if (parsed.data.note !== undefined) values.note = parsed.data.note;

  if (Object.keys(values).length === 0) {
    return NextResponse.json({ error: "Nada que actualizar." }, { status: 400 });
  }

  try {
    const [row] = await db
      .update(payments)
      .set(values)
      .where(eq(payments.id, paymentId))
      .returning();

    if (!row) {
      return NextResponse.json({ error: "El pago no existe." }, { status: 404 });
    }

    const [student] = await db
      .select({ fullName: students.fullName })
      .from(students)
      .where(eq(students.id, row.studentId))
      .limit(1);

    return NextResponse.json({
      payment: {
        id: row.id,
        studentId: row.studentId,
        studentName: student?.fullName ?? "Alumno eliminado",
        amount: toNumber(row.amount),
        paidAt: row.paidAt,
        method: row.method,
        note: row.note,
      },
    });
  } catch (error) {
    console.error("PATCH /api/payments/[id]", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el pago." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, context: Context) {
  const paymentId = await resolveId(context);
  if (paymentId === null) {
    return NextResponse.json({ error: "Pago inválido." }, { status: 400 });
  }

  try {
    const [row] = await db
      .delete(payments)
      .where(eq(payments.id, paymentId))
      .returning({ id: payments.id });

    if (!row) {
      return NextResponse.json({ error: "El pago no existe." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, id: row.id });
  } catch (error) {
    console.error("DELETE /api/payments/[id]", error);
    return NextResponse.json(
      { error: "No se pudo borrar el pago." },
      { status: 500 },
    );
  }
}
