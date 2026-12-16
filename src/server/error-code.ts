export function errorCode(error: unknown): string {
  if (!(error instanceof Error)) return "unknown";
  const { cause } = error;
  if (typeof cause !== "object" || cause === null) return error.name;
  return "code" in cause ? String(cause.code) : error.name;
}
