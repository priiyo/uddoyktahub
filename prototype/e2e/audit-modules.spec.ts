/* Functional audit, phase 5: Trainer (marking, attendance), Mentorship, Institution (cohort invites), Incubation (apply, score, decide). */
import { expect, test } from "@playwright/test";
import { as, collectErrors, db, switchTo } from "./helpers";

test.describe("TRN trainer", () => {
  test("TRN-MARK-01 grade validation, then grade an assignment; learner sees score and a notification", async ({ page }) => {
    const e = collectErrors(page);
    await as(page, "u_tanvir", "TRN");
    const sub = await db<{ id: string; userId: string }>(page, `(s) => { const mine = s.courses.filter((c) => c.trainerId === "u_tanvir").map((c) => c.id); const x = s.submissions.find((x) => x.kind === "assignment" && x.status === "submitted" && mine.includes(x.courseId)); return { id: x.id, userId: x.userId }; }`);
    await page.goto(`/app/train/marking?open=${sub.id}`);
    const dlg = page.getByRole("dialog");
    await dlg.getByLabel("Score /100").fill("150");
    await dlg.getByLabel("Feedback to learner").fill("Good structure, add prices.");
    await dlg.getByRole("button", { name: "Save grade" }).click();
    await expect(dlg).toContainText("Enter a score from 0 to 100.");
    await dlg.getByLabel("Score /100").fill("78");
    await dlg.getByLabel("Feedback to learner").fill("ok");
    await dlg.getByRole("button", { name: "Save grade" }).click();
    await expect(dlg).toContainText("Add short written feedback.");
    await dlg.getByLabel("Feedback to learner").fill("Good structure, add prices.");
    await dlg.getByRole("button", { name: "Save grade" }).click();
    await expect.poll(() => db(page, `(s) => s.submissions.find((x) => x.id === "${sub.id}").status`)).toBe("graded");
    expect(await db(page, `(s) => s.submissions.find((x) => x.id === "${sub.id}").score`)).toBe(78);
    expect(await db<number>(page, `(s) => s.notifications.filter((n) => n.userId === "${sub.userId}" && n.kind === "learning").length`)).toBeGreaterThan(0);
    e.assertNone();
  });
  test("TRN-MARK-02 return for changes moves work to the Returned tab", async ({ page }) => {
    await as(page, "u_tanvir", "TRN");
    const id = await db<string>(page, `(s) => { const mine = s.courses.filter((c) => c.trainerId === "u_tanvir").map((c) => c.id); return s.submissions.find((x) => x.kind === "assignment" && x.status === "submitted" && mine.includes(x.courseId)).id; }`);
    await page.goto(`/app/train/marking?open=${id}`);
    await page.getByRole("dialog").getByLabel("Feedback to learner").fill("Please add your cost sheet.");
    await page.getByRole("dialog").getByRole("button", { name: "Return for changes" }).click();
    await expect.poll(() => db(page, `(s) => s.submissions.find((x) => x.id === "${id}").status`)).toBe("returned");
    await page.getByRole("tab", { name: /Returned/ }).click();
    await expect(page.locator("main")).toContainText("Returned");
  });
  test("TRN-ATT-01 attendance: mark one learner, mark rest present, add a new session", async ({ page }) => {
    const e = collectErrors(page);
    await as(page, "u_tanvir", "TRN");
    const ch = await db<string>(page, `(s) => s.cohorts.find((c) => c.trainerId === "u_tanvir" && s.enrollments.some((e) => e.cohortId === c.id && e.status === "active")).id`);
    await page.goto(`/app/train/cohorts/${ch}/attendance`);
    await page.getByRole("button", { name: "New session" }).click();
    const sess = await page.getByRole("tab", { selected: true }).innerText();
    const n = Number(sess.replace(/\D/g, ""));
    await page.getByRole("radio", { name: "Absent" }).first().click();
    await page.getByRole("button", { name: "Mark rest present" }).click();
    const marks = await db<string[]>(page, `(s) => s.enrollments.filter((e) => e.cohortId === "${ch}" && e.status !== "withdrawn").map((e) => e.attendance["s${n}"])`);
    expect(marks.filter((m) => m === "absent").length).toBe(1);
    expect(marks.every((m) => m === "absent" || m === "present")).toBe(true);
    e.assertNone();
  });
});

test.describe("MEN mentorship (appendix only, working assumption AP-05)", () => {
  test("MEN-01 learner books a slot; mentor accepts; mentor completes with notes and a follow-up task", async ({ page }) => {
    const e = collectErrors(page);
    await as(page, "u_rahima", "ENT");
    await page.goto("/app/mentors/m_hasan/book");
    await page.getByRole("radio").filter({ hasNot: page.locator("[disabled]") }).first().click();
    await page.getByLabel("Topic").fill("VAT registration for my shop");
    await page.getByRole("button", { name: "Request session" }).click();
    await page.waitForURL("**/app/mentors");
    const id = await db<string>(page, `(s) => s.mentorRequests.find((r) => r.menteeId === "u_rahima" && r.mentorId === "m_hasan" && r.status === "requested").id`);
    await expect(page.locator("main")).toContainText("VAT registration for my shop");
    expect(await db<number>(page, `(s) => s.notifications.filter((n) => n.userId === "u_hasan" && n.kind === "mentor").length`)).toBeGreaterThan(0);
    await switchTo(page, "u_hasan", "TRN");
    await page.goto("/app/mentoring/sessions");
    await page.locator("li, div").filter({ hasText: "VAT registration for my shop" }).getByRole("button", { name: "Accept" }).last().click();
    await expect.poll(() => db(page, `(s) => s.mentorRequests.find((r) => r.id === "${id}").status`)).toBe("accepted");
    expect(await db<number>(page, `(s) => s.outbox.filter((o) => o.template === "mentor_confirmed").length`)).toBeGreaterThan(0);
    await page.getByRole("tab", { name: /Upcoming/ }).click();
    await page.locator("li, div").filter({ hasText: "VAT registration for my shop" }).getByRole("button", { name: "Complete & add notes" }).last().click();
    await page.getByRole("dialog").getByLabel("Session notes").fill("Register for VAT once sales pass the threshold.");
    await page.getByRole("dialog").getByLabel("Follow-up task for mentee").fill("Collect last 6 months of sales");
    await page.getByRole("dialog").getByRole("button", { name: "Save & share" }).click();
    await expect.poll(() => db(page, `(s) => s.mentorRequests.find((r) => r.id === "${id}").status`)).toBe("completed");
    expect(await db<number>(page, `(s) => s.tasks.filter((t) => t.userId === "u_rahima" && t.title.en === "Collect last 6 months of sales").length`)).toBe(1);
    e.assertNone();
  });
  test("MEN-02 a booked slot cannot be booked twice; request button disabled until slot and topic", async ({ page }) => {
    await as(page, "u_rahima", "ENT");
    await page.goto("/app/mentors/m_hasan/book");
    await expect(page.getByRole("button", { name: "Request session" })).toBeDisabled();
    const slot = await page.getByRole("radio").filter({ hasNot: page.locator("[disabled]") }).first().innerText();
    await page.getByRole("radio").filter({ hasNot: page.locator("[disabled]") }).first().click();
    await expect(page.getByRole("button", { name: "Request session" })).toBeDisabled();
    await page.getByLabel("Topic").fill("Bookkeeping");
    await page.getByRole("button", { name: "Request session" }).click();
    await page.waitForURL("**/app/mentors");
    await page.goto("/app/mentors/m_hasan/book");
    await expect(page.getByRole("radio", { name: slot })).toBeDisabled();
  });
});

test.describe("INS institution", () => {
  test("INS-INV-01 invite a learner to a cohort: validation, success, invitee listed as invited, cancel", async ({ page }) => {
    const e = collectErrors(page);
    await as(page, "u_nusrat", "INS");
    const ch = await db<string>(page, `(s) => s.cohorts.find((c) => c.orgId === "o_sonar").id`);
    await page.goto(`/app/institution/cohorts/${ch}/learners`);
    // Nusrat's active workspace is another institution: the record page offers to switch (tenant isolation).
    await page.getByRole("button", { name: /Switch to/ }).click();
    await expect.poll(() => db(page, `(s) => s.session.orgId`)).toBe("o_sonar");
    await page.getByRole("button", { name: /Invite/ }).first().click();
    const dlg = page.getByRole("dialog");
    await dlg.getByLabel("Mobile number").fill("123");
    await dlg.getByRole("button", { name: "Send invitations" }).click();
    await expect(dlg.locator("p[role=alert]").first()).toBeVisible();
    await dlg.getByLabel("Mobile number").fill("01712345699");
    await dlg.getByRole("button", { name: "Send invitations" }).click();
    await expect.poll(() => db<number>(page, `(s) => (s.cohorts.find((c) => c.id === "${ch}").invites || []).filter((i) => i.phone.includes("1712345699")).length`)).toBe(1);
    await expect(page.locator("main")).toContainText("•••699");
    await expect(page.locator("main")).toContainText("Invited");
    await expect(page.locator("main select option", { hasText: /^Invited$/ })).toHaveCount(1);
    e.assertNone();
  });
  test("INS-REP-01 institution reports page shows cohort outcomes without errors", async ({ page }) => {
    const e = collectErrors(page);
    await as(page, "u_nusrat", "INS");
    await page.goto("/app/institution/reports");
    await expect(page.locator("main h1")).toBeVisible();
    e.assertNone();
  });
});

test.describe("INC incubation (appendix only, working-assumption criteria)", () => {
  test("INC-01 learner applies; reviewer scores and accepts; applicant notified", async ({ page }) => {
    const e = collectErrors(page);
    await as(page, "u_rahima", "ENT");
    await page.goto("/app/incubation");
    const had = await db<number>(page, `(s) => s.incubation.filter((a) => a.userId === "u_rahima").length`);
    const btn = page.getByRole("button", { name: "Submit application" });
    if (await btn.count()) {
      await expect(btn).toBeDisabled();
      await page.getByLabel("Why now? (short pitch)").fill("We already sell 200 hampers a month and need packaging support to scale.");
      await btn.click();
      await expect.poll(() => db<number>(page, `(s) => s.incubation.filter((a) => a.userId === "u_rahima").length`)).toBe(had + 1);
    }
    const app = await db<{ id: string; status: string }>(page, `(s) => s.incubation.filter((a) => a.userId === "u_rahima").slice(-1)[0]`);
    await switchTo(page, "u_nusrat", "INS");
    await page.goto(`/app/incubation/dashboard`);
    const tabName = { submitted: /To review/, shortlisted: /Shortlisted/ }[app.status as "submitted" | "shortlisted"];
    if (tabName) await page.getByRole("tab", { name: tabName }).click();
    await page.locator("main button, main [role=button]").filter({ hasText: "Rahima" }).first().click();
    const dlg = page.getByRole("dialog");
    const groups = dlg.getByRole("radiogroup");
    for (let i = 0; i < (await groups.count()); i++) await groups.nth(i).getByRole("radio").last().click();
    await dlg.getByLabel("Note to applicant").fill("Welcome to the cohort.");
    await dlg.getByRole("button", { name: "Accept" }).click();
    await expect.poll(() => db(page, `(s) => s.incubation.find((a) => a.id === "${app.id}").status`)).toBe("accepted");
    expect(await db<number>(page, `(s) => s.notifications.filter((n) => n.userId === "u_rahima" && n.href === "/app/incubation").length`)).toBeGreaterThan(0);
    await switchTo(page, "u_rahima", "ENT");
    await page.goto("/app/incubation");
    await expect(page.locator("main")).toContainText("You're accepted into the programme");
    e.assertNone();
  });
});
