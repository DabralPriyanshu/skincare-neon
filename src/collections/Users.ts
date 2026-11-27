import { ValidationError, type CollectionBeforeValidateHook, type CollectionConfig, type FieldHook } from "payload";

import { adminOnlyFieldAccess, adminOrSelf, checkRole, isAdmin, publicAccess } from "@/access";
import { resetPasswordEmail, sendWelcomeEmail } from "@/lib/emails";

// Every new account is a customer, however it is created (shop, admin form, API, first-user screen).
// Only the server-side create-admin script may set another role. Afterwards an admin can change roles.
const newAccountsAreCustomers: FieldHook = ({ operation, context, value }) =>
  operation === "create" && !context.allowRoles ? ["customer"] : value;

const checkPassword: CollectionBeforeValidateHook = ({ data, req }) => {
  if (typeof data?.password === "string" && data.password && data.password.length < 8) {
    throw new ValidationError({
      collection: "users",
      errors: [{ path: "password", message: "The password needs at least 8 characters." }],
      req,
    });
  }
  return data;
};

export const Users: CollectionConfig = {
  slug: "users",
  labels: { singular: "Customer / admin", plural: "Customers & admins" },
  access: {
    admin: ({ req: { user } }) => checkRole(["admin"], user),
    create: publicAccess,
    delete: isAdmin,
    read: adminOrSelf,
    unlock: isAdmin,
    update: adminOrSelf,
  },
  admin: {
    group: "Customers",
    defaultColumns: ["name", "email", "roles", "createdAt"],
    useAsTitle: "email",
  },
  auth: {
    tokenExpiration: 60 * 60 * 24 * 14,
    // Send the login cookie over HTTPS only once the site runs on https://.
    cookies: { secure: (process.env.NEXT_PUBLIC_SERVER_URL ?? "").startsWith("https://"), sameSite: "Lax" },
    maxLoginAttempts: 8,
    lockTime: 10 * 60 * 1000,
    forgotPassword: {
      generateEmailSubject: resetPasswordEmail.subject,
      generateEmailHTML: resetPasswordEmail.html,
    },
  },
  hooks: { beforeValidate: [checkPassword], afterChange: [sendWelcomeEmail] },
  fields: [
    { name: "name", type: "text" },
    {
      name: "roles",
      type: "select",
      hasMany: true,
      defaultValue: ["customer"],
      saveToJWT: true,
      access: { create: () => false, read: adminOnlyFieldAccess, update: adminOnlyFieldAccess },
      hooks: { beforeChange: [newAccountsAreCustomers] },
      admin: {
        // Not offered while creating an account, only when editing one.
        condition: (_data, _siblings, { operation }) => operation !== "create",
        description: "New accounts are customers. Add “Admin” here to give this person access to the dashboard.",
      },
      options: [
        { label: "Admin", value: "admin" },
        { label: "Customer", value: "customer" },
      ],
    },
    {
      // Set when the customer signs in with Google; links that Google account to this customer.
      name: "googleId",
      type: "text",
      unique: true,
      index: true,
      label: "Google account ID",
      access: { create: () => false, read: adminOnlyFieldAccess, update: () => false },
      admin: {
        position: "sidebar",
        readOnly: true,
        condition: (data) => Boolean(data?.googleId),
        description: "This customer can sign in with Google.",
      },
    },
    {
      name: "orders",
      type: "join",
      collection: "orders",
      on: "customer",
      admin: { allowCreate: false, defaultColumns: ["id", "createdAt", "amount", "status"] },
    },
    {
      // Read by the storefront after login to merge a guest bag into the customer's saved bag.
      name: "cart",
      type: "join",
      collection: "carts",
      on: "customer",
      admin: { allowCreate: false },
    },
    {
      name: "addresses",
      type: "join",
      collection: "addresses",
      on: "customer",
      admin: { allowCreate: false },
    },
  ],
};
