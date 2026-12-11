export function deliveryUrl(value: unknown) {
  if (typeof value !== "string") return null;
  const input = value.trim();
  if (
    !/^https?:\/\//i.test(input) ||
    /[\\\u0000-\u001f\u007f]/.test(input) ||
    input.length > 2000
  )
    return null;
  try {
    const url = new URL(input);
    return url.hostname &&
      !url.username &&
      !url.password &&
      url.href.length <= 2000
      ? url.href
      : null;
  } catch {
    return null;
  }
}
