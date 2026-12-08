ALTER TABLE "incubation_applications" ADD COLUMN "applicant_user_id" uuid;--> statement-breakpoint
ALTER TABLE "incubation_applications" ADD COLUMN "pitch" text;--> statement-breakpoint
ALTER TABLE "incubation_applications" ADD COLUMN "scores" jsonb;--> statement-breakpoint
ALTER TABLE "incubation_applications" ADD COLUMN "total_score" integer;--> statement-breakpoint
ALTER TABLE "incubation_applications" ADD COLUMN "decision_note" text;--> statement-breakpoint
ALTER TABLE "incubation_applications" ADD COLUMN "reviewed_by" uuid;--> statement-breakpoint
ALTER TABLE "incubation_applications" ADD COLUMN "decided_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "incubation_applications" ADD CONSTRAINT "incubation_applications_applicant_user_id_users_id_fk" FOREIGN KEY ("applicant_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "incubation_applications" ADD CONSTRAINT "incubation_applications_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;