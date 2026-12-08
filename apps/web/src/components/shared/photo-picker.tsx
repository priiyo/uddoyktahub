"use client";
import { useRef } from "react";
import { Camera, Trash2 } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { Avatar } from "@/components/ui/avatar";
import { toast } from "@/components/ui/toast";
import { audit } from "@/services/core";
import type { User } from "@/data/types";

/** Square-crop an image file to a small JPEG data URL. */
function squareCrop(file: File, size = 256): Promise<string> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const s = Math.min(img.width, img.height);
      const c = document.createElement("canvas");
      c.width = c.height = size;
      c.getContext("2d")!.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size);
      URL.revokeObjectURL(url);
      res(c.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = rej;
    img.src = url;
  });
}

/** Profile photo for any account (FR-IAM-010 profile management). DEMO: stored in this browser only. */
export function PhotoPicker({ user, size = 88 }: { user: User; size?: number }) {
  const { tx } = useI18n();
  const st = useApp();
  const input = useRef<HTMLInputElement>(null);
  async function pick(f: File) {
    if (!f.type.startsWith("image/")) return toast.error(tx("Choose an image file", "একটি ছবি ফাইল বাছুন"));
    const photo = await squareCrop(f);
    st.patch("users", user.id, { photo });
    audit("profile.photo", "user", user.id);
    toast.success(tx("Profile photo updated", "প্রোফাইল ছবি হালনাগাদ হয়েছে"));
  }
  return (
    <div className="flex items-center gap-4">
      <button type="button" onClick={() => input.current?.click()} className="group relative shrink-0 rounded-full" aria-label={tx("Change profile photo", "প্রোফাইল ছবি বদলান")}>
        <Avatar src={user.photo} name={user.name} hue={user.avatarHue} size={size} />
        <span className="absolute inset-0 flex items-center justify-center rounded-full bg-night-900/0 text-white opacity-0 transition group-hover:bg-night-900/45 group-hover:opacity-100"><Camera className="h-5 w-5" /></span>
        <span className="absolute -right-0.5 -bottom-0.5 flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-white ring-2 ring-surface"><Camera className="h-3.5 w-3.5" /></span>
      </button>
      <div className="min-w-0">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => input.current?.click()} className="rounded-full border border-line px-3 py-1.5 text-[12.5px] font-semibold text-ink-800 hover:bg-ink-50">{user.photo ? tx("Change photo", "ছবি বদলান") : tx("Add a photo", "ছবি যোগ করুন")}</button>
          {user.photo && <button type="button" onClick={() => { st.patch("users", user.id, { photo: undefined }); audit("profile.photo_remove", "user", user.id); }} className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-[12.5px] font-medium text-danger-600 hover:bg-danger-50"><Trash2 className="h-3.5 w-3.5" />{tx("Remove", "সরান")}</button>}
        </div>
        <p className="mt-1.5 text-[11.5px] text-ink-400">{tx("Square crop. Shown in menus, orders, messages and your public profile. DEMO: stored in this browser only.", "বর্গাকারে কাটা হয়। মেনু, অর্ডার, বার্তা ও পাবলিক প্রোফাইলে দেখায়। ডেমো: শুধু এই ব্রাউজারে।")}</p>
      </div>
      <input ref={input} type="file" accept="image/*" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) pick(f); e.target.value = ""; }} />
    </div>
  );
}
