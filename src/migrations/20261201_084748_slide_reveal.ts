import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres';

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "presentations_blocks_card_grid" ADD COLUMN "reveal" boolean DEFAULT false;
  ALTER TABLE "presentations_blocks_table" ADD COLUMN "reveal" boolean DEFAULT false;`);
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "presentations_blocks_card_grid" DROP COLUMN "reveal";
  ALTER TABLE "presentations_blocks_table" DROP COLUMN "reveal";`);
}
