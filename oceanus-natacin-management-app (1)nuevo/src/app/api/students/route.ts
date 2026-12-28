import { NextResponse } from "next/server";

import { db } from "@/db";
import { students } from "@/db/schema";
import { listStudents, mapStudentRow } from "@/lib/queries";
import {
  firstIssue,
  normalizeStudent,
  studentSchema,
  toStudentValues,
} from "@/lib/validation";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ students: await listStudents() });
  } catch (error) {
    console.error("GET /api/students", error);
    return NextResponse.json(
      { error: "No se pudo cargar la lista de alumnos." },
      { status: 500 },
    );
  }
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const parsed = studentSchema.safeParse(normalizeStudent(body, false));
  if (!parsed.success) {
    return NextResponse.json({ error: firstIssue(parsed.error) }, { status: 400 });
  }

  try {
    const [row] = await db
      .insert(students)
      .values(toStudentValues(parsed.data) as typeof students.$inferInsert)
      .returning();
    return NextResponse.json({ student: mapStudentRow(row) }, { status: 201 });
  } catch (error) {
    console.error("POST /api/students", error);
    return NextResponse.json(
      { error: "No se pudo guardar el alumno." },
      { status: 500 },
    );
  }
}
