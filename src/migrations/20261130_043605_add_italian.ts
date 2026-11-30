import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."_locales" ADD VALUE 'it';
  ALTER TYPE "public"."enum__variants_v_published_locale" ADD VALUE 'it';
  ALTER TYPE "public"."enum__products_v_published_locale" ADD VALUE 'it';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  DELETE FROM "categories_locales" WHERE "_locale" = 'it';
  DELETE FROM "brands_locales" WHERE "_locale" = 'it';
  DELETE FROM "pages_locales" WHERE "_locale" = 'it';
  DELETE FROM "faqs_locales" WHERE "_locale" = 'it';
  DELETE FROM "products_locales" WHERE "_locale" = 'it';
  DELETE FROM "_products_v_locales" WHERE "_locale" = 'it';
  DELETE FROM "home_announcements_locales" WHERE "_locale" = 'it';
  DELETE FROM "home_routine_locales" WHERE "_locale" = 'it';
  DELETE FROM "home_reviews_locales" WHERE "_locale" = 'it';
  DELETE FROM "home_locales" WHERE "_locale" = 'it';
  UPDATE "_products_v" SET "published_locale" = NULL WHERE "published_locale" = 'it';
  UPDATE "_variants_v" SET "published_locale" = NULL WHERE "published_locale" = 'it';
   ALTER TABLE "categories_locales" ALTER COLUMN "_locale" SET DATA TYPE text;
  ALTER TABLE "brands_locales" ALTER COLUMN "_locale" SET DATA TYPE text;
  ALTER TABLE "pages_locales" ALTER COLUMN "_locale" SET DATA TYPE text;
  ALTER TABLE "faqs_locales" ALTER COLUMN "_locale" SET DATA TYPE text;
  ALTER TABLE "products_locales" ALTER COLUMN "_locale" SET DATA TYPE text;
  ALTER TABLE "_products_v_locales" ALTER COLUMN "_locale" SET DATA TYPE text;
  ALTER TABLE "home_announcements_locales" ALTER COLUMN "_locale" SET DATA TYPE text;
  ALTER TABLE "home_routine_locales" ALTER COLUMN "_locale" SET DATA TYPE text;
  ALTER TABLE "home_reviews_locales" ALTER COLUMN "_locale" SET DATA TYPE text;
  ALTER TABLE "home_locales" ALTER COLUMN "_locale" SET DATA TYPE text;
  DROP TYPE "public"."_locales";
  CREATE TYPE "public"."_locales" AS ENUM('de', 'fr', 'en');
  ALTER TABLE "categories_locales" ALTER COLUMN "_locale" SET DATA TYPE "public"."_locales" USING "_locale"::"public"."_locales";
  ALTER TABLE "brands_locales" ALTER COLUMN "_locale" SET DATA TYPE "public"."_locales" USING "_locale"::"public"."_locales";
  ALTER TABLE "pages_locales" ALTER COLUMN "_locale" SET DATA TYPE "public"."_locales" USING "_locale"::"public"."_locales";
  ALTER TABLE "faqs_locales" ALTER COLUMN "_locale" SET DATA TYPE "public"."_locales" USING "_locale"::"public"."_locales";
  ALTER TABLE "products_locales" ALTER COLUMN "_locale" SET DATA TYPE "public"."_locales" USING "_locale"::"public"."_locales";
  ALTER TABLE "_products_v_locales" ALTER COLUMN "_locale" SET DATA TYPE "public"."_locales" USING "_locale"::"public"."_locales";
  ALTER TABLE "home_announcements_locales" ALTER COLUMN "_locale" SET DATA TYPE "public"."_locales" USING "_locale"::"public"."_locales";
  ALTER TABLE "home_routine_locales" ALTER COLUMN "_locale" SET DATA TYPE "public"."_locales" USING "_locale"::"public"."_locales";
  ALTER TABLE "home_reviews_locales" ALTER COLUMN "_locale" SET DATA TYPE "public"."_locales" USING "_locale"::"public"."_locales";
  ALTER TABLE "home_locales" ALTER COLUMN "_locale" SET DATA TYPE "public"."_locales" USING "_locale"::"public"."_locales";
  ALTER TABLE "_variants_v" ALTER COLUMN "published_locale" SET DATA TYPE text;
  DROP TYPE "public"."enum__variants_v_published_locale";
  CREATE TYPE "public"."enum__variants_v_published_locale" AS ENUM('de', 'fr', 'en');
  ALTER TABLE "_variants_v" ALTER COLUMN "published_locale" SET DATA TYPE "public"."enum__variants_v_published_locale" USING "published_locale"::"public"."enum__variants_v_published_locale";
  ALTER TABLE "_products_v" ALTER COLUMN "published_locale" SET DATA TYPE text;
  DROP TYPE "public"."enum__products_v_published_locale";
  CREATE TYPE "public"."enum__products_v_published_locale" AS ENUM('de', 'fr', 'en');
  ALTER TABLE "_products_v" ALTER COLUMN "published_locale" SET DATA TYPE "public"."enum__products_v_published_locale" USING "published_locale"::"public"."enum__products_v_published_locale";`)
}
