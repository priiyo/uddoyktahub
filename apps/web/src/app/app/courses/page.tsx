import { InAppHub } from "@/components/shared/in-app-hub";
import { Catalogue } from "@/components/academy/catalogue";

/** P-02 course catalogue inside the workspace, so the sidebar stays (FR-LMS-001/002). */
export default function AppCoursesPage() {
  return <InAppHub><Catalogue /></InAppHub>;
}
