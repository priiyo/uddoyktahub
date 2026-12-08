"use client";
import { create } from "zustand";

/** Opens the learning assistant side panel from anywhere in the workspace (not persisted). */
type S = { open: boolean; seed: string | null; context: string; show: (opts?: { seed?: string; context?: string }) => void; close: () => void };

export const useAssistant = create<S>((set) => ({
  open: false,
  seed: null,
  context: "workspace",
  show: (opts) => set({ open: true, seed: opts?.seed ?? null, context: opts?.context ?? "workspace" }),
  close: () => set({ open: false, seed: null }),
}));
