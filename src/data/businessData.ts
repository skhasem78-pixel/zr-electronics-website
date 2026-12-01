import type { BusinessSection } from '../types/catalog';

export const BUSINESS_INFO = {
  fullName: 'জেড আর ইলেকট্রনিক্স (ZR Electronics)',
  address:
    'N/16/1, North Kazipara, Ekdil Shah Road, Kazipara, Barasat-I, Barasat, North 24 Parganas, West Bengal - 700125, India',
  phoneDisplay: '+91 6290552556',
  phoneHref: 'tel:+916290552556',
  whatsappHref: 'https://wa.me/916290552556',
  email: 'skhasem78@gmail.com',
  emailHref: 'mailto:skhasem78@gmail.com',
  fleetLedgerUrl: 'https://fleetledger.zrelectronics.xyz',
  lastUpdated: 'December 1, 2026',
} as const;

export const DEFAULT_SECTIONS: BusinessSection[] = [
  {
    id: 'electronics-sales-repair',
    name: 'Electronics Sales & Hardware Repair',
    description:
      'TV, Home Theater, Transformers, and Sound Systems — retail sales and component-level hardware repair.',
    categories: ['TV & Display', 'Home Theater', 'Transformers', 'Sound Systems'],
    isPublished: true,
    sortOrder: 1,
    createdAtMs: 1733040000000,
    updatedAtMs: 1733040000000,
  },
  {
    id: 'custom-apps-development',
    name: 'Custom Mobile & Web App Development',
    description:
      'Custom Android, iOS, and Web applications tailored for business operations, including Fleet Ledger.',
    categories: ['Fleet Ledger', 'Mobile Apps', 'Web Portals'],
    isPublished: true,
    sortOrder: 2,
    createdAtMs: 1733040000000,
    updatedAtMs: 1733040000000,
  },
];

export type LegalDocType = 'privacy' | 'terms' | 'deletion';

export interface LegalSectionBlock {
  heading: string;
  body: string[];
}

export const PRIVACY_POLICY_SECTIONS: LegalSectionBlock[] = [
  {
    heading: '1. Business Identity & Scope',
    body: [
      `This Privacy Policy governs how জেড আর ইলেকট্রনিক্স (ZR Electronics), located at N/16/1, North Kazipara, Ekdil Shah Road, Kazipara, Barasat-I, Barasat, North 24 Parganas, West Bengal - 700125, India, collects, uses, stores, and protects personal and operational information across our electronics retail and repair services, this website, and our digital applications, including Fleet Ledger.`,
    ],
  },
  {
    heading: '2. Information We Collect',
    body: [
      'ZR Electronics Retail & Repair: Name, phone number, and requirement details submitted via our inquiry form, phone, WhatsApp (+91 6290552556), or email (skhasem78@gmail.com).',
      'Fleet Ledger Application: Account registration details (name, email, phone number) and business records voluntarily entered by users (vehicle details, trip logs, fuel expenses, and ledger entries).',
    ],
  },
  {
    heading: '3. Data Protection & Usage',
    body: [
      'Your data is used strictly to fulfill service inquiries, provide hardware sales/repair support, synchronize Fleet Ledger records across authorized devices, and respond to support requests. All data is transmitted over encrypted HTTPS/TLS connections. We never sell or share customer data with third-party advertisers.',
    ],
  },
  {
    heading: '4. User Rights & Account Deletion',
    body: [
      'You may request access to, correction of, or permanent deletion of your personal data and Fleet Ledger account at any time using the in-app Delete Account option or by emailing skhasem78@gmail.com (or messaging +91 6290552556 on WhatsApp). Verified requests are completed within 30 days.',
    ],
  },
];

export const TERMS_OF_SERVICE_SECTIONS: LegalSectionBlock[] = [
  {
    heading: '1. Acceptance of Terms',
    body: [
      'By purchasing electronics, requesting hardware repair services, or using software applications—including Fleet Ledger—operated by জেড আর ইলেকট্রনিক্স (ZR Electronics), you agree to these Terms of Service.',
    ],
  },
  {
    heading: '2. Electronics Sales & Repair',
    body: [
      'Hardware repairs (TV, Home Theater, Transformers, Sound Systems) are performed after diagnostic inspection and customer approval. Service warranties apply strictly to replaced components and exclude subsequent physical, liquid, or electrical surge damage.',
    ],
  },
  {
    heading: '3. Fleet Ledger & Custom Software',
    body: [
      'Users are granted a non-exclusive license to use Fleet Ledger for lawful fleet management and accounting. You retain ownership of your records and are responsible for keeping login credentials secure and verifying entered financial figures.',
    ],
  },
  {
    heading: '4. Governing Law',
    body: [
      'These terms are governed by the laws of India, subject to the jurisdiction of courts in Barasat, North 24 Parganas, West Bengal, India.',
    ],
  },
];

export const DATA_DELETION_SECTIONS: LegalSectionBlock[] = [
  {
    heading: 'Fleet Ledger & Customer Account Deletion',
    body: [
      'Users of Fleet Ledger and customers of জেড আর ইলেকট্রনিক্স (ZR Electronics) have the right to request permanent deletion of their account and stored data.',
    ],
  },
  {
    heading: 'How to Delete Your Account',
    body: [
      'Option 1 (In-App): Open Fleet Ledger, go to Settings > Account > Delete Account, and confirm your deletion request.',
      'Option 2 (Direct Request): Email skhasem78@gmail.com or message +91 6290552556 on WhatsApp with the subject "Account Deletion Request" and your registered email or phone number.',
    ],
  },
  {
    heading: 'Deletion Timeline',
    body: [
      'Upon verification, your profile, authentication details, and all Fleet Ledger vehicle, trip, and expense records are permanently deleted within 30 calendar days, except where minimal billing records are required under Indian tax law.',
    ],
  },
];
