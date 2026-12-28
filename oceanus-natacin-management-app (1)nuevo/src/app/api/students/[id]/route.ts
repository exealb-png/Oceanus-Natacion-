import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { students } from "@/db/schema";
import { mapStudentRow } from "@/lib/queries";
import {
  firstIssue,
  normalizeStudent,
  studentPatchSchema,
  toStudentValues,
} from "@/lib/validation";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

async function resolveId(context: Context): Promise<number | null> {
  const { id } = await context.params;
  const parsed = Number(id);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export async function PATCH(request: Request, context: Context) {
  const studentId = await resolveId(context);
  if (studentId === null) {
    return NextResponse.json({ error: "Alumno inválido." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const parsed = studentPatchSchema.safeParse(normalizeStudent(body, true));
  if (!parsed.success) {
    return NextResponse.json({ error: firstIssue(parsed.error) }, { status: 400 });
  }

  const values = toStudentValues(parsed.data);
  if (Object.keys(values).length === 0) {
    return NextResponse.json({ error: "Nada que actualizar." }, { status: 400 });
  }

  try {
    const [row] = await db
      .update(students)
      .set({ ...values, updatedAt: new Date() } as Partial<typeof students.$inferInsert>)
      .where(eq(students.id, studentId))
      .returning();

    if (!row) {
      return NextResponse.json({ error: "El alumno no existe." }, { status: 404 });
    }

    return NextResponse.json({ student: mapStudentRow(row) });
  } catch (error) {
    console.error("PATCH /api/students/[id]", error);
    return NextResponse.json(
      { error: "No se pudo actualizar el alumno." },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, context: Context) {
  const studentId = await resolveId(context);
  if (studentId === null) {
    return NextResponse.json({ error: "Alumno inválido." }, { status: 400 });
  }

  try {
    const [row] = await db
      .delete(students)
      .where(eq(students.id, studentId))
      .returning({ id: students.id });

    if (!row) {
      return NextResponse.json({ error: "El alumno no existe." }, { status: 404 });
    }

    return NextResponse.json({ ok: true, id: row.id });
  } catch (error) {
    console.error("DELETE /api/students/[id]", error);
    return NextResponse.json(
      { error: "No se pudo borrar el alumno." },
      { status: 500 },
    );
  }
}
