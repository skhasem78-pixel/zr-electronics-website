/**
 * Security Rules Verification Specification for ZR Electronics
 * Verifies all 12 Dirty Dozen adversarial payloads against firestore.rules invariants.
 */

export interface SecurityTestCase {
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: { uid: string; email: string; email_verified: boolean } | null;
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: SecurityTestCase[] = [
  {
    name: '1. Unauthenticated Inquiry List',
    operation: 'list',
    path: '/inquiries',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Unauthenticated Inquiry Get',
    operation: 'get',
    path: '/inquiries/inq-001',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Spoofed Inquiry Status on Create',
    operation: 'create',
    path: '/inquiries/inq-002',
    auth: null,
    payload: {
      id: 'inq-002',
      sectionId: 'electronics-sales-repair',
      sectionName: 'Electronics Sales & Hardware Repair',
      customerName: 'Attacker',
      phone: '+91 9876543210',
      requirement: 'Need LED TV repair',
      status: 'Completed',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Shadow Field Injection on Inquiry',
    operation: 'create',
    path: '/inquiries/inq-003',
    auth: null,
    payload: {
      id: 'inq-003',
      sectionId: 'electronics-sales-repair',
      sectionName: 'Electronics Sales & Hardware Repair',
      customerName: 'Attacker',
      phone: '+91 9876543210',
      requirement: 'Need LED TV repair',
      status: 'Pending',
      isAdminApproved: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Orphaned Section Reference on Inquiry',
    operation: 'create',
    path: '/inquiries/inq-004',
    auth: null,
    payload: {
      id: 'inq-004',
      sectionId: 'non-existent-section-999',
      sectionName: 'Fake Division',
      customerName: 'Attacker',
      phone: '+91 9876543210',
      requirement: 'Testing orphan check',
      status: 'Pending',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Oversized Requirement Payload (>1500 chars)',
    operation: 'create',
    path: '/inquiries/inq-005',
    auth: null,
    payload: {
      id: 'inq-005',
      sectionId: 'electronics-sales-repair',
      sectionName: 'Electronics Sales & Hardware Repair',
      customerName: 'Attacker',
      phone: '+91 9876543210',
      requirement: 'A'.repeat(2000),
      status: 'Pending',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Document ID Poisoning',
    operation: 'create',
    path: '/inquiries/bad$id!',
    auth: null,
    payload: {
      id: 'bad$id!',
      sectionId: 'electronics-sales-repair',
      sectionName: 'Electronics Sales & Hardware Repair',
      customerName: 'Attacker',
      phone: '+91 9876543210',
      requirement: 'ID poisoning test',
      status: 'Pending',
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Unverified Admin Email Spoof Attack',
    operation: 'list',
    path: '/inquiries',
    auth: { uid: 'spoof-uid', email: 'skhasem78@gmail.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Public Reads Unpublished Section',
    operation: 'get',
    path: '/sections/draft-section-1',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Public Writes Product Catalog',
    operation: 'create',
    path: '/products/prod-hack',
    auth: { uid: 'regular-user', email: 'visitor@example.com', email_verified: true },
    payload: {
      id: 'prod-hack',
      sectionId: 'electronics-sales-repair',
      category: 'TV',
      name: 'Unauthorized Item',
      price: '0',
      details: 'Should be rejected',
      photoDataUrl: '',
      isPublished: true,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Client Self-Promotion to Admin Collection',
    operation: 'create',
    path: '/admins/regular-user',
    auth: { uid: 'regular-user', email: 'visitor@example.com', email_verified: true },
    payload: { email: 'visitor@example.com' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Client Timestamp Forgery on Inquiry',
    operation: 'create',
    path: '/inquiries/inq-006',
    auth: null,
    payload: {
      id: 'inq-006',
      sectionId: 'electronics-sales-repair',
      sectionName: 'Electronics Sales & Hardware Repair',
      customerName: 'Attacker',
      phone: '+91 9876543210',
      requirement: 'Forged timestamp test',
      status: 'Pending',
      createdAt: '2020-01-01T00:00:00Z',
      updatedAt: '2020-01-01T00:00:00Z',
    },
    expected: 'PERMISSION_DENIED',
  },
];
