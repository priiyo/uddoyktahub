"use client";
import { MotionConfig } from "motion/react";
import { I18nProvider } from "@/i18n";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Toaster } from "@/components/ui/toast";
import { RouteTitle } from "@/components/shared/route-title";
import { SwRegister } from "@/components/shared/sw-register";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <I18nProvider>
        <TooltipProvider>
          {children}
          <Toaster />
          <RouteTitle />
          <SwRegister />
        </TooltipProvider>
      </I18nProvider>
    </MotionConfig>
  );
}
