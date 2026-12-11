import "server-only";

const headers = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
  "X-Content-Type-Options": "nosniff",
};

export function privateCover(file: Blob) {
  return new Response(file, {
    headers: {
      ...headers,
      "Content-Type": "image/jpeg",
      "Content-Length": String(file.size),
    },
  });
}
export function coverError(status: 404 | 503) {
  return new Response(null, { status, headers });
}
