export const inr = (n: number | null | undefined) =>
  n == null ? "-" : "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 0 });

const TZ = "Asia/Kolkata";
export const todayIST = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(now);

/** Adds days to a YYYY-MM-DD date. */
export const addDays = (day: string, n: number) => {
  const d = new Date(day + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

/** "19 Dec" for a YYYY-MM-DD date. */
export const shortDay = (day: string) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(day + "T00:00:00Z"));

export const dayLabel = (day: string, today: string) => {
  if (day === today) return "Today";
  if (day === addDays(today, 1)) return "Tomorrow";
  const late = Math.round((Date.parse(today) - Date.parse(day)) / 864e5);
  if (late > 0) return late === 1 ? "1 day late" : `${late} days late`;
  return shortDay(day);
};

export const dateTime = (d: Date | string) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: TZ }).format(new Date(d));

export const ago = (d: Date | string, now = Date.now()) => {
  const m = Math.max(0, Math.floor((now - new Date(d).getTime()) / 6e4));
  if (m < 1) return "just now";
  if (m < 60) return `${m} min`;
  if (m < 1440) return `${Math.floor(m / 60)} hr`;
  const days = Math.floor(m / 1440);
  return days === 1 ? "1 day" : `${days} days`;
};

/** Returns +<digits>, or null when it cannot be a phone number. Ten digit numbers are treated as Indian mobiles. */
export const normalPhone = (raw: string): string | null => {
  const s = raw.trim().replace(/^p:/i, "");
  const digits = s.replace(/\D/g, "");
  if (s.startsWith("+") || s.startsWith("00")) {
    const d = s.startsWith("00") ? digits.slice(2) : digits;
    if (d.startsWith("91") && d.length !== 12) return null;
    return /^[1-9]\d{7,14}$/.test(d) ? "+" + d : null;
  }
  const m = digits.match(/^(?:91|0)?([6-9]\d{9})$/);
  return m ? "+91" + m[1] : null;
};

export const fileSize = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(n < 10 * 1024 * 1024 ? 1 : 0)} MB`);

/** "2026-12" plus or minus some months. */
export const addMonths = (month: string, n: number) => {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
};
export const monthName = (month: string, style: "long" | "short" = "long") =>
  new Intl.DateTimeFormat("en-IN", style === "long" ? { month: "long", year: "numeric", timeZone: "UTC" } : { month: "short", timeZone: "UTC" }).format(new Date(month + "-01T00:00:00Z"));
