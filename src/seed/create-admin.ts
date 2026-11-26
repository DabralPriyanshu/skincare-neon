/** Creates (or promotes) the admin named in .env: npm run create-admin */
import config from "@payload-config";
import { getPayload } from "payload";

import { ensureAdmin } from "./ensureAdmin";

const payload = await getPayload({ config });
try {
  await ensureAdmin(payload);
  process.exit(0);
} catch (err) {
  payload.logger.error({ err, msg: "Could not create the admin" });
  process.exit(1);
}
