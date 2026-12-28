import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/**
 * Alumnos de Oceanus Natación.
 * - planType: "weekly" (mensual, N veces por semana) | "per_class" (pago por clase)
 * - scheduleDays: días de la semana en que entrena [0 = domingo ... 6 = sábado]
 * - paymentStatus: "paid" | "pending" | "owing"
 */
export const students = pgTable("students", {
  id: serial("id").primaryKey(),
  fullName: text("full_name").notNull(),
  guardianName: text("guardian_name"),
  phone: text("phone"),
  level: text("level"),
  planType: text("plan_type").notNull().default("weekly"),
  daysPerWeek: integer("days_per_week"),
  scheduleDays: jsonb("schedule_days").$type<number[]>().notNull().default([]),
  monthlyFee: numeric("monthly_fee", { precision: 10, scale: 2 }).notNull().default("0"),
  perClassFee: numeric("per_class_fee", { precision: 10, scale: 2 }).notNull().default("0"),
  paymentStatus: text("payment_status").notNull().default("pending"),
  dueDate: date("due_date", { mode: "string" }),
  notes: text("notes"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Asistencia: un registro por alumno y día. */
export const attendance = pgTable(
  "attendance",
  {
    id: serial("id").primaryKey(),
    studentId: integer("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    date: date("date", { mode: "string" }).notNull(),
    status: text("status").notNull().default("present"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("attendance_student_date_idx").on(table.studentId, table.date),
    index("attendance_date_idx").on(table.date),
  ],
);

/** Pagos recibidos (mensualidades o clases sueltas). */
export const payments = pgTable(
  "payments",
  {
    id: serial("id").primaryKey(),
    studentId: integer("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    amount: numeric("amount", { precision: 10, scale: 2 }).notNull(),
    paidAt: date("paid_at", { mode: "string" }).notNull(),
    method: text("method"),
    note: text("note"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("payments_paid_at_idx").on(table.paidAt)],
);

export type StudentRow = typeof students.$inferSelect;
export type AttendanceRow = typeof attendance.$inferSelect;
export type PaymentRow = typeof payments.$inferSelect;
