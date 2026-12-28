import { z } from "zod";

import { isISODate } from "@/lib/format";
import {
  ATTENDANCE_STATUSES,
  PAYMENT_STATUSES,
  type AttendanceStatus,
} from "@/lib/types";

/* -------------------------------------------------------------------------- */
/* Normalizadores (convierten lo que llega del navegador a tipos predecibles)  */
/* -------------------------------------------------------------------------- */

function asRecord(body: unknown): Record<string, unknown> {
  return body && typeof body === "object" && !Array.isArray(body)
    ? (body as Record<string, unknown>)
    : {};
}

function asText(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function asNumber(value: unknown): number | null {
  if (typeof value === "number") return Number.isFinite(value) ? value : null;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value.replace(",", "."));
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  if (typeof value === "boolean") return value;
  if (value === "true") return true;
  if (value === "false") return false;
  return fallback;
}

function asScheduleDays(value: unknown): number[] {
  if (!Array.isArray(value)) return [];
  const set = new Set<number>();
  for (const item of value) {
    const n = asNumber(item);
    if (n !== null && Number.isInteger(n) && n >= 0 && n <= 6) set.add(n);
  }
  return Array.from(set).sort((a, b) => a - b);
}

/* -------------------------------------------------------------------------- */
/* Alumnos                                                                     */
/* -------------------------------------------------------------------------- */

export const studentSchema = z.object({
  fullName: z
    .string()
    .min(1, "El nombre del alumno es obligatorio")
    .max(120, "El nombre es demasiado largo"),
  guardianName: z.string().max(120, "El nombre del tutor es demasiado largo").nullable(),
  phone: z.string().max(40, "El teléfono es demasiado largo").nullable(),
  level: z.string().max(60, "El nivel es demasiado largo").nullable(),
  planType: z.enum(["weekly", "per_class"]),
  daysPerWeek: z
    .number()
    .int("Las veces por semana deben ser un número entero")
    .min(1, "Mínimo 1 vez por semana")
    .max(7, "Máximo 7 veces por semana")
    .nullable(),
  scheduleDays: z.array(z.number().int().min(0).max(6)),
  monthlyFee: z.number().min(0, "La mensualidad no puede ser negativa").max(1000000),
  perClassFee: z.number().min(0, "El costo por clase no puede ser negativo").max(1000000),
  paymentStatus: z.enum(["paid", "pending", "owing"]),
  dueDate: z
    .string()
    .refine((value) => isISODate(value), "La fecha de vencimiento no es válida")
    .nullable(),
  notes: z.string().max(600, "Las notas son demasiado largas").nullable(),
  active: z.boolean(),
});

export type StudentInput = z.infer<typeof studentSchema>;
export const studentPatchSchema = studentSchema.partial();
export type StudentPatchInput = z.infer<typeof studentPatchSchema>;

const STUDENT_KEYS: Array<keyof StudentInput> = [
  "fullName",
  "guardianName",
  "phone",
  "level",
  "planType",
  "daysPerWeek",
  "scheduleDays",
  "monthlyFee",
  "perClassFee",
  "paymentStatus",
  "dueDate",
  "notes",
  "active",
];

export function normalizeStudent(body: unknown, partial: boolean): Record<string, unknown> {
  const src = asRecord(body);
  const out: Record<string, unknown> = {};

  for (const key of STUDENT_KEYS) {
    const present = !partial || key in src;
    if (!present) continue;

    switch (key) {
      case "fullName":
        out.fullName = asText(src.fullName) ?? "";
        break;
      case "guardianName":
        out.guardianName = asText(src.guardianName);
        break;
      case "phone":
        out.phone = asText(src.phone);
        break;
      case "level":
        out.level = asText(src.level);
        break;
      case "planType":
        out.planType = src.planType === "per_class" ? "per_class" : "weekly";
        break;
      case "daysPerWeek":
        out.daysPerWeek = asNumber(src.daysPerWeek);
        break;
      case "scheduleDays":
        out.scheduleDays = asScheduleDays(src.scheduleDays);
        break;
      case "monthlyFee":
        out.monthlyFee = asNumber(src.monthlyFee) ?? 0;
        break;
      case "perClassFee":
        out.perClassFee = asNumber(src.perClassFee) ?? 0;
        break;
      case "paymentStatus":
        out.paymentStatus = PAYMENT_STATUSES.includes(src.paymentStatus as never)
          ? src.paymentStatus
          : "pending";
        break;
      case "dueDate": {
        const text = asText(src.dueDate);
        out.dueDate = text;
        break;
      }
      case "notes":
        out.notes = asText(src.notes);
        break;
      case "active":
        out.active = asBoolean(src.active, true);
        break;
    }
  }

  // Un alumno "por clase" no tiene veces por semana.
  if (out.planType === "per_class") out.daysPerWeek = null;

  return out;
}

/** Convierte el input validado en valores listos para Drizzle. */
export function toStudentValues(
  input: Partial<StudentInput>,
): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  const put = (key: string, value: unknown) => {
    if (value !== undefined) values[key] = value;
  };

  put("fullName", input.fullName);
  put("guardianName", input.guardianName);
  put("phone", input.phone);
  put("level", input.level);
  put("planType", input.planType);
  put(
    "daysPerWeek",
    input.planType === "per_class" ? null : input.daysPerWeek,
  );
  put("scheduleDays", input.scheduleDays);
  put(
    "monthlyFee",
    input.monthlyFee !== undefined ? input.monthlyFee.toFixed(2) : undefined,
  );
  put(
    "perClassFee",
    input.perClassFee !== undefined ? input.perClassFee.toFixed(2) : undefined,
  );
  put("paymentStatus", input.paymentStatus);
  put("dueDate", input.dueDate);
  put("notes", input.notes);
  put("active", input.active);

  return values;
}

/* -------------------------------------------------------------------------- */
/* Asistencia                                                                  */
/* -------------------------------------------------------------------------- */

export const attendanceSchema = z.object({
  studentId: z.number().int().positive("Alumno inválido"),
  date: z.string().refine((value) => isISODate(value), "La fecha no es válida"),
  status: z.enum(ATTENDANCE_STATUSES as [AttendanceStatus, ...AttendanceStatus[]]).nullable(),
});

export type AttendanceInput = z.infer<typeof attendanceSchema>;

export function normalizeAttendance(body: unknown): Record<string, unknown> {
  const src = asRecord(body);
  const rawStatus = src.status;
  return {
    studentId: asNumber(src.studentId),
    date: asText(src.date),
    status:
      rawStatus === null || rawStatus === undefined
        ? null
        : ATTENDANCE_STATUSES.includes(rawStatus as AttendanceStatus)
          ? rawStatus
          : null,
  };
}

/* -------------------------------------------------------------------------- */
/* Pagos                                                                       */
/* -------------------------------------------------------------------------- */

export const paymentCreateSchema = z.object({
  studentId: z.number().int().positive("Selecciona un alumno"),
  amount: z.number().min(0.01, "El monto debe ser mayor a 0").max(1000000),
  paidAt: z.string().refine((value) => isISODate(value), "La fecha de pago no es válida"),
  method: z.string().max(40).nullable(),
  note: z.string().max(300).nullable(),
  markAsPaid: z.boolean(),
  renewDueDate: z.boolean(),
});

export type PaymentCreateInput = z.infer<typeof paymentCreateSchema>;

export const paymentUpdateSchema = z
  .object({
    amount: z.number().min(0.01, "El monto debe ser mayor a 0").max(1000000),
    paidAt: z.string().refine((value) => isISODate(value), "La fecha de pago no es válida"),
    method: z.string().max(40).nullable(),
    note: z.string().max(300).nullable(),
  })
  .partial();

export type PaymentUpdateInput = z.infer<typeof paymentUpdateSchema>;

export function normalizePayment(body: unknown): Record<string, unknown> {
  const src = asRecord(body);
  return {
    studentId: asNumber(src.studentId),
    amount: asNumber(src.amount),
    paidAt: asText(src.paidAt),
    method: asText(src.method),
    note: asText(src.note),
    markAsPaid: asBoolean(src.markAsPaid, true),
    renewDueDate: asBoolean(src.renewDueDate, false),
  };
}

export function normalizePaymentUpdate(body: unknown): Record<string, unknown> {
  const src = asRecord(body);
  const out: Record<string, unknown> = {};
  if ("amount" in src) out.amount = asNumber(src.amount);
  if ("paidAt" in src) out.paidAt = asText(src.paidAt);
  if ("method" in src) out.method = asText(src.method);
  if ("note" in src) out.note = asText(src.note);
  return out;
}

/** Devuelve el primer mensaje de error legible de un resultado de zod. */
export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Datos inválidos";
}
