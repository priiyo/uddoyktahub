"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { onDemoReset } from "@/store";

export type ChatMsg = { id: string; who: "me" | "ai"; text: string; logId?: string; rated?: "up" | "down"; reported?: boolean; hid?: boolean };
export type Chat = { id: string; userId: string; title: string; at: string; msgs: ChatMsg[] };

/** Learner's assistant conversations, kept on this device (DEMO). */
type S = {
  chats: Chat[];
  /** Conversation open now, shared by the home card and the full page. */
  current: string | null;
  setCurrent: (id: string | null) => void;
  add: (c: Chat) => void;
  push: (chatId: string, m: ChatMsg) => void;
  patchMsg: (chatId: string, msgId: string, p: Partial<ChatMsg>) => void;
};

export const useAiChats = create<S>()(
  persist(
    (set) => ({
      chats: [],
      current: null,
      setCurrent: (id) => set({ current: id }),
      add: (c) => set((s) => ({ chats: [c, ...s.chats] })),
      push: (chatId, m) => set((s) => ({ chats: s.chats.map((c) => (c.id === chatId ? { ...c, at: new Date().toISOString(), msgs: [...c.msgs, m] } : c)) })),
      patchMsg: (chatId, msgId, p) => set((s) => ({ chats: s.chats.map((c) => (c.id === chatId ? { ...c, msgs: c.msgs.map((m) => (m.id === msgId ? { ...m, ...p } : m)) } : c)) })),
    }),
    { name: "uddoyktahub-ai-chats" },
  ),
);

// "Reset demo" reseeds the data (and the AI logs these chats point to), so the device's chat history is cleared with it.
onDemoReset(() => useAiChats.setState({ chats: [], current: null }));
