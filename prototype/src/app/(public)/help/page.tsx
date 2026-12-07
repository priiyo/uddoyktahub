"use client";
import { Suspense } from "react";
import { HelpCentre } from "@/components/help/help-centre";

/** P-08 Help centre (FR-ADM-006 help pages and FAQs): search, categories, accordion FAQs, article view with helpful vote. */
export default function HelpPage() {
  return <Suspense><HelpCentre /></Suspense>;
}
