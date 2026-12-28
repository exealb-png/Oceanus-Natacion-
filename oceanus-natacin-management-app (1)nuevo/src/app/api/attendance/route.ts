import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";

import { db } from "@/db";
import { attendance, students } from "@/db/schema";
import { attendanceSchema, firstIssue, normalizeAttendance } from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const parsed = attendanceSchema.safeParse(normalizeAttendance(body));
  if (!parsed.success) {
    return NextResponse.json({ error: firstIssue(parsed.error) }, { status: 400 });
  }

  const { studentId, date, status } = parsed.data;

  try {
    const [student] = await db
      .select({ id: students.id })
      .from(students)
      .where(eq(students.id, studentId))
      .limit(1);

    if (!student) {
      return NextResponse.json({ error: "El alumno no existe." }, { status: 404 });
    }

    if (status === null) {
      await db
        .delete(attendance)
        .where(and(eq(attendance.studentId, studentId), eq(attendance.date, date)));
      return NextResponse.json({ ok: true, studentId, date, status: null });
    }

    const [row] = await db
      .insert(attendance)
      .values({ studentId, date, status })
      .onConflictDoUpdate({
        target: [attendance.studentId, attendance.date],
        set: { status, updatedAt: new Date() },
      })
      .returning();

    return NextResponse.json({ ok: true, studentId, date, status: row.status });
  } catch (error) {
    console.error("POST /api/attendance", error);
    return NextResponse.json(
      { error: "No se pudo guardar la asistencia." },
      { status: 500 },
    );
  }
}
