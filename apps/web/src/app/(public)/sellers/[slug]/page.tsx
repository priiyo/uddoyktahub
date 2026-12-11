"use client";
import { AfterHydration } from "@/components/shared/after-hydration";
import Loading from "./loading";
import Link from "next/link";
import { useParams } from "next/navigation";
import { motion } from "motion/react";
import { BadgeCheck, Clock, MapPin, Package, Star } from "lucide-react";
import { useApp } from "@/store";
import { useI18n } from "@/i18n";
import { useHub } from "@/hooks/use-hub";
import { ListingCard, Cover } from "@/components/shared/cards";
import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty";
import { DISTRICTS_BN } from "@/data/seed/people";

/** P-05 Public seller profile (FR-MKT-001/008). */
function SellerProfileInner() {
  const hub = useHub();
  const { slug } = useParams<{ slug: string }>();
  const { tx, L, num, dec, lang, date } = useI18n();
  const st = useApp();
  const u = st.users.find((x) => x.id === `u_${slug}`);
  const ls = st.listings.filter((l) => l.sellerId === u?.id && l.status === "published");
  if (!u || ls.length === 0) return <div className="mx-auto max-w-xl px-4 py-24"><EmptyState title={tx("Seller not found", "বিক্রেতা পাওয়া যায়নি")} action={<Link href={hub.market}><Button size="sm">{tx("Marketplace", "মার্কেটপ্লেস")}</Button></Link>} /></div>;
  const reviews = st.reviews.filter((r) => r.sellerId === u.id && r.status === "published");
  const rating = ls.reduce((a, l) => a + l.rating * l.reviews, 0) / Math.max(1, ls.reduce((a, l) => a + l.reviews, 0));
  const certs = st.certificates.filter((c) => c.userId === u.id && c.status === "valid");
  return (
    <div>
      <Cover hue={ls[0].hue} seed={3} photoId={ls[0].id} src={ls[0].cover} width={1200} className="h-40 sm:h-52" />
      <div className="mx-auto max-w-[1240px] px-4 sm:px-6">
        <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="-mt-14 flex flex-col gap-4 sm:flex-row sm:items-end">
          <Avatar src={u.photo} name={u.name} hue={u.avatarHue} size={112} ring />
          <div className="flex-1 pb-2"><h1 className="flex items-center gap-2 text-[26px] font-semibold tracking-[-0.03em]">{lang === "bn" ? u.nameBn : u.name}<BadgeCheck className="h-6 w-6 text-brand-600" /></h1><p className="text-ink-600">{L(u.headline)}</p></div>
        </motion.div>
        <div className="mt-6 grid grid-cols-1 gap-6 pb-16 lg:grid-cols-[300px_1fr]">
          <Card className="h-fit space-y-3 p-5 text-[13.5px]">
            <p className="flex items-center gap-2"><Star className="h-4 w-4 fill-gold-400 text-gold-400" /><b>{dec(rating)}</b><span className="text-ink-500">{tx(`(${reviews.length} reviews)`, `(${num(reviews.length)}টি রিভিউ)`)}</span></p>
            <p className="flex items-center gap-2"><MapPin className="h-4 w-4 text-ink-400" />{lang === "bn" ? DISTRICTS_BN[u.district] ?? u.district : u.district}</p>
            <p className="flex items-center gap-2"><Package className="h-4 w-4 text-ink-400" />{tx(`${ls.reduce((a, l) => a + l.orders, 0)} orders completed`, `${num(ls.reduce((a, l) => a + l.orders, 0))}টি অর্ডার সম্পন্ন`)}</p>
            <p className="flex items-center gap-2"><Clock className="h-4 w-4 text-ink-400" />{tx(`Member since ${date(u.createdAt)}`, `${date(u.createdAt)} থেকে সদস্য`)}</p>
            {certs.length > 0 && <div className="border-t border-line pt-3"><p className="mb-1 text-[12px] font-semibold text-ink-500 uppercase">{tx("UddoyktaHub certificates", "উদ্যোক্তাহাব সনদ")}</p>{certs.map((c) => <Link key={c.id} href={`/verify-certificate?code=${c.code}`} className="block text-brand-700 hover:underline">{L(st.courses.find((x) => x.id === c.courseId)?.title ?? { en: "", bn: "" })}</Link>)}</div>}
          </Card>
          <div><h2 className="mb-3 text-[16px] font-semibold">{tx("Services & products", "সেবা ও পণ্য")}</h2><div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">{ls.map((l) => <ListingCard key={l.id} l={l} />)}</div></div>
        </div>
      </div>
    </div>
  );
}

export default function SellerProfile() {
  return <AfterHydration fallback={<Loading />}><SellerProfileInner /></AfterHydration>;
}
