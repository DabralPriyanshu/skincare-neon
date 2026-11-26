import type { CollectionConfig } from "payload";

import { isAdmin } from "@/access";

export const FAQ_TOPICS = [
  { label: "Payment", value: "payment" },
  { label: "Shipping", value: "shipping" },
  { label: "Returns", value: "returns" },
  { label: "Products", value: "products" },
  { label: "Skin tolerance", value: "skin" },
] as const;

export const Faqs: CollectionConfig = {
  slug: "faqs",
  labels: { singular: "FAQ", plural: "FAQ" },
  admin: { useAsTitle: "question", group: "Site", defaultColumns: ["question", "topic", "order"] },
  access: { create: isAdmin, delete: isAdmin, read: () => true, update: isAdmin },
  defaultSort: "order",
  fields: [
    { name: "question", type: "text", required: true, localized: true },
    { name: "answer", type: "textarea", required: true, localized: true },
    { name: "topic", type: "select", required: true, options: [...FAQ_TOPICS], admin: { position: "sidebar" } },
    { name: "order", type: "number", defaultValue: 0, admin: { position: "sidebar", description: "Lower numbers come first." } },
  ],
};
