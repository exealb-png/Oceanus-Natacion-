import { and, asc, desc, eq, gte, lte } from "drizzle-orm";

import { db } from "@/db";
import {
  attendance,
  payments,
  students,
  type StudentRow,
} from "@/db/schema";
import type {
  AttendanceRecord,
  AttendanceStatus,
  Payment,
  PaymentStatus,
  PlanType,
  Student,
} from "@/lib/types";

function toNumber(value: string | number | null | undefined): number {
  if (value === null || value === undefined) return 0;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : 0;
}

export function mapStudentRow(row: StudentRow): Student {
  return {
    id: row.id,
    fullName: row.fullName,
    guardianName: row.guardianName,
    phone: row.phone,
    level: row.level,
    planType: (row.planType === "per_class" ? "per_class" : "weekly") as PlanType,
    daysPerWeek: row.daysPerWeek,
    scheduleDays: Array.isArray(row.scheduleDays) ? row.scheduleDays : [],
    monthlyFee: toNumber(row.monthlyFee),
    perClassFee: toNumber(row.perClassFee),
    paymentStatus: (["paid", "pending", "owing"].includes(row.paymentStatus)
      ? row.paymentStatus
      : "pending") as PaymentStatus,
    dueDate: row.dueDate,
    notes: row.notes,
    active: row.active,
    createdAt: row.createdAt ? row.createdAt.toISOString() : new Date().toISOString(),
  };
}

export async function listStudents(): Promise<Student[]> {
  const rows = await db
    .select()
    .from(students)
    .orderBy(desc(students.active), asc(students.fullName));
  return rows.map(mapStudentRow);
}

export async function getStudent(id: number): Promise<Student | null> {
  const [row] = await db.select().from(students).where(eq(students.id, id)).limit(1);
  return row ? mapStudentRow(row) : null;
}

export async function listAttendanceForDate(date: string): Promise<AttendanceRecord[]> {
  const rows = await db
    .select({
      studentId: attendance.studentId,
      date: attendance.date,
      status: attendance.status,
    })
    .from(attendance)
    .where(eq(attendance.date, date));

  return rows.map((row) => ({
    studentId: row.studentId,
    date: row.date,
    status: row.status as AttendanceStatus,
  }));
}

export async function listAttendanceBetween(
  start: string,
  end: string,
): Promise<AttendanceRecord[]> {
  const rows = await db
    .select({
      studentId: attendance.studentId,
      date: attendance.date,
      status: attendance.status,
    })
    .from(attendance)
    .where(and(gte(attendance.date, start), lte(attendance.date, end)));

  return rows.map((row) => ({
    studentId: row.studentId,
    date: row.date,
    status: row.status as AttendanceStatus,
  }));
}

export async function listPayments(limit = 80): Promise<Payment[]> {
  const rows = await db
    .select({
      id: payments.id,
      studentId: payments.studentId,
      studentName: students.fullName,
      amount: payments.amount,
      paidAt: payments.paidAt,
      method: payments.method,
      note: payments.note,
    })
    .from(payments)
    .leftJoin(students, eq(payments.studentId, students.id))
    .orderBy(desc(payments.paidAt), desc(payments.id))
    .limit(limit);

  return rows.map((row) => ({
    id: row.id,
    studentId: row.studentId,
    studentName: row.studentName ?? "Alumno eliminado",
    amount: toNumber(row.amount),
    paidAt: row.paidAt,
    method: row.method,
    note: row.note,
  }));
}

export async function listPaymentsBetween(
  start: string,
  end: string,
): Promise<Payment[]> {
  const rows = await db
    .select({
      id: payments.id,
      studentId: payments.studentId,
      studentName: students.fullName,
      amount: payments.amount,
      paidAt: payments.paidAt,
      method: payments.method,
      note: payments.note,
    })
    .from(payments)
    .leftJoin(students, eq(payments.studentId, students.id))
    .where(and(gte(payments.paidAt, start), lte(payments.paidAt, end)))
    .orderBy(desc(payments.paidAt), desc(payments.id));

  return rows.map((row) => ({
    id: row.id,
    studentId: row.studentId,
    studentName: row.studentName ?? "Alumno eliminado",
    amount: toNumber(row.amount),
    paidAt: row.paidAt,
    method: row.method,
    note: row.note,
  }));
}

export { toNumber };
