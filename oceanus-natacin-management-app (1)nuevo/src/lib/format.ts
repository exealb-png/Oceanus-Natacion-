const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

const MONTHS_SHORT = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sep",
  "oct",
  "nov",
  "dic",
];

const MONTHS_LONG = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];

const WEEKDAYS_LONG = [
  "domingo",
  "lunes",
  "martes",
  "miércoles",
  "jueves",
  "viernes",
  "sábado",
];

const WEEKDAYS_SHORT = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function isISODate(value: unknown): value is string {
  return typeof value === "string" && ISO_DATE.test(value);
}

export function toISO(date: Date): string {
  const y = date.getFullYear();
  const m = `${date.getMonth() + 1}`.padStart(2, "0");
  const d = `${date.getDate()}`.padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function todayISO(): string {
  return toISO(new Date());
}

export function parseISO(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function addDaysISO(iso: string, days: number): string {
  const date = parseISO(iso);
  date.setDate(date.getDate() + days);
  return toISO(date);
}

/** Suma meses respetando el fin de mes (31 ene + 1 mes = 28/29 feb). */
export function addMonthsISO(iso: string, months: number): string {
  const date = parseISO(iso);
  const day = date.getDate();
  const target = new Date(date.getFullYear(), date.getMonth() + months, 1);
  const lastDay = new Date(target.getFullYear(), target.getMonth() + 1, 0).getDate();
  target.setDate(Math.min(day, lastDay));
  return toISO(target);
}

export function diffDays(fromISO: string, toISOValue: string): number {
  const from = parseISO(fromISO).getTime();
  const to = parseISO(toISOValue).getTime();
  return Math.round((to - from) / 86400000);
}

export function weekdayOfISO(iso: string): number {
  return parseISO(iso).getDay();
}

export function monthStartISO(iso: string): string {
  return `${iso.slice(0, 7)}-01`;
}

/** "Diciembre 2026" */
export function monthLabel(iso: string): string {
  const date = parseISO(iso);
  return `${capitalize(MONTHS_LONG[date.getMonth()])} ${date.getFullYear()}`;
}

/** "$1,200" o "$1,200.50" (formato estable en servidor y navegador). */
export function formatMoney(value: number): string {
  const negative = value < 0;
  const absolute = Math.abs(value);
  const fractionDigits = Math.abs(absolute % 1) > 0.004 ? 2 : 0;
  const [integerPart, decimalPart] = absolute.toFixed(fractionDigits).split(".");
  const grouped = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${negative ? "-" : ""}$${grouped}${decimalPart ? `.${decimalPart}` : ""}`;
}

/** "9 feb 2026" */
export function formatDateMedium(iso: string): string {
  const date = parseISO(iso);
  return `${date.getDate()} ${MONTHS_SHORT[date.getMonth()]} ${date.getFullYear()}`;
}

/** "Lunes, 9 de febrero de 2026" */
export function formatDateLong(iso: string): string {
  const date = parseISO(iso);
  return capitalize(
    `${WEEKDAYS_LONG[date.getDay()]}, ${date.getDate()} de ${
      MONTHS_LONG[date.getMonth()]
    } de ${date.getFullYear()}`,
  );
}

/** "Lun 9 feb" */
export function formatDateShort(iso: string): string {
  const date = parseISO(iso);
  return capitalize(
    `${WEEKDAYS_SHORT[date.getDay()]} ${date.getDate()} ${MONTHS_SHORT[date.getMonth()]}`,
  );
}

/** "Vence hoy", "Vence en 5 días", "Venció hace 3 días". */
export function dueLabel(
  dueDate: string | null,
  reference: string,
): { text: string; tone: "soon" | "overdue" | "ok" | "none" } {
  if (!dueDate) return { text: "Sin vencimiento", tone: "none" };
  const days = diffDays(reference, dueDate);
  if (days === 0) return { text: "Vence hoy", tone: "soon" };
  if (days > 0) {
    return {
      text: days === 1 ? "Vence mañana" : `Vence en ${days} días`,
      tone: days <= 5 ? "soon" : "ok",
    };
  }
  const overdue = Math.abs(days);
  return {
    text: overdue === 1 ? "Venció ayer" : `Venció hace ${overdue} días`,
    tone: "overdue",
  };
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function cn(...values: Array<string | false | null | undefined>): string {
  return values.filter(Boolean).join(" ");
}
