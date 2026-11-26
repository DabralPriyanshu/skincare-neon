import type { Payload } from "payload";

/**
 * Creates the admin named in .env (SEED_ADMIN_EMAIL, SEED_ADMIN_PASSWORD), or gives that account the admin role
 * if it already exists. Never changes an existing password.
 */
export async function ensureAdmin(payload: Payload) {
  const email = process.env.SEED_ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.SEED_ADMIN_PASSWORD;
  if (!email || !password) {
    payload.logger.warn("No admin created: set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env, then run npm run create-admin.");
    return;
  }

  const { docs } = await payload.find({
    collection: "users",
    where: { email: { equals: email } },
    limit: 1,
    depth: 0,
    overrideAccess: true,
  });
  const existing = docs[0];

  if (!existing) {
    if (password.length < 8) throw new Error("SEED_ADMIN_PASSWORD must be at least 8 characters.");
    await payload.create({
      collection: "users",
      data: { email, password, name: "Store admin", roles: ["admin"] },
      context: { skipWelcomeEmail: true, allowRoles: true },
      overrideAccess: true,
    });
    payload.logger.info(`Created admin ${email}`);
  } else if (!existing.roles?.includes("admin")) {
    await payload.update({
      collection: "users",
      id: existing.id,
      data: { roles: [...(existing.roles ?? []), "admin"] },
      overrideAccess: true,
    });
    payload.logger.info(`${email} is now an admin (password unchanged)`);
  } else {
    payload.logger.info(`Admin ${email} already exists (password unchanged)`);
  }
}
