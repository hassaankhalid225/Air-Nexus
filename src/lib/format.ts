const pkr = new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 });

/** Rs 4,200,000 style; negative values keep their sign. */
export function formatPKR(value: number) {
  const sign = value < 0 ? "−" : "";
  return `${sign}Rs ${pkr.format(Math.abs(value))}`;
}

export function formatSignedPKR(value: number) {
  return value > 0 ? `+${formatPKR(value)}` : formatPKR(value);
}

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" });
const dateTimeFmt = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Karachi",
});

export const formatDate = (d: Date) => dateFmt.format(d);
export const formatDateTime = (d: Date) => dateTimeFmt.format(d);

export function hoursSince(d: Date, now = new Date()) {
  return Math.floor((now.getTime() - d.getTime()) / 3_600_000);
}
