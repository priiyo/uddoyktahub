"use client";
import { useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { motion } from "motion/react";
import { CheckCircle2, Lock, ShieldCheck } from "lucide-react";
import { useApp } from "@/store";
import { useI18n, Code } from "@/i18n";
import { useSession } from "@/hooks/use-session";
import { PageHeader } from "@/components/shared/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty";
import { PaymentSimulator } from "@/components/shared/payment-simulator";
import { Celebrate } from "@/components/academy/celebrate";
import { recordOrderPayment } from "@/services/market";
import { serverError, syncOrders, useServerSync } from "@/services/server-sync";
import { toast } from "@/components/ui/toast";

/** Q-05 Checkout: pay a pending order through the simulated PSP (FR-PAY-002…004, SIM-11). */
export default function Checkout() {
  const { orderId } = useParams<{ orderId: string }>();
  const { tx, L, bdt, num } = useI18n();
  const { user } = useSession();
  const router = useRouter();
  const st = useApp();
  const o = st.orders.find((x) => x.id === orderId);
  const [party, setParty] = useState(false);
  useServerSync(syncOrders, []);
  if (!o || o.buyerId !== user?.id) return <EmptyState title={tx("Order not found", "অর্ডার পাওয়া যায়নি")} action={<Link href="/app/orders"><Button size="sm">{tx("My orders", "আমার অর্ডার")}</Button></Link>} />;
  const seller = st.users.find((u) => u.id === o.sellerId)!;
  const attempts = st.payments.filter((p) => p.orderId === o.id);
  const paid = o.status !== "pending_payment";
  return (
    <div className="mx-auto max-w-4xl">
      <Celebrate show={party} label={tx("Payment confirmed ✓", "পেমেন্ট নিশ্চিত ✓")} />
      <PageHeader crumbs={[{ label: tx("Orders", "অর্ডার"), href: "/app/orders" }, { label: o.code, href: `/app/orders/${o.id}` }, { label: tx("Checkout", "চেকআউট") }]} title={tx("Checkout", "চেকআউট")} />
      <div className="grid grid-cols-1 gap-5 md:grid-cols-[1fr_320px]">
        <Card className="p-5 sm:p-6">
          {paid ? (
            <motion.div initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="py-8 text-center">
              <CheckCircle2 className="mx-auto h-14 w-14 text-success-600" />
              <p className="mt-3 text-[18px] font-semibold">{tx("This order is paid", "এই অর্ডার পরিশোধিত")}</p>
              <Button className="mt-5" onClick={() => router.push(`/app/orders/${o.id}`)}>{tx("Track order", "অর্ডার ট্র্যাক করুন")}</Button>
            </motion.div>
          ) : (
            <PaymentSimulator amount={o.amount} onCancel={() => router.push(`/app/orders/${o.id}`)} onResult={async (m, outcome) => { try { await recordOrderPayment(o.id, m, outcome); } catch (e) { return toast.error(serverError(e) ?? "Payment could not be recorded"); } if (outcome === "succeeded") { setParty(true); setTimeout(() => { setParty(false); router.push(`/app/orders/${o.id}`); }, 1600); } }} />
          )}
          {attempts.length > 0 && <p className="mt-4 text-[12px] text-ink-500">{tx(`${attempts.length} previous payment attempt(s) on this order.`, `এই অর্ডারে আগের ${num(attempts.length)}টি পেমেন্ট চেষ্টা।`)}</p>}
        </Card>
        <Card className="h-fit p-5">
          <p className="text-[12px] font-semibold tracking-wide text-ink-500 uppercase">{tx("Order summary", "অর্ডারের সারাংশ")}</p>
          <p className="mt-2 font-semibold text-ink-900">{L(o.title)}</p>
          <p className="text-[12.5px] text-ink-500">{<Code v={o.code} />} · {o.tier}</p>
          <div className="mt-3 flex items-center gap-2 text-[13px]"><Avatar src={seller.photo} name={seller.name} hue={seller.avatarHue} size={24} />{seller.name}</div>
          <div className="mt-4 space-y-1.5 border-t border-line pt-4 text-[13px]"><div className="flex justify-between"><span className="text-ink-500">{tx("Package", "প্যাকেজ")}</span><span className="tabular">{bdt(o.amount)}</span></div><div className="flex justify-between"><span className="text-ink-500">{tx("Service fee", "সার্ভিস ফি")}</span><span>{tx("Paid by seller", "বিক্রেতা দেন")}</span></div><div className="flex justify-between border-t border-line pt-2 text-[15px] font-semibold"><span>{tx("Total", "মোট")}</span><span className="tabular">{bdt(o.amount)}</span></div></div>
          <p className="mt-4 flex items-start gap-1.5 text-[12px] text-ink-500"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 text-brand-600" />{tx("UddoyktaHub never stores card or wallet details and holds no balance.", "উদ্যোক্তাহাব কার্ড বা ওয়ালেটের তথ্য সংরক্ষণ করে না এবং কোনো ব্যালান্স রাখে না।")}</p>
          <p className="mt-1 flex items-start gap-1.5 text-[12px] text-ink-500"><Lock className="mt-0.5 h-3.5 w-3.5" />{tx("Simulated checkout. No money moves.", "সিমুলেটেড চেকআউট। কোনো টাকা লেনদেন হয় না।")}</p>
        </Card>
      </div>
    </div>
  );
}
