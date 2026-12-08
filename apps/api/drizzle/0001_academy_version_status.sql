ALTER TABLE "course_versions" ADD COLUMN "status" text DEFAULT 'draft' NOT NULL;--> statement-breakpoint
ALTER TABLE "course_versions" ADD COLUMN "submitted_by" uuid;--> statement-breakpoint
ALTER TABLE "course_versions" ADD CONSTRAINT "course_versions_submitted_by_users_id_fk" FOREIGN KEY ("submitted_by") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "course_versions_status_idx" ON "course_versions" USING btree ("status");--> statement-breakpoint
ALTER TABLE "course_versions" ADD CONSTRAINT "course_versions_status_check" CHECK ("course_versions"."status" in ('draft', 'in_review', 'published', 'retired'));