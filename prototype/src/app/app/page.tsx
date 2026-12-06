"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "@/hooks/use-session";
import { ROLES } from "@/lib/rbac";
import { SkeletonRows } from "@/components/ui/skeleton";

export default function AppIndex() {
  const { role } = useSession();
  const router = useRouter();
  useEffect(() => {
    if (role) router.replace(ROLES[role].home);
  }, [role, router]);
  return <SkeletonRows rows={4} />;
}
