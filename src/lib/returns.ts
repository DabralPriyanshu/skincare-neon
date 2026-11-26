import type { CollectionBeforeChangeHook, Field } from "payload";

import type { Order } from "@/payload-types";

/** Shoppers can ask for a return for this many days after the order is marked Completed (shipped). */
export const RETURN_DAYS = 7;

/** Order fields for returns, shown read-only in the admin sidebar. */
export const returnFields: Field[] = [
  {
    name: "shippedAt",
    type: "date",
    label: "Shipped on",
    admin: {
      position: "sidebar",
      readOnly: true,
      description: `Set when the status changes to Completed. The customer can ask for a return for ${RETURN_DAYS} days after this.`,
      date: { pickerAppearance: "dayAndTime" },
    },
  },
  {
    name: "returnRequestedAt",
    type: "date",
    label: "Return requested on",
    admin: { position: "sidebar", readOnly: true, date: { pickerAppearance: "dayAndTime" } },
  },
  {
    name: "returnReason",
    type: "textarea",
    label: "Return reason",
    admin: { position: "sidebar", readOnly: true, condition: (data) => Boolean(data?.returnRequestedAt) },
  },
];

/** Records when an order is first marked Completed; the return window counts from then. */
export const stampShippedAt: CollectionBeforeChangeHook<Order> = ({ data, originalDoc }) => {
  if (data.status === "completed" && originalDoc?.status !== "completed" && !originalDoc?.shippedAt) {
    data.shippedAt = new Date().toISOString();
  }
  return data;
};

/** The last moment a return can be requested, or null when the order hasn't shipped. */
export function returnDeadline(order: Pick<Order, "status" | "shippedAt" | "updatedAt">): Date | null {
  if (order.status !== "completed") return null;
  // Orders completed before shippedAt existed fall back to their last change.
  const shipped = new Date(order.shippedAt ?? order.updatedAt);
  return new Date(shipped.getTime() + RETURN_DAYS * 24 * 60 * 60 * 1000);
}

export type ReturnState = "open" | "requested" | "closed" | "none";

export function returnState(order: Pick<Order, "status" | "shippedAt" | "updatedAt" | "returnRequestedAt">, now = new Date()): ReturnState {
  if (order.returnRequestedAt) return "requested";
  const deadline = returnDeadline(order);
  if (!deadline) return "none";
  return now <= deadline ? "open" : "closed";
}
