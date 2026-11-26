import { postgresAdapter } from "@payloadcms/db-postgres";
import { nodemailerAdapter } from "@payloadcms/email-nodemailer";
import { cloudStoragePlugin } from "@payloadcms/plugin-cloud-storage";
import { ecommercePlugin } from "@payloadcms/plugin-ecommerce";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { de } from "@payloadcms/translations/languages/de";
import { en } from "@payloadcms/translations/languages/en";
import { fr } from "@payloadcms/translations/languages/fr";
import { it } from "@payloadcms/translations/languages/it";
import path from "path";
import { buildConfig } from "payload";
import sharp from "sharp";
import { fileURLToPath } from "url";

import {
  adminOnlyFieldAccess,
  adminOrPublishedStatus,
  customerOnlyFieldAccess,
  isAdmin,
  isDocumentOwner,
} from "@/access";
import { Brands } from "@/collections/Brands";
import { Categories } from "@/collections/Categories";
import { Faqs } from "@/collections/Faqs";
import { Media } from "@/collections/Media";
import { Pages } from "@/collections/Pages";
import { ProductsCollection } from "@/collections/Products";
import { Users } from "@/collections/Users";
import { Home } from "@/globals/Home";
import { DEFAULT_LOCALE, LOCALE_NAMES, LOCALES } from "@/i18n/config";
import { BRAND } from "@/lib/brand";
import { cloudinaryAdapter } from "@/lib/cloudinaryAdapter";
import { currenciesConfig } from "@/lib/currency";
import { sendOrderEmails } from "@/lib/emails";
import { keepErrorDetails } from "@/lib/errorResponse";
import { resilientPg } from "@/lib/pg";
import { returnFields, stampShippedAt, STATUS_LABELS } from "@/lib/returns";
import { shopStripe } from "@/lib/stripe";
import { migrations } from "@/migrations";

const dirname = path.dirname(fileURLToPath(import.meta.url));
const env = process.env;

const cloudinaryEnabled = Boolean(env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET);

// Payload only accepts the login cookie on saves whose Origin exactly matches an allowed address. A trailing
// slash in NEXT_PUBLIC_SERVER_URL, or opening the admin on one of Vercel's own addresses, would otherwise
// make every save fail with "You are not allowed to perform this action".
const https = (host?: string) => (host ? `https://${host}` : "");
const serverURL = (env.NEXT_PUBLIC_SERVER_URL || https(env.VERCEL_PROJECT_PRODUCTION_URL)).trim().replace(/\/+$/, "");
const allowedOrigins = [
  ...new Set(
    [serverURL, https(env.VERCEL_PROJECT_PRODUCTION_URL), https(env.VERCEL_BRANCH_URL), https(env.VERCEL_URL)].filter(Boolean),
  ),
];

export default buildConfig({
  serverURL,
  csrf: allowedOrigins,
  cors: allowedOrigins,
  admin: {
    user: Users.slug,
    meta: { titleSuffix: ` · ${BRAND} admin` },
    importMap: { baseDir: path.resolve(dirname) },
    components: { beforeNavLinks: ["/components/admin/ViewSiteLink#ViewSiteLink"] },
  },
  // Admin screens in the editor's own language (picked from their browser, changeable under Account).
  i18n: { supportedLanguages: { en, de, fr, it }, fallbackLanguage: "en" },
  // Product names, descriptions, categories and homepage text can be written once per shop language.
  // Anything left empty shows the English version.
  localization: {
    locales: LOCALES.map((code) => ({ code, label: LOCALE_NAMES[code] })),
    defaultLocale: DEFAULT_LOCALE,
    fallback: true,
  },
  collections: [Users, Categories, Brands, Media, Pages, Faqs],
  globals: [Home],
  hooks: { afterError: [keepErrorDetails] },
  db: postgresAdapter({
    pg: resilientPg,
    pool: {
      connectionString: env.DATABASE_URL || "",
      max: 10,
      // Give up idle connections before Neon closes them, and allow time for a sleeping database to wake up.
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 20_000,
      keepAlive: true,
    },
    // The database is only ever changed by the files in src/migrations (npm run migrate), so data is never
    // altered just by starting the server.
    push: false,
    prodMigrations: env.RUN_MIGRATIONS_ON_START === "false" ? undefined : migrations,
  }),
  editor: lexicalEditor(),
  sharp,
  secret: env.PAYLOAD_SECRET || "",
  typescript: { outputFile: path.resolve(dirname, "payload-types.ts") },
  ...(env.SMTP_HOST
    ? {
        email: nodemailerAdapter({
          defaultFromAddress: env.EMAIL_FROM || "orders@example.com",
          defaultFromName: BRAND,
          transportOptions: {
            host: env.SMTP_HOST,
            port: Number(env.SMTP_PORT || 587),
            secure: Number(env.SMTP_PORT || 587) === 465,
            auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
          },
        }),
      }
    : {}),
  plugins: [
    ecommercePlugin({
      access: { adminOnlyFieldAccess, adminOrPublishedStatus, customerOnlyFieldAccess, isAdmin, isDocumentOwner },
      customers: { slug: "users" },
      currencies: currenciesConfig,
      addresses: { supportedCountries: [{ label: "Switzerland", value: "CH" }, { label: "Liechtenstein", value: "LI" }] },
      products: { productsCollectionOverride: ProductsCollection },
      orders: {
        ordersCollectionOverride: ({ defaultCollection }) => ({
          ...defaultCollection,
          admin: {
            ...defaultCollection.admin,
            group: "Orders",
            defaultColumns: ["id", "customer", "amount", "status", "returnRequestedAt", "createdAt"],
          },
          hooks: {
            ...defaultCollection.hooks,
            beforeChange: [...(defaultCollection.hooks?.beforeChange ?? []), stampShippedAt],
            afterChange: [...(defaultCollection.hooks?.afterChange ?? []), sendOrderEmails],
          },
          fields: [
            ...defaultCollection.fields.map((field) =>
              field.type === "select" && field.name === "status"
                ? {
                    ...field,
                    options: field.options.map((o) =>
                      typeof o === "string" ? { label: STATUS_LABELS[o] ?? o, value: o } : { ...o, label: STATUS_LABELS[o.value] ?? o.label },
                    ),
                    admin: {
                      ...field.admin,
                      description:
                        "Completed = shipped (the customer gets a “shipped” email and can ask for a return for 7 days). Refunded / Cancelled also email the customer. Refunds themselves are made in Stripe.",
                    },
                  }
                : field,
            ),
            {
              // Lets guests open their own order page from the confirmation link without an account.
              name: "accessToken",
              type: "text",
              unique: true,
              index: true,
              admin: { position: "sidebar", readOnly: true },
              hooks: {
                beforeValidate: [({ value, operation }) => (operation === "create" || !value ? crypto.randomUUID() : value)],
              },
            },
            ...returnFields,
          ],
        }),
      },
      payments: {
        paymentMethods: [
          shopStripe({
            secretKey: env.STRIPE_SECRET_KEY || "",
            publishableKey: env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY || "",
            webhookSecret: env.STRIPE_WEBHOOKS_SIGNING_SECRET || "",
          }),
        ],
      },
    }),
    cloudStoragePlugin({
      enabled: cloudinaryEnabled,
      collections: {
        media: {
          adapter: cloudinaryAdapter({
            cloudName: env.CLOUDINARY_CLOUD_NAME || "",
            apiKey: env.CLOUDINARY_API_KEY || "",
            apiSecret: env.CLOUDINARY_API_SECRET || "",
            folder: env.CLOUDINARY_FOLDER || "store",
          }),
          disablePayloadAccessControl: true,
        },
      },
    }),
  ],
});
