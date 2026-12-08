import type { Database } from '../database.module.js';
import { notificationTemplates } from '../schema/index.js';

/** Version-1 message templates (FR-COM-004). Admins edit them later as new versions; seeding never overwrites. */
const T: [code: string, en: string, bn: string][] = [
  [
    'mentorship.requested',
    'New mentoring request: {topic}',
    'নতুন মেন্টরিং অনুরোধ: {topic}',
  ],
  [
    'mentorship.confirmed',
    'Your mentoring session is confirmed: {topic}',
    'আপনার মেন্টরিং সেশন নিশ্চিত হয়েছে: {topic}',
  ],
  [
    'mentorship.declined',
    'Your mentoring request was declined: {topic}',
    'আপনার মেন্টরিং অনুরোধ গ্রহণ করা হয়নি: {topic}',
  ],
  [
    'mentorship.completed',
    'Mentoring session completed: {topic}',
    'মেন্টরিং সেশন সম্পন্ন: {topic}',
  ],
  [
    'mentorship.cancelled',
    'Mentoring session cancelled: {topic}',
    'মেন্টরিং সেশন বাতিল: {topic}',
  ],
  [
    'incubation.shortlisted',
    'Your incubation application is shortlisted',
    'আপনার ইনকিউবেশন আবেদন সংক্ষিপ্ত তালিকায়',
  ],
  [
    'incubation.accepted',
    'Your incubation application is accepted',
    'আপনার ইনকিউবেশন আবেদন গৃহীত হয়েছে',
  ],
  [
    'incubation.rejected',
    'Your incubation application was not accepted',
    'আপনার ইনকিউবেশন আবেদন গৃহীত হয়নি',
  ],
  [
    'offer.approved',
    'Your mentor approved your offer',
    'আপনার মেন্টর অফার অনুমোদন করেছেন',
  ],
  [
    'offer.returned',
    'Your mentor returned your offer with notes',
    'আপনার মেন্টর মন্তব্যসহ অফার ফেরত দিয়েছেন',
  ],
  [
    'role.granted',
    'You have a new role: {role}',
    'আপনি নতুন ভূমিকা পেয়েছেন: {role}',
  ],
  [
    'approval.approved',
    'Your request was approved: {action}',
    'আপনার অনুরোধ অনুমোদিত: {action}',
  ],
  [
    'approval.rejected',
    'Your request was rejected: {action}',
    'আপনার অনুরোধ প্রত্যাখ্যাত: {action}',
  ],
  [
    'data_request.completed',
    'Your data request is complete: {kind}',
    'আপনার ডেটা অনুরোধ সম্পন্ন: {kind}',
  ],
  [
    'ticket.assign',
    'Support is looking at your ticket: {subject}',
    'সাপোর্ট আপনার টিকিট দেখছে: {subject}',
  ],
  [
    'ticket.comment',
    'New reply on your ticket: {subject}',
    'আপনার টিকিটে নতুন উত্তর: {subject}',
  ],
  [
    'ticket.escalate',
    'Your ticket was escalated: {subject}',
    'আপনার টিকিট অগ্রাধিকার পেয়েছে: {subject}',
  ],
  [
    'ticket.wait',
    'Support needs more information: {subject}',
    'সাপোর্ট আরও তথ্য চায়: {subject}',
  ],
  [
    'ticket.resolve',
    'Your ticket is resolved: {subject}',
    'আপনার টিকিটের সমাধান হয়েছে: {subject}',
  ],
  [
    'ticket.close',
    'Your ticket is closed: {subject}',
    'আপনার টিকিট বন্ধ হয়েছে: {subject}',
  ],
  [
    'ticket.reopen',
    'Your ticket was reopened: {subject}',
    'আপনার টিকিট আবার খোলা হয়েছে: {subject}',
  ],
];

export async function seedTemplates(db: Database) {
  const rows: (typeof notificationTemplates.$inferInsert)[] = T.flatMap(
    ([code, en, bn]) => [
      {
        code,
        channel: 'in_app' as const,
        locale: 'en' as const,
        subject: en,
        body: en,
        version: 1,
        isOtp: false,
      },
      {
        code,
        channel: 'in_app' as const,
        locale: 'bn' as const,
        subject: bn,
        body: bn,
        version: 1,
        isOtp: false,
      },
    ],
  );
  rows.push(
    {
      code: 'auth.otp',
      channel: 'sms',
      locale: 'en',
      subject: 'Sign-in code',
      body: 'Your UddoyktaHub code is {code}. It expires in {minutes} minutes. Never share it.',
      version: 1,
      isOtp: true,
    },
    {
      code: 'auth.otp',
      channel: 'sms',
      locale: 'bn',
      subject: 'সাইন-ইন কোড',
      body: 'আপনার উদ্যোক্তাহাব কোড {code}। {minutes} মিনিটে মেয়াদ শেষ। কাউকে জানাবেন না।',
      version: 1,
      isOtp: true,
    },
  );
  await db.insert(notificationTemplates).values(rows).onConflictDoNothing();
}
