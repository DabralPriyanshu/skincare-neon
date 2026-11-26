import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "home_reviews" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"name" varchar NOT NULL,
  	"rating" numeric DEFAULT 5 NOT NULL
  );
  
  CREATE TABLE "home_reviews_locales" (
  	"detail" varchar,
  	"quote" varchar NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  ALTER TABLE "home_reviews" ADD CONSTRAINT "home_reviews_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_reviews_locales" ADD CONSTRAINT "home_reviews_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home_reviews"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "home_reviews_order_idx" ON "home_reviews" USING btree ("_order");
  CREATE INDEX "home_reviews_parent_id_idx" ON "home_reviews" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "home_reviews_locales_locale_parent_id_unique" ON "home_reviews_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "home_reviews_locales_parent_id_idx" ON "home_reviews_locales" USING btree ("_parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "home_reviews" CASCADE;
  DROP TABLE "home_reviews_locales" CASCADE;`)
}
