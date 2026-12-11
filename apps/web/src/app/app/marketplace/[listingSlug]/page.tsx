import { InAppHub } from "@/components/shared/in-app-hub";
import Public from "@/app/(public)/marketplace/[listingSlug]/page";

/** Same page as the public one, shown inside the workspace. */
export default function AppListingDetailPage() {
  return <InAppHub><Public /></InAppHub>;
}
