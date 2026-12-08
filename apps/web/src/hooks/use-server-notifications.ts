"use client";
import { useCallback, useEffect, useState } from "react";
import { useApp } from "@/store";
import { apiActive, apiMarkNotificationsRead, apiNotifications, type ApiNotification } from "@/services/api";

/** In-app notifications from the API (EP-120/121), only after a real server sign-in. Refreshes every minute. */
export function useServerNotifications() {
  const lang = useApp((s) => s.lang);
  const [items, setItems] = useState<ApiNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const refresh = useCallback(() => {
    if (!apiActive()) return;
    apiNotifications(lang)
      .then((r) => {
        setItems(r.items);
        setUnread(r.unread);
      })
      .catch(() => undefined);
  }, [lang]);
  useEffect(() => {
    refresh();
    const t = setInterval(refresh, 60_000);
    return () => clearInterval(t);
  }, [refresh]);
  const markRead = (ids?: string[]) => {
    if (!apiActive()) return;
    setItems((xs) => xs.map((n) => (!ids || ids.includes(n.id) ? { ...n, readAt: n.readAt ?? new Date().toISOString() } : n)));
    setUnread((u) => (ids ? Math.max(0, u - ids.length) : 0));
    void apiMarkNotificationsRead(ids).catch(() => undefined);
  };
  return { items, unread, refresh, markRead };
}
