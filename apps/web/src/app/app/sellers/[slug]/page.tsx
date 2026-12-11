import { InAppHub } from "@/components/shared/in-app-hub";
import Public from "@/app/(public)/sellers/[slug]/page";

/** Same page as the public one, shown inside the workspace. */
export default function AppSellerProfilePage() {
  return <InAppHub><Public /></InAppHub>;
}
