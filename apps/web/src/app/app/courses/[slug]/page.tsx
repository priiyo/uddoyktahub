import { InAppHub } from "@/components/shared/in-app-hub";
import Public from "@/app/(public)/programmes/[slug]/page";

/** Same page as the public one, shown inside the workspace. */
export default function AppCourseDetailPage() {
  return <InAppHub><Public /></InAppHub>;
}
