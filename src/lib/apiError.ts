export type ApiErrorKind = "network" | "locked" | "credentials" | "token" | "validation" | "other";

type ErrorBody = { errors?: { name?: string; message?: string; data?: { errors?: { path?: string }[] } }[] };

/** What went wrong, as a code the forms translate (server messages are never shown as they are). */
export class ApiError extends Error {
  constructor(
    readonly kind: ApiErrorKind,
    readonly fields: string[] = [],
  ) {
    super(kind);
  }

  static from(body: ErrorBody, status: number, path: string): ApiError {
    const first = body?.errors?.[0];
    const fields = (first?.data?.errors ?? []).map((e) => e.path ?? "");
    if (first?.name === "LockedAuth" || /locked/i.test(first?.message ?? "")) return new ApiError("locked");
    if (path === "/login" && (status === 401 || status === 400)) return new ApiError("credentials");
    if (path === "/reset-password" && (status === 403 || status === 400)) return new ApiError("token", fields);
    if (fields.length) return new ApiError("validation", fields);
    return new ApiError("other");
  }
}
