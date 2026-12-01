import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { DEFAULT_SECTIONS } from '../data/businessData';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { DEFAULT_ADMIN_PIN, hashPin, slugifyId } from '../lib/security';
import type {
  BusinessSection,
  CatalogProduct,
  CustomerInquiry,
  InquiryStatus,
} from '../types/catalog';

const STORAGE_KEYS = {
  sections: 'zr_sections_v1',
  products: 'zr_products_v1',
  inquiries: 'zr_inquiries_v1',
  pinHash: 'zr_admin_pin_hash_v1',
} as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota failures on local fallback storage
  }
}

function toMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

function mapSection(data: Record<string, unknown>, id: string): BusinessSection {
  return {
    id,
    name: String(data.name ?? ''),
    description: String(data.description ?? ''),
    categories: Array.isArray(data.categories) ? data.categories.map(String) : [],
    isPublished: Boolean(data.isPublished),
    sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 10,
    createdAtMs: toMs(data.createdAt),
    updatedAtMs: toMs(data.updatedAt),
  };
}

function mapProduct(data: Record<string, unknown>, id: string): CatalogProduct {
  return {
    id,
    sectionId: String(data.sectionId ?? ''),
    category: String(data.category ?? ''),
    name: String(data.name ?? ''),
    price: String(data.price ?? ''),
    details: String(data.details ?? ''),
    photoDataUrl: String(data.photoDataUrl ?? ''),
    isPublished: Boolean(data.isPublished),
    createdAtMs: toMs(data.createdAt),
    updatedAtMs: toMs(data.updatedAt),
  };
}

function mapInquiry(data: Record<string, unknown>, id: string): CustomerInquiry {
  return {
    id,
    sectionId: String(data.sectionId ?? ''),
    sectionName: String(data.sectionName ?? ''),
    customerName: String(data.customerName ?? ''),
    phone: String(data.phone ?? ''),
    requirement: String(data.requirement ?? ''),
    status: data.status === 'Completed' ? 'Completed' : 'Pending',
    createdAtMs: toMs(data.createdAt),
    updatedAtMs: toMs(data.updatedAt),
  };
}

export function getLocalSections(): BusinessSection[] {
  const cached = readJson<BusinessSection[]>(STORAGE_KEYS.sections, []);
  return cached.length > 0 ? cached : DEFAULT_SECTIONS;
}

export function getLocalProducts(): CatalogProduct[] {
  return readJson<CatalogProduct[]>(STORAGE_KEYS.products, []);
}

export function getLocalInquiries(): CustomerInquiry[] {
  return readJson<CustomerInquiry[]>(STORAGE_KEYS.inquiries, []);
}

export function subscribePublishedSections(
  onUpdate: (sections: BusinessSection[]) => void
): Unsubscribe {
  const initial = getLocalSections()
    .filter((s) => s.isPublished)
    .sort((a, b) => a.sortOrder - b.sortOrder);
  onUpdate(initial);

  const q = query(collection(db, 'sections'), where('isPublished', '==', true));
  return onSnapshot(
    q,
    (snapshot) => {
      if (snapshot.empty) {
        const local = getLocalSections()
          .filter((s) => s.isPublished)
          .sort((a, b) => a.sortOrder - b.sortOrder);
        onUpdate(local);
        return;
      }
      const list = snapshot.docs
        .map((d) => mapSection(d.data() as Record<string, unknown>, d.id))
        .sort((a, b) => a.sortOrder - b.sortOrder);
      writeJson(STORAGE_KEYS.sections, list);
      onUpdate(list);
    },
    (error) => {
      if (error.message.includes('Missing or insufficient permissions')) {
        handleFirestoreError(error, OperationType.LIST, 'sections');
      }
      // Offline / transient network fallback
      const local = getLocalSections()
        .filter((s) => s.isPublished)
        .sort((a, b) => a.sortOrder - b.sortOrder);
      onUpdate(local);
    }
  );
}

export function subscribePublishedProducts(
  onUpdate: (products: CatalogProduct[]) => void
): Unsubscribe {
  onUpdate(getLocalProducts().filter((p) => p.isPublished));

  const q = query(collection(db, 'products'), where('isPublished', '==', true));
  return onSnapshot(
    q,
    (snapshot) => {
      const list = snapshot.docs
        .map((d) => mapProduct(d.data() as Record<string, unknown>, d.id))
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      if (list.length > 0 || !snapshot.metadata.fromCache) {
        writeJson(STORAGE_KEYS.products, list);
        onUpdate(list);
      }
    },
    (error) => {
      if (error.message.includes('Missing or insufficient permissions')) {
        handleFirestoreError(error, OperationType.LIST, 'products');
      }
      onUpdate(getLocalProducts().filter((p) => p.isPublished));
    }
  );
}

export async function submitCustomerInquiry(input: {
  sectionId: string;
  sectionName: string;
  customerName: string;
  phone: string;
  requirement: string;
}): Promise<{ syncedToCloud: boolean }> {
  const id = slugifyId(input.customerName, 'inq');
  const now = Date.now();
  const cleanPayload = {
    id,
    sectionId: input.sectionId.slice(0, 128),
    sectionName: input.sectionName.trim().slice(0, 120),
    customerName: input.customerName.trim().slice(0, 100),
    phone: input.phone.trim().slice(0, 25),
    requirement: input.requirement.trim().slice(0, 1500),
    status: 'Pending' as const,
  };

  // Local fallback write-through
  const existingLocal = getLocalInquiries();
  const localRecord: CustomerInquiry = {
    ...cleanPayload,
    createdAtMs: now,
    updatedAtMs: now,
  };
  writeJson(STORAGE_KEYS.inquiries, [localRecord, ...existingLocal]);

  try {
    await setDoc(doc(db, 'inquiries', id), {
      ...cleanPayload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { syncedToCloud: true };
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('Missing or insufficient permissions')
    ) {
      handleFirestoreError(error, OperationType.CREATE, `inquiries/${id}`);
    }
    return { syncedToCloud: false };
  }
}

export function subscribeAdminWorkspace(handlers: {
  isCloudAdmin: boolean;
  onSections: (sections: BusinessSection[]) => void;
  onProducts: (products: CatalogProduct[]) => void;
  onInquiries: (inquiries: CustomerInquiry[]) => void;
}): () => void {
  const { isCloudAdmin, onSections, onProducts, onInquiries } = handlers;

  onSections(getLocalSections().sort((a, b) => a.sortOrder - b.sortOrder));
  onProducts(getLocalProducts().sort((a, b) => b.updatedAtMs - a.updatedAtMs));
  onInquiries(getLocalInquiries().sort((a, b) => b.createdAtMs - a.createdAtMs));

  if (!isCloudAdmin) {
    return () => {};
  }

  const unsubSections = onSnapshot(
    collection(db, 'sections'),
    async (snapshot) => {
      if (snapshot.empty) {
        // Seed starter sections and any local custom sections to Firestore
        const localSections = getLocalSections();
        for (const sec of localSections) {
          await saveSection(sec, true, true);
        }
        return;
      }
      const cloudSections = snapshot.docs
        .map((d) => mapSection(d.data() as Record<string, unknown>, d.id))
        .sort((a, b) => a.sortOrder - b.sortOrder);
      writeJson(STORAGE_KEYS.sections, cloudSections);
      onSections(cloudSections);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'sections');
    }
  );

  const unsubProducts = onSnapshot(
    collection(db, 'products'),
    (snapshot) => {
      const cloudProducts = snapshot.docs
        .map((d) => mapProduct(d.data() as Record<string, unknown>, d.id))
        .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
      writeJson(STORAGE_KEYS.products, cloudProducts);
      onProducts(cloudProducts);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'products');
    }
  );

  const unsubInquiries = onSnapshot(
    collection(db, 'inquiries'),
    (snapshot) => {
      const cloudInquiries = snapshot.docs
        .map((d) => mapInquiry(d.data() as Record<string, unknown>, d.id))
        .sort((a, b) => b.createdAtMs - a.createdAtMs);
      writeJson(STORAGE_KEYS.inquiries, cloudInquiries);
      onInquiries(cloudInquiries);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, 'inquiries');
    }
  );

  return () => {
    unsubSections();
    unsubProducts();
    unsubInquiries();
  };
}

export async function syncLocalDraftsToCloud(): Promise<void> {
  try {
    const existingSnap = await getDocs(collection(db, 'sections'));
    const existingIds = new Set(existingSnap.docs.map((d) => d.id));
    for (const sec of getLocalSections()) {
      if (!existingIds.has(sec.id)) {
        await saveSection(sec, true, true);
      }
    }

    const prodSnap = await getDocs(collection(db, 'products'));
    const prodIds = new Set(prodSnap.docs.map((d) => d.id));
    for (const prod of getLocalProducts()) {
      if (!prodIds.has(prod.id)) {
        await saveProduct(prod, true, true);
      }
    }
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('Missing or insufficient permissions')
    ) {
      handleFirestoreError(error, OperationType.WRITE, 'sections');
    }
  }
}

export async function saveSection(
  section: Omit<BusinessSection, 'createdAtMs' | 'updatedAtMs'> & {
    createdAtMs?: number;
    updatedAtMs?: number;
  },
  isCloudAdmin: boolean,
  isNewOverride?: boolean
): Promise<void> {
  const now = Date.now();
  const local = getLocalSections();
  const existsLocal = local.some((s) => s.id === section.id);
  const fullSection: BusinessSection = {
    id: section.id,
    name: section.name.trim().slice(0, 120),
    description: section.description.trim().slice(0, 500),
    categories: section.categories
      .map((c) => c.trim().slice(0, 80))
      .filter(Boolean)
      .slice(0, 20),
    isPublished: section.isPublished,
    sortOrder: section.sortOrder,
    createdAtMs: section.createdAtMs ?? now,
    updatedAtMs: now,
  };

  const nextLocal = existsLocal
    ? local.map((s) => (s.id === fullSection.id ? fullSection : s))
    : [...local, fullSection];
  writeJson(STORAGE_KEYS.sections, nextLocal);

  if (!isCloudAdmin) return;

  const ref = doc(db, 'sections', fullSection.id);
  try {
    const isCreate = isNewOverride ?? !existsLocal;
    if (isCreate) {
      await setDoc(ref, {
        id: fullSection.id,
        name: fullSection.name,
        description: fullSection.description,
        categories: fullSection.categories,
        isPublished: fullSection.isPublished,
        sortOrder: fullSection.sortOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          id: fullSection.id,
          name: fullSection.name,
          description: fullSection.description,
          categories: fullSection.categories,
          isPublished: fullSection.isPublished,
          sortOrder: fullSection.sortOrder,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          name: fullSection.name,
          description: fullSection.description,
          categories: fullSection.categories,
          isPublished: fullSection.isPublished,
          sortOrder: fullSection.sortOrder,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `sections/${fullSection.id}`);
  }
}

export async function deleteSectionById(
  sectionId: string,
  isCloudAdmin: boolean
): Promise<void> {
  const nextSections = getLocalSections().filter((s) => s.id !== sectionId);
  writeJson(STORAGE_KEYS.sections, nextSections);

  const nextProducts = getLocalProducts().filter((p) => p.sectionId !== sectionId);
  writeJson(STORAGE_KEYS.products, nextProducts);

  if (!isCloudAdmin) return;

  try {
    await deleteDoc(doc(db, 'sections', sectionId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `sections/${sectionId}`);
  }
}

export async function saveProduct(
  product: Omit<CatalogProduct, 'createdAtMs' | 'updatedAtMs'> & {
    createdAtMs?: number;
    updatedAtMs?: number;
  },
  isCloudAdmin: boolean,
  isNewOverride?: boolean
): Promise<void> {
  const now = Date.now();
  const local = getLocalProducts();
  const existsLocal = local.some((p) => p.id === product.id);
  const fullProduct: CatalogProduct = {
    id: product.id,
    sectionId: product.sectionId,
    category: product.category.trim().slice(0, 80) || 'General',
    name: product.name.trim().slice(0, 140),
    price: product.price.trim().slice(0, 40),
    details: product.details.trim().slice(0, 1000),
    photoDataUrl: product.photoDataUrl.slice(0, 350000),
    isPublished: product.isPublished,
    createdAtMs: product.createdAtMs ?? now,
    updatedAtMs: now,
  };

  const nextLocal = existsLocal
    ? local.map((p) => (p.id === fullProduct.id ? fullProduct : p))
    : [fullProduct, ...local];
  writeJson(STORAGE_KEYS.products, nextLocal);

  if (!isCloudAdmin) return;

  const ref = doc(db, 'products', fullProduct.id);
  try {
    const isCreate = isNewOverride ?? !existsLocal;
    if (isCreate) {
      await setDoc(ref, {
        id: fullProduct.id,
        sectionId: fullProduct.sectionId,
        category: fullProduct.category,
        name: fullProduct.name,
        price: fullProduct.price,
        details: fullProduct.details,
        photoDataUrl: fullProduct.photoDataUrl,
        isPublished: fullProduct.isPublished,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, {
          id: fullProduct.id,
          sectionId: fullProduct.sectionId,
          category: fullProduct.category,
          name: fullProduct.name,
          price: fullProduct.price,
          details: fullProduct.details,
          photoDataUrl: fullProduct.photoDataUrl,
          isPublished: fullProduct.isPublished,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          category: fullProduct.category,
          name: fullProduct.name,
          price: fullProduct.price,
          details: fullProduct.details,
          photoDataUrl: fullProduct.photoDataUrl,
          isPublished: fullProduct.isPublished,
          updatedAt: serverTimestamp(),
        });
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `products/${fullProduct.id}`);
  }
}

export async function deleteProductById(
  productId: string,
  isCloudAdmin: boolean
): Promise<void> {
  const nextProducts = getLocalProducts().filter((p) => p.id !== productId);
  writeJson(STORAGE_KEYS.products, nextProducts);

  if (!isCloudAdmin) return;

  try {
    await deleteDoc(doc(db, 'products', productId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
  }
}

export async function updateInquiryStatus(
  inquiryId: string,
  status: InquiryStatus,
  isCloudAdmin: boolean
): Promise<void> {
  const now = Date.now();
  const next = getLocalInquiries().map((inq) =>
    inq.id === inquiryId ? { ...inq, status, updatedAtMs: now } : inq
  );
  writeJson(STORAGE_KEYS.inquiries, next);

  if (!isCloudAdmin) return;

  try {
    await updateDoc(doc(db, 'inquiries', inquiryId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `inquiries/${inquiryId}`);
  }
}

export async function deleteInquiryById(
  inquiryId: string,
  isCloudAdmin: boolean
): Promise<void> {
  const next = getLocalInquiries().filter((inq) => inq.id !== inquiryId);
  writeJson(STORAGE_KEYS.inquiries, next);

  if (!isCloudAdmin) return;

  try {
    await deleteDoc(doc(db, 'inquiries', inquiryId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `inquiries/${inquiryId}`);
  }
}

export async function verifyAdminPin(pin: string, isCloudAdmin: boolean): Promise<boolean> {
  const candidateHash = await hashPin(pin);
  let activeHash = window.localStorage.getItem(STORAGE_KEYS.pinHash);

  if (isCloudAdmin) {
    try {
      const snap = await getDoc(doc(db, 'settings', 'admin'));
      if (snap.exists() && typeof snap.data()?.pinHash === 'string') {
        activeHash = snap.data().pinHash as string;
        window.localStorage.setItem(STORAGE_KEYS.pinHash, activeHash);
      }
    } catch {
      // Fallback to local hash if unavailable
    }
  }

  if (!activeHash) {
    activeHash = await hashPin(DEFAULT_ADMIN_PIN);
  }
  return candidateHash === activeHash;
}

export async function updateAdminPin(
  newPin: string,
  isCloudAdmin: boolean
): Promise<void> {
  const nextHash = await hashPin(newPin);
  window.localStorage.setItem(STORAGE_KEYS.pinHash, nextHash);

  if (!isCloudAdmin) return;

  try {
    await setDoc(doc(db, 'settings', 'admin'), {
      pinHash: nextHash,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'settings/admin');
  }
}
