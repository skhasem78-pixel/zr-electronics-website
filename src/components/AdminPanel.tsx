import { useState, useEffect, type FormEvent, type ChangeEvent } from 'react';
import {
  Plus,
  Trash2,
  Edit3,
  MessageSquare,
  CheckCircle2,
  Clock,
  KeyRound,
  LogOut,
  Upload,
  Cloud,
  X,
} from 'lucide-react';
import { signInWithPopup, signOut, type User } from 'firebase/auth';
import { auth, googleProvider } from '../lib/firebase';
import { compressImageFile, formatWhatsAppNumber, slugifyId } from '../lib/security';
import {
  deleteInquiryById,
  deleteProductById,
  deleteSectionById,
  saveProduct,
  saveSection,
  subscribeAdminWorkspace,
  syncLocalDraftsToCloud,
  updateAdminPin,
  updateInquiryStatus,
  verifyAdminPin,
} from '../services/storeService';
import type {
  BusinessSection,
  CatalogProduct,
  CustomerInquiry,
} from '../types/catalog';

interface AdminPanelProps {
  currentUser: User | null;
  isCloudAdmin: boolean;
  onLockExit: () => void;
}

export function AdminPanel({
  currentUser,
  isCloudAdmin,
  onLockExit,
}: AdminPanelProps) {
  const [sections, setSections] = useState<BusinessSection[]>([]);
  const [products, setProducts] = useState<CatalogProduct[]>([]);
  const [inquiries, setInquiries] = useState<CustomerInquiry[]>([]);
  const [selectedSectionId, setSelectedSectionId] = useState<string>('');
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // New Section Form
  const [showAddSection, setShowAddSection] = useState(false);
  const [newSecName, setNewSecName] = useState('');
  const [newSecDesc, setNewSecDesc] = useState('');
  const [newSecCats, setNewSecCats] = useState('');

  // Edit Current Section Form
  const [editSecName, setEditSecName] = useState('');
  const [editSecDesc, setEditSecDesc] = useState('');
  const [editSecPublished, setEditSecPublished] = useState(true);
  const [newCategoryInput, setNewCategoryInput] = useState('');

  // Product Form (Add / Edit)
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [prodCategory, setProdCategory] = useState('');
  const [prodName, setProdName] = useState('');
  const [prodPrice, setProdPrice] = useState('');
  const [prodDetails, setProdDetails] = useState('');
  const [prodPhoto, setProdPhoto] = useState('');
  const [prodPublished, setProdPublished] = useState(true);
  const [isCompressingPhoto, setIsCompressingPhoto] = useState(false);

  // Change PIN Form
  const [showChangePin, setShowChangePin] = useState(false);
  const [currentPinInput, setCurrentPinInput] = useState('');
  const [nextPinInput, setNextPinInput] = useState('');
  const [confirmPinInput, setConfirmPinInput] = useState('');

  useEffect(() => {
    const unsubscribe = subscribeAdminWorkspace({
      isCloudAdmin,
      onSections: (list) => {
        setSections(list);
        setSelectedSectionId((prev) =>
          prev && list.some((s) => s.id === prev) ? prev : list[0]?.id ?? ''
        );
      },
      onProducts: setProducts,
      onInquiries: setInquiries,
    });
    return unsubscribe;
  }, [isCloudAdmin]);

  const activeSection =
    sections.find((s) => s.id === selectedSectionId) ?? sections[0] ?? null;

  useEffect(() => {
    if (activeSection) {
      setEditSecName(activeSection.name);
      setEditSecDesc(activeSection.description);
      setEditSecPublished(activeSection.isPublished);
      setProdCategory((prev) =>
        activeSection.categories.includes(prev)
          ? prev
          : activeSection.categories[0] ?? ''
      );
    }
  }, [activeSection?.id]);

  const showToast = (msg: string) => {
    setErrorMessage('');
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage(''), 3500);
  };

  const handleGoogleSignIn = async () => {
    setErrorMessage('');
    try {
      await signInWithPopup(auth, googleProvider);
      await syncLocalDraftsToCloud();
      showToast('Cloud sync connected.');
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Google sign-in failed.'
      );
    }
  };

  const handleGoogleSignOut = async () => {
    await signOut(auth);
    showToast('Signed out of cloud sync.');
  };

  const handleCreateSection = async (e: FormEvent) => {
    e.preventDefault();
    if (newSecName.trim().length < 2) {
      setErrorMessage('Section name must be at least 2 characters.');
      return;
    }

    const categories = newSecCats
      .split(',')
      .map((c) => c.trim())
      .filter(Boolean);

    const newId = slugifyId(newSecName, 'sec');
    await saveSection(
      {
        id: newId,
        name: newSecName.trim(),
        description: newSecDesc.trim(),
        categories,
        isPublished: true,
        sortOrder: sections.length + 1,
      },
      isCloudAdmin,
      true
    );

    setNewSecName('');
    setNewSecDesc('');
    setNewSecCats('');
    setShowAddSection(false);
    setSelectedSectionId(newId);
    showToast('Business section created and published.');
  };

  const handleSaveSectionDetails = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeSection) return;
    if (editSecName.trim().length < 2) {
      setErrorMessage('Section name must be at least 2 characters.');
      return;
    }

    await saveSection(
      {
        ...activeSection,
        name: editSecName.trim(),
        description: editSecDesc.trim(),
        isPublished: editSecPublished,
      },
      isCloudAdmin,
      false
    );
    showToast('Section details updated.');
  };

  const handleAddCategory = async () => {
    if (!activeSection) return;
    const cat = newCategoryInput.trim();
    if (!cat) return;
    if (activeSection.categories.includes(cat)) {
      setNewCategoryInput('');
      return;
    }

    await saveSection(
      {
        ...activeSection,
        categories: [...activeSection.categories, cat].slice(0, 20),
      },
      isCloudAdmin,
      false
    );
    setNewCategoryInput('');
    setProdCategory(cat);
    showToast(`Category "${cat}" added.`);
  };

  const handleRemoveCategory = async (cat: string) => {
    if (!activeSection) return;
    await saveSection(
      {
        ...activeSection,
        categories: activeSection.categories.filter((c) => c !== cat),
      },
      isCloudAdmin,
      false
    );
    showToast(`Category "${cat}" removed.`);
  };

  const handleDeleteSection = async (sectionId: string) => {
    if (sections.length <= 1) {
      setErrorMessage('At least one business section must remain.');
      return;
    }
    await deleteSectionById(sectionId, isCloudAdmin);
    showToast('Business section deleted.');
  };

  const handlePhotoUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsCompressingPhoto(true);
    setErrorMessage('');
    try {
      const compressed = await compressImageFile(file);
      setProdPhoto(compressed);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Could not process image.'
      );
    } finally {
      setIsCompressingPhoto(false);
      e.target.value = '';
    }
  };

  const resetProductForm = () => {
    setEditingProductId(null);
    setProdName('');
    setProdPrice('');
    setProdDetails('');
    setProdPhoto('');
    setProdPublished(true);
    setProdCategory(activeSection?.categories[0] ?? '');
  };

  const handleSaveProduct = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeSection) return;
    if (!prodName.trim()) {
      setErrorMessage('Enter a product or service name.');
      return;
    }

    const chosenCat = prodCategory.trim() || activeSection.categories[0] || 'General';
    const id = editingProductId ?? slugifyId(prodName, 'prod');

    await saveProduct(
      {
        id,
        sectionId: activeSection.id,
        category: chosenCat,
        name: prodName.trim(),
        price: prodPrice.trim(),
        details: prodDetails.trim(),
        photoDataUrl: prodPhoto,
        isPublished: prodPublished,
      },
      isCloudAdmin,
      !editingProductId
    );

    // Ensure category is registered in the section if new
    if (!activeSection.categories.includes(chosenCat)) {
      await saveSection(
        {
          ...activeSection,
          categories: [...activeSection.categories, chosenCat].slice(0, 20),
        },
        isCloudAdmin,
        false
      );
    }

    resetProductForm();
    showToast(editingProductId ? 'Product updated.' : 'Product added.');
  };

  const handleEditProduct = (product: CatalogProduct) => {
    setEditingProductId(product.id);
    setProdCategory(product.category);
    setProdName(product.name);
    setProdPrice(product.price);
    setProdDetails(product.details);
    setProdPhoto(product.photoDataUrl);
    setProdPublished(product.isPublished);
  };

  const handleChangePin = async (e: FormEvent) => {
    e.preventDefault();
    const validCurrent = await verifyAdminPin(currentPinInput, isCloudAdmin);
    if (!validCurrent) {
      setErrorMessage('Current PIN is incorrect.');
      return;
    }
    if (nextPinInput.trim().length < 4) {
      setErrorMessage('New PIN must be at least 4 characters.');
      return;
    }
    if (nextPinInput.trim() !== confirmPinInput.trim()) {
      setErrorMessage('New PIN and confirmation do not match.');
      return;
    }

    await updateAdminPin(nextPinInput.trim(), isCloudAdmin);
    setCurrentPinInput('');
    setNextPinInput('');
    setConfirmPinInput('');
    setShowChangePin(false);
    showToast('Admin PIN updated.');
  };

  const sectionInquiries = activeSection
    ? inquiries.filter((inq) => inq.sectionId === activeSection.id)
    : [];
  const sectionProducts = activeSection
    ? products.filter((p) => p.sectionId === activeSection.id)
    : [];

  return (
    <section
      aria-label="Admin Management Panel"
      className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6"
    >
      {/* Admin Top Bar */}
      <div className="p-5 rounded-xl border border-slate-200 bg-slate-900 text-white flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold">
            Admin Panel — জেড আর ইলেকট্রনিক্স (ZR Electronics)
          </h2>
          <p className="text-xs text-slate-300 mt-1">
            {isCloudAdmin && currentUser?.email
              ? `Cloud Sync Active (${currentUser.email})`
              : currentUser
              ? `Signed in as ${currentUser.email} (Not authorized for cloud admin — using local storage)`
              : 'Local mode active — Sign in with your Admin Google account to sync customer inquiries across phones'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {currentUser ? (
            <button
              type="button"
              onClick={handleGoogleSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Disconnect Google</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleGoogleSignIn}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <Cloud className="w-3.5 h-3.5 text-blue-800" aria-hidden="true" />
              <span>Connect Cloud Sync</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setShowChangePin((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors cursor-pointer"
          >
            <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Change PIN</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddSection((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-600 rounded-lg transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add New Business Section</span>
          </button>

          <button
            type="button"
            onClick={onLockExit}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-200 border border-slate-700 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Lock &amp; Exit</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="px-4 py-2.5 text-xs font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg"
        >
          {statusMessage}
        </div>
      )}

      {errorMessage && (
        <div
          role="alert"
          className="px-4 py-2.5 text-xs font-medium text-red-700 bg-red-50 border border-red-200 rounded-lg"
        >
          {errorMessage}
        </div>
      )}

      {/* Change PIN Drawer */}
      {showChangePin && (
        <form
          onSubmit={handleChangePin}
          className="p-5 rounded-xl border border-slate-200 bg-slate-50 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Change Admin PIN
            </h3>
            <button
              type="button"
              onClick={() => setShowChangePin(false)}
              className="text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="password"
              inputMode="numeric"
              value={currentPinInput}
              onChange={(e) => setCurrentPinInput(e.target.value)}
              placeholder="Current PIN"
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              required
            />
            <input
              type="password"
              inputMode="numeric"
              value={nextPinInput}
              onChange={(e) => setNextPinInput(e.target.value)}
              placeholder="New PIN (min 4 chars)"
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              required
            />
            <input
              type="password"
              inputMode="numeric"
              value={confirmPinInput}
              onChange={(e) => setConfirmPinInput(e.target.value)}
              placeholder="Confirm New PIN"
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              required
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
          >
            Save New PIN
          </button>
        </form>
      )}

      {/* Add New Business Section Drawer */}
      {showAddSection && (
        <form
          onSubmit={handleCreateSection}
          className="p-5 rounded-xl border border-slate-200 bg-slate-50 space-y-4"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-bold text-slate-900">
              Create New Business Section
            </h3>
            <button
              type="button"
              onClick={() => setShowAddSection(false)}
              className="text-slate-500 hover:text-slate-900 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Section Name
              </label>
              <input
                type="text"
                required
                maxLength={120}
                value={newSecName}
                onChange={(e) => setNewSecName(e.target.value)}
                placeholder="e.g. Solar Inverter & Battery"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Initial Categories (comma separated)
              </label>
              <input
                type="text"
                value={newSecCats}
                onChange={(e) => setNewSecCats(e.target.value)}
                placeholder="e.g. Inverters, Lithium Batteries, Servicing"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Description
            </label>
            <input
              type="text"
              maxLength={500}
              value={newSecDesc}
              onChange={(e) => setNewSecDesc(e.target.value)}
              placeholder="Short description shown on the public site"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            />
          </div>
          <button
            type="submit"
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg cursor-pointer"
          >
            Publish New Business Section
          </button>
        </form>
      )}

      {/* Business Section Selector Tabs */}
      <div className="space-y-2">
        <p className="text-xs font-semibold text-slate-500">
          Select a Business Section to Manage
        </p>
        <div className="flex flex-wrap gap-2">
          {sections.map((sec) => {
            const pendingCount = inquiries.filter(
              (inq) => inq.sectionId === sec.id && inq.status === 'Pending'
            ).length;
            const isSelected = activeSection?.id === sec.id;

            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => {
                  setSelectedSectionId(sec.id);
                  resetProductForm();
                }}
                className={`px-4 py-2.5 text-xs sm:text-sm font-semibold rounded-lg border transition-colors text-left cursor-pointer ${
                  isSelected
                    ? 'bg-blue-800 text-white border-blue-800'
                    : 'bg-white text-slate-800 border-slate-300 hover:border-slate-900'
                }`}
              >
                <span>{sec.name}</span>
                {!sec.isPublished && (
                  <span className="ml-2 text-xs opacity-80">(Hidden)</span>
                )}
                <span className="ml-2 font-mono tabular-nums text-xs opacity-85">
                  · {pendingCount} Pending
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Section-Specific Management Workspace */}
      {activeSection && (
        <div className="space-y-8">
          {/* 1. Section-Specific Customer Requirements */}
          <div className="p-6 rounded-xl border border-slate-200 bg-white space-y-4">
            <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-200">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Customer Requirements — {activeSection.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Showing only inquiries submitted for this section ({sectionInquiries.length} total).
                </p>
              </div>
            </div>

            {sectionInquiries.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                No customer requirements received for {activeSection.name} yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-200">
                {sectionInquiries.map((inq) => {
                  const waHref = `https://wa.me/${formatWhatsAppNumber(
                    inq.phone
                  )}?text=${encodeURIComponent(
                    `Hello ${inq.customerName}, regarding your ${activeSection.name} inquiry with ZR Electronics: `
                  )}`;

                  return (
                    <div
                      key={inq.id}
                      className="py-4 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2 text-sm">
                          <span className="font-semibold text-slate-900">
                            {inq.customerName}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <a
                            href={`tel:${inq.phone}`}
                            className="font-mono tabular-nums text-blue-800 hover:underline"
                          >
                            {inq.phone}
                          </a>
                          <span aria-hidden="true" className="text-slate-300">·</span>
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-semibold ${
                              inq.status === 'Completed'
                                ? 'text-emerald-700'
                                : 'text-amber-700'
                            }`}
                          >
                            {inq.status === 'Completed' ? (
                              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            ) : (
                              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                            )}
                            <span>{inq.status}</span>
                          </span>
                        </div>
                        <p className="text-sm text-slate-700 whitespace-pre-line">
                          {inq.requirement}
                        </p>
                        <p className="text-xs text-slate-400 font-mono tabular-nums">
                          {new Date(inq.createdAtMs).toLocaleString()}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <a
                          href={waHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors"
                        >
                          <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>WhatsApp Reply</span>
                        </a>

                        <button
                          type="button"
                          onClick={() =>
                            updateInquiryStatus(
                              inq.id,
                              inq.status === 'Pending' ? 'Completed' : 'Pending',
                              isCloudAdmin
                            )
                          }
                          className="px-3 py-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
                        >
                          {inq.status === 'Pending' ? 'Mark Completed' : 'Mark Pending'}
                        </button>

                        <button
                          type="button"
                          onClick={() => deleteInquiryById(inq.id, isCloudAdmin)}
                          aria-label="Delete inquiry"
                          className="p-1.5 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* 2. Categories & Section Configuration */}
          <div className="p-6 rounded-xl border border-slate-200 bg-white space-y-5">
            <h3 className="font-display text-base font-bold text-slate-900">
              Section Settings &amp; Categories — {activeSection.name}
            </h3>

            <form onSubmit={handleSaveSectionDetails} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Section Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={editSecName}
                    onChange={(e) => setEditSecName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Description
                  </label>
                  <input
                    type="text"
                    maxLength={500}
                    value={editSecDesc}
                    onChange={(e) => setEditSecDesc(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editSecPublished}
                    onChange={(e) => setEditSecPublished(e.target.checked)}
                    className="rounded border-slate-300"
                  />
                  <span>Published on public website</span>
                </label>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => handleDeleteSection(activeSection.id)}
                    className="px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                  >
                    Delete Section
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
                  >
                    Save Section
                  </button>
                </div>
              </div>
            </form>

            {/* Category Manager */}
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <p className="text-xs font-semibold text-slate-700">Categories</p>
              <div className="flex flex-wrap gap-2">
                {activeSection.categories.map((cat) => (
                  <span
                    key={cat}
                    className="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-medium bg-slate-100 text-slate-800 rounded-md"
                  >
                    <span>{cat}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveCategory(cat)}
                      aria-label={`Remove category ${cat}`}
                      className="text-slate-500 hover:text-red-700 cursor-pointer"
                    >
                      <X className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2 max-w-md">
                <input
                  type="text"
                  maxLength={80}
                  value={newCategoryInput}
                  onChange={(e) => setNewCategoryInput(e.target.value)}
                  placeholder="Add category name..."
                  className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg"
                />
                <button
                  type="button"
                  onClick={handleAddCategory}
                  className="px-3.5 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg cursor-pointer"
                >
                  Add Category
                </button>
              </div>
            </div>
          </div>

          {/* 3. Products, Prices & Real Photo Upload */}
          <div className="p-6 rounded-xl border border-slate-200 bg-white space-y-6">
            <h3 className="font-display text-base font-bold text-slate-900">
              {editingProductId ? 'Edit Product / Service' : 'Add Product / Service'} — {activeSection.name}
            </h3>

            <form onSubmit={handleSaveProduct} className="space-y-4 p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Category
                  </label>
                  <input
                    list={`cats-${activeSection.id}`}
                    required
                    maxLength={80}
                    value={prodCategory}
                    onChange={(e) => setProdCategory(e.target.value)}
                    placeholder="Select or type category"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                  <datalist id={`cats-${activeSection.id}`}>
                    {activeSection.categories.map((cat) => (
                      <option key={cat} value={cat} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Product / Service Name
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={140}
                    value={prodName}
                    onChange={(e) => setProdName(e.target.value)}
                    placeholder="e.g. 500W Toroidal Amplifier"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Price
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    value={prodPrice}
                    onChange={(e) => setProdPrice(e.target.value)}
                    placeholder="e.g. ₹8,500"
                    className="w-full px-3 py-2 text-sm font-mono bg-white border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Details &amp; Specifications
                </label>
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={prodDetails}
                  onChange={(e) => setProdDetails(e.target.value)}
                  placeholder="Key specifications, warranty, or service scope..."
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg resize-y"
                />
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:border-slate-900 rounded-lg cursor-pointer">
                    <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>
                      {isCompressingPhoto
                        ? 'Compressing...'
                        : prodPhoto
                        ? 'Replace Real Photo'
                        : 'Upload Real Photo'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="sr-only"
                    />
                  </label>

                  {prodPhoto && (
                    <div className="flex items-center gap-2">
                      <img
                        src={prodPhoto}
                        alt="Uploaded preview"
                        className="w-10 h-10 object-cover rounded border border-slate-300"
                      />
                      <button
                        type="button"
                        onClick={() => setProdPhoto('')}
                        className="text-xs text-red-700 hover:underline cursor-pointer"
                      >
                        Remove Photo
                      </button>
                    </div>
                  )}

                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={prodPublished}
                      onChange={(e) => setProdPublished(e.target.checked)}
                    />
                    <span>Published</span>
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  {editingProductId && (
                    <button
                      type="button"
                      onClick={resetProductForm}
                      className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-lg cursor-pointer"
                    >
                      Cancel Edit
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={isCompressingPhoto}
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-800 hover:bg-blue-900 rounded-lg cursor-pointer"
                  >
                    {editingProductId ? 'Update Product' : 'Add Product'}
                  </button>
                </div>
              </div>
            </form>

            {/* Product List for Active Section */}
            {sectionProducts.length === 0 ? (
              <p className="text-sm text-slate-500">
                No products added to {activeSection.name} yet.
              </p>
            ) : (
              <div className="divide-y divide-slate-200">
                {sectionProducts.map((product) => (
                  <div
                    key={product.id}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5">
                      {product.photoDataUrl && (
                        <img
                          src={product.photoDataUrl}
                          alt={product.name}
                          className="w-14 h-14 object-cover rounded-md border border-slate-200 shrink-0"
                        />
                      )}
                      <div>
                        <p className="text-xs text-slate-500">
                          {product.category}
                          {!product.isPublished && ' · Draft'}
                        </p>
                        <p className="text-sm font-semibold text-slate-900">
                          {product.name}
                          {product.price && (
                            <span className="ml-2 font-mono tabular-nums text-blue-800">
                              {product.price}
                            </span>
                          )}
                        </p>
                        {product.details && (
                          <p className="text-xs text-slate-600 mt-0.5 line-clamp-2">
                            {product.details}
                          </p>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleEditProduct(product)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteProductById(product.id, isCloudAdmin)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Delete</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
