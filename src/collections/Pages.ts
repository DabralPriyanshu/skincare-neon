import { slugField, type CollectionConfig } from "payload";

import { isAdmin } from "@/access";

/** Text pages: About, K-Beauty Guide, Imprint, Terms, Privacy and Shipping. */
export const Pages: CollectionConfig = {
  slug: "pages",
  labels: { singular: "Page", plural: "Pages" },
  admin: {
    useAsTitle: "title",
    group: "Site",
    defaultColumns: ["title", "slug", "updatedAt"],
    description:
      "About, K-Beauty Guide and the legal pages. Keep the slug as it is: the menus link to it (about, guide, impressum, agb, datenschutz, versand).",
  },
  access: { create: isAdmin, delete: isAdmin, read: () => true, update: isAdmin },
  fields: [
    { name: "title", type: "text", required: true, localized: true },
    { name: "intro", type: "textarea", localized: true, admin: { description: "Optional line under the title." } },
    { name: "image", type: "upload", relationTo: "media", admin: { description: "Optional, e.g. the portrait on the About page." } },
    { name: "content", type: "richText", localized: true },
    slugField({ useAsSlug: "title", position: undefined }),
  ],
};
