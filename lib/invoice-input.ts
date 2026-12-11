export const maxInvoiceBytes = 3 * 1024 * 1024;

// Keep the decimal input exact all the way to integer cents in Postgres.
export function parseAmountDue(value: FormDataEntryValue | null) {
  if (typeof value !== "string") return undefined;
  const text = value.trim();
  if (!text) return null;
  if (!/^(?:\d+(?:\.\d{0,2})?|\.\d{1,2})$/.test(text)) return undefined;
  const [dollars, fraction = ""] = text.split(".");
  const cents = Number(dollars) * 100 + Number(fraction.padEnd(2, "0"));
  return cents <= 99_999_999_999 ? cents : undefined;
}

export function amountForInput(cents: number | null | undefined) {
  return cents == null ? "" : (cents / 100).toFixed(2);
}
