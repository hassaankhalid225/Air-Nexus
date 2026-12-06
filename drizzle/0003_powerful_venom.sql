CREATE TYPE "public"."change_work_status" AS ENUM('not_started', 'submitted', 'revision', 'verified');--> statement-breakpoint
ALTER TABLE "change_orders" ADD COLUMN "work_status" "change_work_status" DEFAULT 'not_started' NOT NULL;--> statement-breakpoint
ALTER TABLE "change_orders" ADD COLUMN "work_photos" jsonb;--> statement-breakpoint
ALTER TABLE "change_orders" ADD COLUMN "work_note" text;--> statement-breakpoint
ALTER TABLE "change_orders" ADD COLUMN "work_revision_note" text;--> statement-breakpoint
ALTER TABLE "change_orders" ADD COLUMN "work_submitted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "change_orders" ADD COLUMN "work_verified_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "milestone_id" uuid;--> statement-breakpoint
ALTER TABLE "payments" ADD COLUMN "change_order_id" uuid;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_milestone_id_milestones_id_fk" FOREIGN KEY ("milestone_id") REFERENCES "public"."milestones"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_change_order_id_change_orders_id_fk" FOREIGN KEY ("change_order_id") REFERENCES "public"."change_orders"("id") ON DELETE set null ON UPDATE no action;