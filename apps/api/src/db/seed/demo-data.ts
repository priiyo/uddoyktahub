/**
 * DEMO data only: fictional people and organizations, the same personas the web prototype uses
 * (apps/web/src/data/seed/people.ts), so a phone number signs in as the same person on both sides.
 */
export const ROLE_DEFS = [
  { code: 'VIS', en: 'Visitor', bn: 'দর্শনার্থী', scope: 'platform', privileged: false },
  { code: 'ENT', en: 'Entrepreneur / learner', bn: 'উদ্যোক্তা / শিক্ষার্থী', scope: 'platform', privileged: false },
  { code: 'TRN', en: 'Trainer / course instructor / mentor', bn: 'প্রশিক্ষক / কোর্স ইনস্ট্রাক্টর / মেন্টর', scope: 'organization', privileged: false },
  { code: 'INS', en: 'Institution / training provider', bn: 'প্রতিষ্ঠান / প্রশিক্ষণ প্রদানকারী', scope: 'organization', privileged: false },
  { code: 'SME', en: 'SME client', bn: 'এসএমই ক্লায়েন্ট', scope: 'organization', privileged: false },
  { code: 'SEL', en: 'Seller / service provider', bn: 'বিক্রেতা / সেবা প্রদানকারী', scope: 'platform', privileged: false },
  { code: 'BUY', en: 'Buyer / corporate buyer', bn: 'ক্রেতা / কর্পোরেট ক্রেতা', scope: 'platform', privileged: false },
  { code: 'OPS', en: 'Marketplace operations', bn: 'মার্কেটপ্লেস অপারেশনস', scope: 'platform', privileged: true },
  { code: 'FIN', en: 'Finance', bn: 'ফাইন্যান্স', scope: 'platform', privileged: true },
  { code: 'SUP', en: 'Support', bn: 'সাপোর্ট', scope: 'platform', privileged: true },
  { code: 'ADM', en: 'Super admin (platform)', bn: 'সুপার অ্যাডমিন (প্ল্যাটফর্ম)', scope: 'platform', privileged: true },
  { code: 'AUD', en: 'Auditor', bn: 'নিরীক্ষক', scope: 'platform', privileged: true },
] as const;

type OrgType = 'institution' | 'corporate_buyer' | 'sme' | 'seller_business' | 'training_partner' | 'platform';
type OrgStatus = 'draft' | 'submitted' | 'verified' | 'rejected' | 'suspended';
export const DEMO_ORGS: { key: string; legalName: string; tradingName: string; type: OrgType; status: OrgStatus; district: string }[] = [
  { key: 'o_platform', legalName: 'UddoyktaHub Platform', tradingName: 'উদ্যোক্তাহাব প্ল্যাটফর্ম', type: 'platform', status: 'verified', district: 'Dhaka' },
  { key: 'o_rahima', legalName: "Rahima's Nakshi Studio", tradingName: 'রহিমার নকশি স্টুডিও', type: 'seller_business', status: 'submitted', district: 'Rajshahi' },
  { key: 'o_jamuna', legalName: 'Jamuna University Entrepreneurship Centre', tradingName: 'যমুনা বিশ্ববিদ্যালয় উদ্যোক্তা কেন্দ্র', type: 'institution', status: 'verified', district: 'Dhaka' },
  { key: 'o_sonar', legalName: 'Sonar Bangla Youth Foundation', tradingName: 'সোনার বাংলা যুব ফাউন্ডেশন', type: 'institution', status: 'verified', district: 'Rajshahi' },
  { key: 'o_padma', legalName: 'Padma Skills Institute', tradingName: 'পদ্মা স্কিলস ইনস্টিটিউট', type: 'training_partner', status: 'verified', district: 'Dhaka' },
  { key: 'o_karim', legalName: 'Karim Agro Foods Ltd.', tradingName: 'করিম অ্যাগ্রো ফুডস লিমিটেড', type: 'sme', status: 'verified', district: 'Bogura' },
  { key: 'o_farhan', legalName: 'Farhan Design Lab', tradingName: 'ফারহান ডিজাইন ল্যাব', type: 'seller_business', status: 'verified', district: 'Chattogram' },
  { key: 'o_meghna', legalName: 'Meghna Textiles Ltd.', tradingName: 'মেঘনা টেক্সটাইলস লিমিটেড', type: 'corporate_buyer', status: 'verified', district: 'Gazipur' },
];

/** orgKey null = platform-wide role (no organization). */
export const DEMO_PEOPLE: { name: string; phone: string; locale: 'bn' | 'en'; roles: { role: string; org: string | null }[] }[] = [
  { name: 'Rahima Akter', phone: '01710000101', locale: 'bn', roles: [{ role: 'ENT', org: null }, { role: 'SEL', org: 'o_rahima' }, { role: 'BUY', org: 'o_rahima' }, { role: 'ENT', org: 'o_sonar' }] },
  { name: 'Tanvir Hasan', phone: '01810000202', locale: 'bn', roles: [{ role: 'TRN', org: 'o_padma' }, { role: 'TRN', org: 'o_jamuna' }] },
  { name: 'Dr. Nusrat Jahan', phone: '01910000303', locale: 'en', roles: [{ role: 'INS', org: 'o_jamuna' }, { role: 'BUY', org: 'o_jamuna' }, { role: 'INS', org: 'o_sonar' }] },
  { name: 'Karim Uddin', phone: '01610000404', locale: 'bn', roles: [{ role: 'SME', org: 'o_karim' }, { role: 'BUY', org: 'o_karim' }] },
  { name: 'Farhan Ahmed', phone: '01510000505', locale: 'en', roles: [{ role: 'SEL', org: 'o_farhan' }] },
  { name: 'Sadia Islam', phone: '01310000606', locale: 'en', roles: [{ role: 'BUY', org: 'o_meghna' }] },
  { name: 'Arif Chowdhury', phone: '01710000707', locale: 'en', roles: [{ role: 'OPS', org: null }] },
  { name: 'Shirin Sultana', phone: '01810000808', locale: 'bn', roles: [{ role: 'FIN', org: null }] },
  { name: 'Mahmud Hossain', phone: '01910000909', locale: 'bn', roles: [{ role: 'SUP', org: null }] },
  { name: 'Ayesha Rahman', phone: '01710001010', locale: 'en', roles: [{ role: 'ADM', org: null }] },
  { name: 'Jamal Sheikh', phone: '01810001111', locale: 'en', roles: [{ role: 'AUD', org: null }] },
];
