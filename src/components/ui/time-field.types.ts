/** Props y utilidades compartidas por `time-field.tsx` (iOS y Android) y `time-field.web.tsx`. */

export type TimeFieldProps = {
  label: string;
  /** Hora `HH:MM` de 24 horas, o cadena vacía si no hay. */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  hint?: string;
  /** Mensaje de error; reemplaza al hint y pinta el borde de rojo. */
  error?: string;
};

const pad = (n: number) => String(n).padStart(2, "0");

/** `HH:MM` → horas y minutos, o `null` si está vacía o no es una hora válida. */
export function parseTime(value: string): { hours: number; minutes: number } | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  return hours < 24 && minutes < 60 ? { hours, minutes } : null;
}

export function toTimeValue(hours: number, minutes: number): string {
  return `${pad(hours)}:${pad(minutes)}`;
}

/** "18:30" → "6:30 p. m.", como se dice en México. */
export function formatTime(value: string): string | null {
  const time = parseTime(value);
  if (!time) return null;
  const hour12 = time.hours % 12 === 0 ? 12 : time.hours % 12;
  return `${hour12}:${pad(time.minutes)} ${time.hours < 12 ? "a. m." : "p. m."}`;
}

/** Hora con la que abre el selector si no hay valor: la siguiente hora en punto. */
export function nextRoundHour(): { hours: number; minutes: number } {
  return { hours: (new Date().getHours() + 1) % 24, minutes: 0 };
}
