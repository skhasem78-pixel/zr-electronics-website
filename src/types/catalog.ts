export interface BusinessSection {
  id: string;
  name: string;
  description: string;
  categories: string[];
  isPublished: boolean;
  sortOrder: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface CatalogProduct {
  id: string;
  sectionId: string;
  category: string;
  name: string;
  price: string;
  details: string;
  photoDataUrl: string;
  isPublished: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export type InquiryStatus = 'Pending' | 'Completed';

export interface CustomerInquiry {
  id: string;
  sectionId: string;
  sectionName: string;
  customerName: string;
  phone: string;
  requirement: string;
  status: InquiryStatus;
  createdAtMs: number;
  updatedAtMs: number;
}
