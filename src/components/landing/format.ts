const PKR = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** Formats rupees with lakh grouping, e.g. 4200000 -> "Rs 42,00,000". */
export function formatRs(amount: number): string {
  return `Rs ${PKR.format(Math.abs(amount))}`;
}
