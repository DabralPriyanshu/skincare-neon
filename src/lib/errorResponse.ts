import type { AfterErrorHook } from "payload";

type KnownError = Error & { data?: unknown; isPublic?: boolean };

/**
 * In a production build Payload's error classes can exist twice (page bundle and API bundle), so its own
 * `instanceof` check misses them and the reply loses the list of invalid fields. This puts that list, and the
 * error's name, back so the admin and the shop forms can show the message next to the right field.
 */
export const keepErrorDetails: AfterErrorHook = ({ error, result }) => {
  const err = error as KnownError;
  if (!err.isPublic || !result) return;
  return {
    response: {
      ...result,
      errors: [{ name: err.name, message: err.message, ...(err.data ? { data: err.data as Record<string, unknown> } : {}) }],
    },
  };
};
