import {
  Award, BadgeCheck, BarChart3, BookOpen, Briefcase, Building2, Calculator, ClipboardCheck, ClipboardList, Compass, CreditCard, FileSearch, FileText,
  Flag, FolderKanban, Gauge, GraduationCap, Heart, Inbox, KeyRound, LayoutDashboard, LifeBuoy, Lightbulb, ListChecks, Megaphone, MessagesSquare,
  Network, Package, PieChart, Plug, Receipt, RefreshCcw, Rocket, Scale, ScrollText, Server, Settings2, Shield, ShieldCheck, ShoppingBag, Sparkles,
  Sprout, Store, Tags, Target, Users, UsersRound, Wallet, Wrench, type LucideIcon, Landmark, CalendarCheck, FileStack, Layers, Bot, Database, Archive,
} from "lucide-react";
import { AiMark } from "@/components/shared/ai-mark";
import type { RoleCode } from "@/data/types";
import type { Bi } from "./utils";

export type NavIcon = LucideIcon | React.ComponentType<{ className?: string }>;
export type NavItem = { href: string; label: Bi; icon: NavIcon; dash?: string; exact?: boolean };
export type NavSection = { title?: Bi; items: NavItem[] };

const i = (href: string, en: string, bn: string, icon: NavIcon, dash?: string, exact?: boolean): NavItem => ({ href, label: { en, bn }, icon, dash, exact });
const s = (en: string | null, bn: string | null, items: NavItem[]): NavSection => ({ title: en && bn ? { en, bn } : undefined, items });

export const NAV: Record<Exclude<RoleCode, "VIS">, NavSection[]> = {
  ENT: [
    s(null, null, [i("/app/start", "Home", "হোম", LayoutDashboard, "D06", true), i("/app/learn/dashboard", "Learning dashboard", "শিক্ষা ড্যাশবোর্ড", Gauge, "D05"), i("/app/assistant", "Ask the assistant", "সহকারীকে জিজ্ঞেস", AiMark)]),
    s("Learn", "শিখুন", [i("/app/learn", "My courses", "আমার কোর্স", BookOpen, undefined, true), i("/programmes", "Course catalogue", "কোর্স ক্যাটালগ", Compass), i("/app/learn/certificates", "Certificates", "সনদপত্র", Award)]),
    s("Build", "গড়ুন", [i("/app/studio/dashboard", "Business Studio", "বিজনেস স্টুডিও", Lightbulb, "D09"), i("/app/start/readiness", "Readiness", "প্রস্তুতি", ClipboardCheck), i("/app/portfolio", "Portfolio", "পোর্টফোলিও", FolderKanban), i("/app/milestones", "Milestones", "মাইলফলক", Target)]),
    s("Grow", "এগিয়ে যান", [i("/app/mentors", "Mentors", "মেন্টর", UsersRound), i("/app/incubation/dashboard", "Incubation", "ইনকিউবেশন", Sprout, "D12")]),
    s("Buy", "কিনুন", [i("/marketplace", "Marketplace", "মার্কেটপ্লেস", Store), i("/app/buy/saved", "Saved", "সংরক্ষিত", Heart), i("/app/orders", "Orders", "অর্ডার", Package)]),
    s("Account", "অ্যাকাউন্ট", [i("/app/billing/subscription", "Subscription", "সাবস্ক্রিপশন", CreditCard), i("/app/billing/invoices", "Invoices", "ইনভয়েস", Receipt)]),
  ],
  TRN: [
    s(null, null, [i("/app/train", "Trainer dashboard", "প্রশিক্ষক ড্যাশবোর্ড", LayoutDashboard, "D04", true)]),
    s("Teaching", "পাঠদান", [i("/app/train/cohorts", "My cohorts", "আমার ব্যাচ", UsersRound), i("/app/train/marking", "Marking queue", "মূল্যায়ন সারি", ClipboardList), i("/app/content", "Content & courses", "কনটেন্ট ও কোর্স", BookOpen, "D16")]),
    s("Mentoring", "মেন্টরিং", [i("/app/mentoring/sessions", "Sessions & mentees", "সেশন ও মেন্টি", CalendarCheck)]),
  ],
  INS: [
    s(null, null, [i("/app/institution", "Institution dashboard", "প্রতিষ্ঠান ড্যাশবোর্ড", LayoutDashboard, "D03", true)]),
    s("Programmes", "কর্মসূচি", [i("/app/institution/programmes", "Programmes & cohorts", "কর্মসূচি ও ব্যাচ", Layers), i("/app/institution/reports", "Sponsor reports", "স্পনসর রিপোর্ট", FileText), i("/app/analytics/impact", "Impact analytics", "প্রভাব বিশ্লেষণ", PieChart, "D15"), i("/app/incubation/dashboard", "Incubation", "ইনকিউবেশন", Sprout, "D12")]),
    s("Organization", "প্রতিষ্ঠান", [i("/app/org/profile", "Profile & verification", "প্রোফাইল ও যাচাই", Building2), i("/app/org/members", "Members & roles", "সদস্য ও ভূমিকা", Users), i("/app/org/units", "Units", "ইউনিট", Network), i("/app/org/contracts", "Contracts", "চুক্তি", ScrollText)]),
    s("Purchasing", "ক্রয়", [i("/app/buy/rfqs", "RFQs", "আরএফকিউ", ClipboardList), i("/app/orders", "Orders", "অর্ডার", Package), i("/app/billing/invoices", "Invoices", "ইনভয়েস", Receipt)]),
  ],
  SME: [
    s(null, null, [i("/app/sme", "SME dashboard", "এসএমই ড্যাশবোর্ড", LayoutDashboard, "D08", true)]),
    s("Grow", "এগিয়ে যান", [i("/app/studio/dashboard", "Business Studio", "বিজনেস স্টুডিও", Lightbulb, "D09"), i("/app/studio/sme-readiness", "SME readiness", "এসএমই প্রস্তুতি", ClipboardCheck), i("/app/mentors", "Advisors & mentors", "উপদেষ্টা ও মেন্টর", UsersRound)]),
    s("Purchasing", "ক্রয়", [i("/marketplace", "Find providers", "সেবাদাতা খুঁজুন", Store), i("/app/buy/rfqs", "RFQs", "আরএফকিউ", ClipboardList), i("/app/orders", "Orders", "অর্ডার", Package), i("/app/buy/saved", "Saved", "সংরক্ষিত", Heart)]),
    s("Account", "অ্যাকাউন্ট", [i("/app/billing/subscription", "Subscription", "সাবস্ক্রিপশন", CreditCard), i("/app/billing/invoices", "Invoices", "ইনভয়েস", Receipt), i("/app/org/profile", "Business profile", "ব্যবসার প্রোফাইল", Building2), i("/app/org/members", "Team", "টিম", Users)]),
  ],
  SEL: [
    s(null, null, [i("/app/sell", "Seller dashboard", "বিক্রেতা ড্যাশবোর্ড", LayoutDashboard, "D10", true), i("/app/sell/freelancer", "Freelancer view", "ফ্রিল্যান্সার ভিউ", Briefcase, "D07")]),
    s("Sell", "বিক্রি", [i("/app/sell/listings", "Listings", "লিস্টিং", Tags), i("/app/sell/rfqs", "RFQ inbox", "আরএফকিউ ইনবক্স", Inbox), i("/app/orders", "Orders", "অর্ডার", Package), i("/app/sell/earnings", "Earnings", "আয়", Wallet)]),
    s("Profile", "প্রোফাইল", [i("/app/sell/onboarding", "Seller verification", "বিক্রেতা যাচাই", BadgeCheck), i("/app/portfolio", "Portfolio", "পোর্টফোলিও", FolderKanban), i("/app/billing/subscription", "Plan", "প্ল্যান", CreditCard)]),
  ],
  BUY: [
    s(null, null, [i("/app/buy", "Buyer dashboard", "ক্রেতা ড্যাশবোর্ড", LayoutDashboard, "D11", true)]),
    s("Sourcing", "সোর্সিং", [i("/marketplace", "Discover suppliers", "সরবরাহকারী খুঁজুন", Store), i("/app/buy/rfqs", "RFQs & quotations", "আরএফকিউ ও কোটেশন", ClipboardList), i("/app/buy/saved", "Saved", "সংরক্ষিত", Heart)]),
    s("Orders", "অর্ডার", [i("/app/orders", "Order tracking", "অর্ডার ট্র্যাকিং", Package), i("/app/billing/invoices", "Invoices & receipts", "ইনভয়েস ও রসিদ", Receipt)]),
    s("Organization", "প্রতিষ্ঠান", [i("/app/org/profile", "Company profile", "কোম্পানি প্রোফাইল", Building2), i("/app/org/members", "Team", "টিম", Users)]),
  ],
  OPS: [
    s(null, null, [i("/app/ops", "Operations dashboard", "অপারেশনস ড্যাশবোর্ড", LayoutDashboard, "D02", true)]),
    s("Trust & safety", "আস্থা ও নিরাপত্তা", [i("/app/ops/verifications", "Verifications", "যাচাই", BadgeCheck), i("/app/ops/moderation", "Moderation", "মডারেশন", ShieldCheck), i("/app/ops/reports", "Reports & complaints", "রিপোর্ট ও অভিযোগ", Flag), i("/app/ops/disputes", "Disputes", "বিরোধ", Scale)]),
    s("Marketplace", "মার্কেটপ্লেস", [i("/app/orders", "All orders", "সব অর্ডার", Package), i("/app/analytics/impact", "Analytics & impact", "বিশ্লেষণ ও প্রভাব", PieChart, "D15")]),
  ],
  FIN: [
    s(null, null, [i("/app/finance", "Finance dashboard", "ফাইন্যান্স ড্যাশবোর্ড", LayoutDashboard, "D13", true)]),
    s("Money", "অর্থ", [i("/app/finance/transactions", "Transactions", "লেনদেন", CreditCard), i("/app/finance/reconciliation", "Reconciliation", "রিকনসিলিয়েশন", RefreshCcw), i("/app/finance/refunds", "Refunds", "রিফান্ড", Receipt), i("/app/finance/adjustments", "Settlements & adjustments", "সেটেলমেন্ট ও সমন্বয়", Landmark)]),
    s("Controls", "নিয়ন্ত্রণ", [i("/app/finance/fees", "Fee schedule", "ফি তালিকা", Calculator), i("/app/admin/approvals", "Approvals (maker-checker)", "অনুমোদন (মেকার-চেকার)", ListChecks), i("/app/finance/reports", "Finance reports", "আর্থিক রিপোর্ট", FileText)]),
  ],
  SUP: [
    s(null, null, [i("/app/support/dashboard", "Support dashboard", "সাপোর্ট ড্যাশবোর্ড", LayoutDashboard, "D14", true)]),
    s("Help desk", "হেল্প ডেস্ক", [i("/app/support/console", "Ticket console", "টিকিট কনসোল", LifeBuoy), i("/app/orders", "Order lookup", "অর্ডার খোঁজা", Package)]),
  ],
  ADM: [
    s(null, null, [i("/app/admin", "Super admin", "সুপার অ্যাডমিন", LayoutDashboard, "D01", true)]),
    s("Governance", "শাসন", [i("/app/admin/users", "Users & organizations", "ব্যবহারকারী ও প্রতিষ্ঠান", Users), i("/app/admin/roles", "Roles & permissions", "ভূমিকা ও অনুমতি", KeyRound), i("/app/admin/approvals", "Approvals", "অনুমোদন", ListChecks), i("/app/audit", "Security & audit", "নিরাপত্তা ও নিরীক্ষা", Shield, "D19")]),
    s("Operations", "অপারেশনস", [i("/app/ops", "Operations", "অপারেশনস", ShieldCheck, "D02"), i("/app/finance", "Payments & finance", "পেমেন্ট ও ফাইন্যান্স", Wallet, "D13"), i("/app/analytics/impact", "Analytics & impact", "বিশ্লেষণ ও প্রভাব", PieChart, "D15")]),
    s("Content & growth", "কনটেন্ট ও প্রবৃদ্ধি", [i("/app/content", "Content & knowledge", "কনটেন্ট ও জ্ঞানভান্ডার", BookOpen, "D16"), i("/app/admin/marketing/dashboard", "Marketing & engagement", "মার্কেটিং ও এনগেজমেন্ট", Megaphone, "D17"), i("/app/admin/templates", "Message templates", "বার্তা টেমপ্লেট", MessagesSquare)]),
    s("Platform", "প্ল্যাটফর্ম", [i("/app/admin/configuration", "Configuration", "কনফিগারেশন", Settings2), i("/app/admin/taxonomy", "Categories", "ক্যাটাগরি", Tags), i("/app/admin/flags", "Feature flags", "ফিচার ফ্ল্যাগ", Flag), i("/app/admin/ai", "AI governance", "এআই শাসন", Bot), i("/app/admin/integrations/dashboard", "API & integrations", "এপিআই ও ইন্টিগ্রেশন", Plug, "D18"), i("/app/admin/devops/dashboard", "System & DevOps", "সিস্টেম ও ডেভঅপস", Server, "D20"), i("/app/admin/data", "Data & privacy", "ডেটা ও গোপনীয়তা", Database), i("/app/admin/retention", "Retention", "সংরক্ষণ নীতি", Archive)]),
  ],
  AUD: [
    s(null, null, [i("/app/audit", "Security & audit", "নিরাপত্তা ও নিরীক্ষা", LayoutDashboard, "D19", true)]),
    s("Evidence", "প্রমাণ", [i("/app/audit/log", "Audit log", "অডিট লগ", FileSearch), i("/app/audit/security", "Security events", "নিরাপত্তা ইভেন্ট", Shield), i("/app/finance/transactions", "Transactions (read-only)", "লেনদেন (শুধু-পড়া)", CreditCard), i("/app/analytics/impact", "Impact analytics", "প্রভাব বিশ্লেষণ", BarChart3, "D15")]),
  ],
};

export const SHARED_NAV: NavItem[] = [
  i("/app/notifications", "Notifications", "নোটিফিকেশন", Inbox),
  i("/app/support", "Help & support", "সহায়তা", LifeBuoy),
  i("/app/coverage", "Prototype coverage", "প্রোটোটাইপ কভারেজ", FileStack),
];

export { Rocket, Sparkles, Wrench, Package as PackageIcon, GraduationCap };
