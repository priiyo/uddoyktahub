"use client";
import { useState } from "react";
import { useI18n } from "@/i18n";
import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Field, Textarea } from "@/components/ui/form";

/** Reusable confirm-with-note dialog used by staff queues. Notes are written to the audit trail. */
export function DecisionDialog({ open, onClose, title, description, confirm, tone = "primary", requireNote = true, onConfirm, children }: { open: boolean; onClose: () => void; title: string; description?: string; confirm: string; tone?: "primary" | "danger"; requireNote?: boolean; onConfirm: (note: string) => void; children?: React.ReactNode }) {
  const { tx } = useI18n();
  const [note, setNote] = useState("");
  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) { setNote(""); onClose(); } }} size="sm" title={title} description={description}
      footer={<><Button variant="ghost" onClick={() => { setNote(""); onClose(); }}>{tx("Cancel", "বাতিল")}</Button><Button variant={tone} disabled={requireNote && note.trim().length < 3} onClick={() => { onConfirm(note.trim()); setNote(""); }}>{confirm}</Button></>}>
      <div className="space-y-3">
        {children}
        <Field label={tx("Note (saved to audit log)", "নোট (অডিট লগে সংরক্ষিত)")} required={requireNote}><Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      </div>
    </Dialog>
  );
}
