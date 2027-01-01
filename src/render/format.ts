const CODES: Record<string, string> = { "₹": "INR", $: "USD", "€": "EUR", "£": "GBP", "¥": "JPY" };

/** `symbol` comes from the file; undefined means none found, null means mixed currencies. */
export function formats(locale: string, currency: string, symbol?: string | null) {
  const code = symbol === null ? null : (symbol && CODES[symbol]) || currency;
  if (code === "INR") locale = "en-IN"; // lakh and crore grouping
  const style: Intl.NumberFormatOptions = code ? { style: "currency", currency: code } : {};
  const full = new Intl.NumberFormat(locale, { ...style, maximumFractionDigits: 0, minimumFractionDigits: 0 });
  const compact = new Intl.NumberFormat(locale, { ...style, notation: "compact", maximumFractionDigits: 1, minimumFractionDigits: 0 });
  const count = new Intl.NumberFormat(locale);
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const month = new Intl.DateTimeFormat(locale, { month: "short", year: "numeric", timeZone: "UTC" });
  return {
    money: (n: number) => full.format(n),
    short: (n: number) => compact.format(n),
    count: (n: number) => count.format(n),
    day: (t: number) => day.format(t),
    month: (t: number) => month.format(t),
  };
}
export type Formats = ReturnType<typeof formats>;
