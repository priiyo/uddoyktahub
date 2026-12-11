"use client";
import { Suspense } from "react";
import { InAppHub } from "@/components/shared/in-app-hub";
import { MarketPage } from "@/components/marketplace/market-page";

/** P-03 marketplace inside the workspace, so the sidebar stays (FR-MKT-006/007). */
export default function AppMarketplacePage() { return <InAppHub><Suspense><MarketPage /></Suspense></InAppHub>; }
