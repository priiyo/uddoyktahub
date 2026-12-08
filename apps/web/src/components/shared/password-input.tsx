"use client";
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useI18n } from "@/i18n";
import { Input } from "@/components/ui/form";

/** Password field with a show/hide toggle (same control as the sign-in form). */
export function PasswordInput(props: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> & { leading?: React.ReactNode }) {
  const { tx } = useI18n();
  const [show, setShow] = useState(false);
  return (
    <Input
      {...props}
      type={show ? "text" : "password"}
      trailing={
        <button type="button" onClick={() => setShow(!show)} className="rounded p-1 text-ink-400 hover:text-ink-700" aria-label={show ? tx("Hide password", "পাসওয়ার্ড লুকান") : tx("Show password", "পাসওয়ার্ড দেখান")}>
          {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      }
    />
  );
}
