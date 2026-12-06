"use client";
import { useI18n } from "@/i18n";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { SimNotice } from "@/components/ui/demo";
import { PERMISSIONS, ROLES } from "@/lib/rbac";
import type { RoleCode } from "@/data/types";

const ORDER: RoleCode[] = ["VIS", "ENT", "TRN", "INS", "SME", "SEL", "BUY", "OPS", "FIN", "SUP", "ADM", "AUD"];

/** X-08 Roles and permissions: shows the PROPOSED matrix. Inferred cells are never treated as approved (AP-08). */
export default function Roles() {
  const { tx, L } = useI18n();
  const cell = (v: string) => (v === "Y" ? "bg-success-50 text-success-700" : v === "N" || v === "—" ? "text-ink-300" : "bg-warning-50 text-warning-700");
  return (
    <div>
      <PageHeader title={tx("Roles and permissions", "ভূমিকা ও অনুমতি")} subtitle={tx("All 12 SRS user classes. One account can hold several roles, scoped to an organisation.", "SRS-এর ১২টি ব্যবহারকারী শ্রেণি। একটি অ্যাকাউন্টে প্রতিষ্ঠানভিত্তিক একাধিক ভূমিকা থাকতে পারে।")} />
      <SimNotice tone="info" className="mb-4">{tx("PROPOSED matrix, not approved. The printed SRS Appendix A matrix is misaligned (no SME column, Auditor blank), so several cells are inferred. Pending decision AP-08. The prototype's route guard follows this proposal.", "প্রস্তাবিত ম্যাট্রিক্স, অনুমোদিত নয়। মুদ্রিত SRS পরিশিষ্ট A-এর ম্যাট্রিক্স অসামঞ্জস্যপূর্ণ (এসএমই কলাম নেই, নিরীক্ষক ফাঁকা), তাই কয়েকটি ঘর অনুমিত। AP-08 সিদ্ধান্তের অপেক্ষায়। প্রোটোটাইপের রুট গার্ড এই প্রস্তাব মেনে চলে।")}</SimNotice>
      <Card className="overflow-x-auto">
        <table className="w-full min-w-[980px] text-[12.5px]">
          <thead><tr className="border-b border-line bg-ink-50/60 text-left text-ink-500"><th className="sticky left-0 bg-ink-50 px-4 py-2.5 font-medium">{tx("Capability", "সক্ষমতা")}</th>{ORDER.map((r) => <th key={r} className="px-2 py-2.5 text-center font-medium" title={L(ROLES[r].name)}>{L(ROLES[r].short)}</th>)}<th className="px-3 py-2.5 font-medium">{tx("Basis", "ভিত্তি")}</th></tr></thead>
          <tbody className="divide-y divide-line">{PERMISSIONS.map((p) => <tr key={p.capability}><td className="sticky left-0 bg-surface px-4 py-2 font-medium text-ink-900">{p.capability}</td>{ORDER.map((r) => <td key={r} className="px-1 py-1.5 text-center"><span className={`inline-block min-w-[34px] rounded px-1 py-0.5 text-[11px] font-semibold ${cell(p.values[r] ?? "—")}`}>{p.values[r] ?? "—"}</span></td>)}<td className="px-3 py-2 text-[11.5px] text-ink-500">{p.basis}</td></tr>)}</tbody>
        </table>
      </Card>
      <p className="mt-3 text-[12px] text-ink-500">{tx("Y = allowed · N = not allowed · other values = scoped or conditional (see basis). Green/amber colouring is visual only.", "Y = অনুমোদিত · N = অনুমোদিত নয় · অন্য মান = সীমিত বা শর্তসাপেক্ষ (ভিত্তি দেখুন)। রং শুধু দৃশ্যমানতার জন্য।")}</p>
    </div>
  );
}
