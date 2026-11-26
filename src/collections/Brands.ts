import { slugField, type CollectionConfig } from "payload";

import { isAdmin } from "@/access";

export const Brands: CollectionConfig = {
  slug: "brands",
  labels: { singular: "Brand", plural: "Brands" },
  admin: {
    useAsTitle: "name",
    group: "Shop",
    defaultColumns: ["name", "origin", "updatedAt"],
    description: "Brands appear on the Brands page, on the homepage and as a filter in the shop. Products link to a brand in their sidebar.",
  },
  access: { create: isAdmin, delete: isAdmin, read: () => true, update: isAdmin },
  defaultSort: "name",
  fields: [
    { name: "name", type: "text", required: true },
    {
      name: "logo",
      type: "upload",
      relationTo: "media",
      admin: { description: "Optional. Without a logo the brand's name is shown." },
    },
    { name: "origin", type: "text", localized: true, admin: { description: "e.g. South Korea" } },
    { name: "description", type: "textarea", localized: true },
    slugField({ useAsSlug: "name", position: undefined }),
  ],
};
