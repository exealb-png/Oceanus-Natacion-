import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { payments, students } from "@/db/schema";
import { addMonthsISO } from "@/lib/format";
import { toNumber } from "@/lib/queries";
import {
  firstIssue,
  normalizePayment,
  paymentCreateSchema,
} from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const parsed = paymentCreateSchema.safeParse(normalizePayment(body));
  if (!parsed.success) {
    return NextResponse.json({ error: firstIssue(parsed.error) }, { status: 400 });
  }

  const { studentId, amount, paidAt, method, note, markAsPaid, renewDueDate } =
    parsed.data;

  try {
    const [student] = await db
      .select()
      .from(students)
      .where(eq(students.id, studentId))
      .limit(1);

    if (!student) {
      return NextResponse.json({ error: "El alumno no existe." }, { status: 404 });
    }

    const [row] = await db
      .insert(payments)
      .values({
        studentId,
        amount: amount.toFixed(2),
        paidAt,
        method,
        note,
      })
      .returning();

    const studentPatch: Partial<typeof students.$inferInsert> = {};
    if (markAsPaid) studentPatch.paymentStatus = "paid";
    if (renewDueDate) {
      studentPatch.dueDate = addMonthsISO(student.dueDate ?? paidAt, 1);
    }

    if (Object.keys(studentPatch).length > 0) {
      await db
        .update(students)
        .set({ ...studentPatch, updatedAt: new Date() })
        .where(eq(students.id, studentId));
    }

    return NextResponse.json(
      {
        payment: {
          id: row.id,
          studentId: row.studentId,
          studentName: student.fullName,
          amount: toNumber(row.amount),
          paidAt: row.paidAt,
          method: row.method,
          note: row.note,
        },
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("POST /api/payments", error);
    return NextResponse.json(
      { error: "No se pudo registrar el pago." },
      { status: 500 },
    );
  }
}
