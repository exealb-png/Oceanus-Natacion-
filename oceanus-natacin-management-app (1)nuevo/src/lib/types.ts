export type PlanType = "weekly" | "per_class";
export type PaymentStatus = "paid" | "pending" | "owing";
export type AttendanceStatus = "present" | "late" | "absent" | "justified";

export type Student = {
  id: number;
  fullName: string;
  guardianName: string | null;
  phone: string | null;
  level: string | null;
  planType: PlanType;
  daysPerWeek: number | null;
  scheduleDays: number[];
  monthlyFee: number;
  perClassFee: number;
  paymentStatus: PaymentStatus;
  dueDate: string | null;
  notes: string | null;
  active: boolean;
  createdAt: string;
};

export type AttendanceRecord = {
  studentId: number;
  date: string;
  status: AttendanceStatus;
};

export type Payment = {
  id: number;
  studentId: number;
  studentName: string;
  amount: number;
  paidAt: string;
  method: string | null;
  note: string | null;
};

export const PAYMENT_STATUSES: PaymentStatus[] = ["paid", "pending", "owing"];
export const ATTENDANCE_STATUSES: AttendanceStatus[] = [
  "present",
  "late",
  "absent",
  "justified",
];
export const DAYS_PER_WEEK_OPTIONS = [2, 3, 4, 5, 6];
export const LEVEL_OPTIONS = ["Principiante", "Intermedio", "Avanzado", "Competitivo"];
export const PAYMENT_METHODS = ["Efectivo", "Transferencia", "Tarjeta", "Otro"];

export const PAYMENT_STATUS_META: Record<
  PaymentStatus,
  { label: string; chip: string; dot: string; hint: string }
> = {
  paid: {
    label: "Pagado",
    chip: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    dot: "bg-emerald-500",
    hint: "Mensualidad cubierta",
  },
  pending: {
    label: "Pendiente",
    chip: "bg-amber-50 text-amber-700 ring-amber-200",
    dot: "bg-amber-500",
    hint: "Aún no vence",
  },
  owing: {
    label: "Debe",
    chip: "bg-rose-50 text-rose-700 ring-rose-200",
    dot: "bg-rose-500",
    hint: "Adeudo pendiente de pago",
  },
};

export const ATTENDANCE_META: Record<
  AttendanceStatus,
  { label: string; activeChip: string; softChip: string; dot: string }
> = {
  present: {
    label: "Presente",
    activeChip: "bg-emerald-500 text-white ring-emerald-500 shadow-sm shadow-emerald-200",
    softChip: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    dot: "bg-emerald-500",
  },
  late: {
    label: "Tarde",
    activeChip: "bg-amber-500 text-white ring-amber-500 shadow-sm shadow-amber-200",
    softChip: "bg-amber-50 text-amber-700 ring-amber-200",
    dot: "bg-amber-500",
  },
  absent: {
    label: "Falta",
    activeChip: "bg-rose-500 text-white ring-rose-500 shadow-sm shadow-rose-200",
    softChip: "bg-rose-50 text-rose-700 ring-rose-200",
    dot: "bg-rose-500",
  },
  justified: {
    label: "Justificado",
    activeChip: "bg-ocean-500 text-white ring-ocean-500 shadow-sm shadow-ocean-200",
    softChip: "bg-ocean-50 text-ocean-700 ring-ocean-200",
    dot: "bg-ocean-500",
  },
};

/** Orden de la semana para mostrar horarios (lunes primero). */
export const WEEK_DAYS = [
  { value: 1, label: "L", name: "Lunes" },
  { value: 2, label: "M", name: "Martes" },
  { value: 3, label: "M", name: "Miércoles" },
  { value: 4, label: "J", name: "Jueves" },
  { value: 5, label: "V", name: "Viernes" },
  { value: 6, label: "S", name: "Sábado" },
  { value: 0, label: "D", name: "Domingo" },
];

export function sortScheduleDays(days: number[]): number[] {
  return WEEK_DAYS.filter((d) => days.includes(d.value)).map((d) => d.value);
}

export function scheduleLabel(days: number[]): string {
  const sorted = sortScheduleDays(days ?? []);
  if (sorted.length === 0) return "Sin días fijos";
  return WEEK_DAYS.filter((d) => sorted.includes(d.value))
    .map((d) => d.label)
    .join(" · ");
}

export function planLabel(student: {
  planType: PlanType;
  daysPerWeek: number | null;
}): string {
  if (student.planType === "weekly") {
    return student.daysPerWeek
      ? `${student.daysPerWeek} veces / semana`
      : "Mensual";
  }
  return "Por clase";
}

export function planFee(student: Student): number {
  return student.planType === "weekly" ? student.monthlyFee : student.perClassFee;
}
