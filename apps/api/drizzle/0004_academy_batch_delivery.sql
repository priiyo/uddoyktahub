ALTER TABLE "enrolments" DROP CONSTRAINT "enrolments_status_check";--> statement-breakpoint
ALTER TABLE "payment_intents" DROP CONSTRAINT "payment_intents_purpose_check";--> statement-breakpoint
ALTER TABLE "cohorts" ADD COLUMN "delivery_mode" text DEFAULT 'online' NOT NULL;--> statement-breakpoint
ALTER TABLE "cohorts" ADD COLUMN "venue" text;--> statement-breakpoint
ALTER TABLE "cohorts" ADD COLUMN "district" text;--> statement-breakpoint
ALTER TABLE "cohorts" ADD COLUMN "fee_bdt" numeric(12, 2);--> statement-breakpoint
ALTER TABLE "cohorts" ADD CONSTRAINT "cohorts_delivery_mode_check" CHECK ("cohorts"."delivery_mode" in ('online', 'offline', 'hybrid'));--> statement-breakpoint
ALTER TABLE "enrolments" ADD CONSTRAINT "enrolments_status_check" CHECK ("enrolments"."status" in ('invited', 'pending_payment', 'enrolled', 'withdrawn', 'completed'));--> statement-breakpoint
ALTER TABLE "payment_intents" ADD CONSTRAINT "payment_intents_purpose_check" CHECK ("payment_intents"."purpose" in ('order', 'subscription', 'invoice', 'cohort'));