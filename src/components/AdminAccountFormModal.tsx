import { useRef, useState, type DragEvent, type FormEvent } from 'react';
import {
  ArrowUpLeft,
  ImagePlus,
  Link2,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  ACCOUNT_STATUSES,
  BIND_TYPES,
  COVER_THEME_STYLES,
  COVER_THEMES,
  RANKS,
  REGIONS,
  VALIDATION,
  type AccountBindType,
  type AccountFormInput,
  type AccountRank,
  type AccountRecord,
  type AccountRegion,
  type AccountStatus,
  type CoverTheme,
} from '../lib/types';
import { extractErrorMessage, extractMediaId, sanitizeHttpsUrl } from '../lib/format';
import {
  compressImageFileToDataUrl,
  type CompressedImageResult,
} from '../lib/imageUpload';
import { cleanupMediaRefs, uploadCompressedMedia } from '../lib/storeService';
import { useResolvedMediaUrl } from '../hooks/useResolvedMedia';
import { AccountCover } from './AccountCover';

interface AdminAccountFormModalProps {
  initial?: AccountRecord | null;
  onSave: (data: AccountFormInput) => Promise<void>;
  onClose: () => void;
}

interface StagedImage {
  key: string;
  src: string;
  compressed?: CompressedImageResult;
}

const DEFAULT_FORM: AccountFormInput = {
  title: '',
  gameUid: '',
  priceLkr: 15000,
  originalPriceLkr: 0,
  region: 'SG',
  level: 70,
  likes: 10000,
  rank: 'Heroic',
  bindType: 'Facebook',
  evoCount: 0,
  evoHighlights: '',
  bundlesHighlights: '',
  description: '',
  coverTheme: 'obsidian-cyan',
  imageUrl: '',
  videoUrl: '',
  galleryUrls: [],
  status: 'available',
  featured: false,
};

function createKey(): string {
  return `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function GalleryThumb({
  src,
  index,
  onSetCover,
  onRemove,
}: {
  src: string;
  index: number;
  onSetCover: () => void;
  onRemove: () => void;
}) {
  const { resolvedUrl, loading } = useResolvedMediaUrl(src);

  return (
    <div className="group relative aspect-[4/3] rounded-lg overflow-hidden bg-[#080B12] border border-slate-700/80">
      {loading ? (
        <div className="w-full h-full flex items-center justify-center">
          <Loader2 className="w-4 h-4 text-sky-400 animate-spin" />
        </div>
      ) : resolvedUrl ? (
        <img
          src={resolvedUrl}
          alt={`Screenshot ${index + 1}`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center text-[11px] text-slate-500">
          Unavailable
        </div>
      )}

      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/35 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
      />

      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[10px] font-mono text-white tabular-nums">
        {index + 1}
      </span>

      <button
        type="button"
        onClick={onRemove}
        aria-label={`Remove screenshot ${index + 1}`}
        className="absolute top-1.5 right-1.5 w-6 h-6 rounded-md bg-black/75 hover:bg-rose-600 text-white inline-flex items-center justify-center transition-colors cursor-pointer"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>

      <button
        type="button"
        onClick={onSetCover}
        title="Use as main cover photo"
        className="absolute bottom-1.5 left-1.5 right-1.5 px-2 py-1 rounded bg-black/80 hover:bg-sky-500 hover:text-slate-950 text-white text-[10px] font-semibold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer sm:opacity-0 sm:group-hover:opacity-100"
      >
        <ArrowUpLeft className="w-3 h-3 shrink-0" />
        <span>Set Cover</span>
      </button>
    </div>
  );
}

export function AdminAccountFormModal({
  initial,
  onSave,
  onClose,
}: AdminAccountFormModalProps) {
  const [form, setForm] = useState<AccountFormInput>(() =>
    initial
      ? {
          title: initial.title,
          gameUid: initial.gameUid,
          priceLkr: initial.priceLkr,
          originalPriceLkr: initial.originalPriceLkr ?? 0,
          region: initial.region,
          level: initial.level,
          likes: initial.likes,
          rank: initial.rank,
          bindType: initial.bindType,
          evoCount: initial.evoCount,
          evoHighlights: initial.evoHighlights,
          bundlesHighlights: initial.bundlesHighlights,
          description: initial.description,
          coverTheme: initial.coverTheme,
          imageUrl: initial.imageUrl,
          videoUrl: initial.videoUrl ?? '',
          galleryUrls: [...initial.galleryUrls],
          status: initial.status,
          featured: initial.featured,
        }
      : DEFAULT_FORM,
  );

  const [stagedCover, setStagedCover] = useState<StagedImage | null>(() =>
    initial?.imageUrl ? { key: createKey(), src: initial.imageUrl } : null,
  );
  const [stagedGallery, setStagedGallery] = useState<StagedImage[]>(() =>
    initial?.galleryUrls.map((src) => ({ key: createKey(), src })) ?? [],
  );

  const [showUrlInputs, setShowUrlInputs] = useState(false);
  const [coverUrlDraft, setCoverUrlDraft] = useState(() =>
    initial?.imageUrl && initial.imageUrl.startsWith('https://') ? initial.imageUrl : '',
  );
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [processingMedia, setProcessingMedia] = useState(false);
  const [processingLabel, setProcessingLabel] = useState('');
  const [dragTarget, setDragTarget] = useState<'cover' | 'gallery' | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const coverInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const handleCoverFilePick = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    setError('');
    setProcessingMedia(true);
    setProcessingLabel('Optimizing cover screenshot...');
    try {
      const compressed = await compressImageFileToDataUrl(file);
      const next: StagedImage = {
        key: createKey(),
        src: compressed.dataUrl,
        compressed,
      };
      setStagedCover(next);
      setCoverUrlDraft('');
      setForm((prev) => ({ ...prev, imageUrl: compressed.dataUrl }));
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setProcessingMedia(false);
      setProcessingLabel('');
      if (coverInputRef.current) coverInputRef.current.value = '';
    }
  };

  const handleGalleryFilesPick = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError('');
    const remainingSlots = VALIDATION.galleryMax - stagedGallery.length;
    if (remainingSlots <= 0) {
      setError(`Maximum ${VALIDATION.galleryMax} extra screenshots allowed.`);
      return;
    }

    const picked = Array.from(files).slice(0, remainingSlots);
    const skippedCount = files.length - picked.length;

    setProcessingMedia(true);
    setProcessingLabel(
      picked.length === 1
        ? 'Optimizing screenshot...'
        : `Optimizing ${picked.length} screenshots...`,
    );

    try {
      const results: StagedImage[] = [];
      for (const file of picked) {
        const compressed = await compressImageFileToDataUrl(file);
        results.push({
          key: createKey(),
          src: compressed.dataUrl,
          compressed,
        });
      }

      // If no cover is set yet and multiple screenshots were picked, promote the first if desired?
      // Better: keep explicit cover or let user click "Set Cover", OR if cover is empty and user has 0 cover,
      // auto-fill cover with the first picked image ONLY if cover is empty and put the rest in gallery!
      // Wait: putting all picked items in gallery (and only auto-setting cover if cover was empty? Actually users expect picked gallery SS to appear right in the SS grid they tapped). Let's keep them in the SS grid AND provide a 1-tap "Set Cover" button on every thumbnail!
      setStagedGallery((prev) => [...prev, ...results]);

      if (skippedCount > 0) {
        setError(
          `Added ${results.length} screenshots. ${skippedCount} skipped because the limit is ${VALIDATION.galleryMax}.`,
        );
      }
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setProcessingMedia(false);
      setProcessingLabel('');
      if (galleryInputRef.current) galleryInputRef.current.value = '';
    }
  };

  const handleApplyCoverUrl = () => {
    setError('');
    const trimmed = coverUrlDraft.trim();
    if (!trimmed) {
      setStagedCover(null);
      setForm((prev) => ({ ...prev, imageUrl: '' }));
      return;
    }
    const safe = sanitizeHttpsUrl(trimmed);
    if (!safe) {
      setError('Cover image URL must start with https://');
      return;
    }
    setStagedCover({ key: createKey(), src: safe });
    setForm((prev) => ({ ...prev, imageUrl: safe }));
  };

  const handleAddGalleryUrl = () => {
    setError('');
    const trimmed = newGalleryUrl.trim();
    if (!trimmed) return;
    const safe = sanitizeHttpsUrl(trimmed);
    if (!safe) {
      setError('Screenshot URL must start with https://');
      return;
    }
    if (stagedGallery.length >= VALIDATION.galleryMax) {
      setError(`Maximum ${VALIDATION.galleryMax} extra screenshots allowed.`);
      return;
    }
    setStagedGallery((prev) => [...prev, { key: createKey(), src: safe }]);
    setNewGalleryUrl('');
  };

  const handleMakeCoverFromGallery = (index: number) => {
    const picked = stagedGallery[index];
    if (!picked) return;
    const rest = stagedGallery.filter((_, i) => i !== index);
    if (stagedCover && stagedCover.src) {
      rest.splice(index, 0, stagedCover);
    }
    setStagedCover(picked);
    setStagedGallery(rest.slice(0, VALIDATION.galleryMax));
    setForm((prev) => ({ ...prev, imageUrl: picked.src }));
  };

  const handleDropCover = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragTarget(null);
    void handleCoverFilePick(e.dataTransfer.files);
  };

  const handleDropGallery = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragTarget(null);
    void handleGalleryFilesPick(e.dataTransfer.files);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    setProcessingLabel('Uploading screenshots...');
    try {
      let finalCoverRef = '';
      if (stagedCover) {
        finalCoverRef = stagedCover.compressed
          ? await uploadCompressedMedia(stagedCover.compressed)
          : stagedCover.src.trim();
      }

      const finalGalleryRefs: string[] = [];
      for (const item of stagedGallery.slice(0, VALIDATION.galleryMax)) {
        const ref = item.compressed
          ? await uploadCompressedMedia(item.compressed)
          : item.src.trim();
        if (ref) finalGalleryRefs.push(ref);
      }

      setProcessingLabel('Saving account...');
      await onSave({
        ...form,
        imageUrl: finalCoverRef,
        galleryUrls: finalGalleryRefs,
      });

      // Best-effort cleanup of replaced or removed media:// assets
      if (initial) {
        const oldRefs = [initial.imageUrl, ...initial.galleryUrls].filter((r) =>
          Boolean(extractMediaId(r)),
        );
        const keptSet = new Set([finalCoverRef, ...finalGalleryRefs]);
        const orphaned = oldRefs.filter((r) => !keptSet.has(r));
        if (orphaned.length > 0) {
          void cleanupMediaRefs(orphaned);
        }
      }

      onClose();
    } catch (err) {
      setError(extractErrorMessage(err));
    } finally {
      setSaving(false);
      setProcessingLabel('');
    }
  };

  const previewCoverSrc = stagedCover?.src ?? '';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="admin-account-form-title"
      onClick={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div className="w-full max-w-4xl bg-[#0F1623] border border-slate-800 rounded-2xl overflow-hidden my-auto max-h-[92vh] flex flex-col shadow-2xl">
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-slate-800 shrink-0">
          <div>
            <h2 id="admin-account-form-title" className="font-display text-2xl font-bold text-white">
              {initial ? 'Edit Account Listing' : 'Add New Free Fire Account'}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Select cover &amp; vault screenshots directly from your device gallery.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close form"
            className="w-9 h-9 inline-flex items-center justify-center rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto flex-1 p-5 sm:p-6 space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Primary inputs */}
            <div className="lg:col-span-7 space-y-4">
              <div>
                <label htmlFor="acc-title" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Account Title *
                </label>
                <input
                  id="acc-title"
                  type="text"
                  required
                  minLength={VALIDATION.titleMin}
                  maxLength={VALIDATION.titleMax}
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="SG Lv.73 Grandmaster · 5 Evo Max · Old Bundles"
                  className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="acc-price" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Price (LKR) *
                  </label>
                  <input
                    id="acc-price"
                    type="number"
                    required
                    min={VALIDATION.priceMin}
                    max={VALIDATION.priceMax}
                    value={form.priceLkr}
                    onChange={(e) => setForm({ ...form, priceLkr: Number(e.target.value) })}
                    className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm font-mono text-white tabular-nums focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="acc-old-price" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Old Price (Optional)
                  </label>
                  <input
                    id="acc-old-price"
                    type="number"
                    min={0}
                    max={VALIDATION.priceMax}
                    value={form.originalPriceLkr || ''}
                    onChange={(e) =>
                      setForm({ ...form, originalPriceLkr: Number(e.target.value) || 0 })
                    }
                    placeholder="No discount"
                    className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm font-mono text-white tabular-nums placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="acc-uid" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Game UID (Optional)
                  </label>
                  <input
                    id="acc-uid"
                    type="text"
                    maxLength={VALIDATION.gameUidMax}
                    value={form.gameUid}
                    onChange={(e) =>
                      setForm({ ...form, gameUid: e.target.value.replace(/[^0-9]/g, '') })
                    }
                    placeholder="1234567890"
                    className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm font-mono text-white tabular-nums placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="acc-region" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Region
                  </label>
                  <select
                    id="acc-region"
                    value={form.region}
                    onChange={(e) => setForm({ ...form, region: e.target.value as AccountRegion })}
                    className="w-full px-3 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm text-white focus:outline-none"
                  >
                    {REGIONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="acc-rank" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Rank
                  </label>
                  <select
                    id="acc-rank"
                    value={form.rank}
                    onChange={(e) => setForm({ ...form, rank: e.target.value as AccountRank })}
                    className="w-full px-3 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm text-white focus:outline-none"
                  >
                    {RANKS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-span-2 sm:col-span-1">
                  <label htmlFor="acc-bind" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Login Bind
                  </label>
                  <select
                    id="acc-bind"
                    value={form.bindType}
                    onChange={(e) =>
                      setForm({ ...form, bindType: e.target.value as AccountBindType })
                    }
                    className="w-full px-3 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm text-white focus:outline-none"
                  >
                    {BIND_TYPES.map((b) => (
                      <option key={b} value={b}>
                        {b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label htmlFor="acc-level" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Level
                  </label>
                  <input
                    id="acc-level"
                    type="number"
                    required
                    min={VALIDATION.levelMin}
                    max={VALIDATION.levelMax}
                    value={form.level}
                    onChange={(e) => setForm({ ...form, level: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm font-mono text-white tabular-nums focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="acc-likes" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Likes
                  </label>
                  <input
                    id="acc-likes"
                    type="number"
                    min={0}
                    max={VALIDATION.likesMax}
                    value={form.likes}
                    onChange={(e) => setForm({ ...form, likes: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm font-mono text-white tabular-nums focus:outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="acc-evo-count" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Evo Guns
                  </label>
                  <input
                    id="acc-evo-count"
                    type="number"
                    min={0}
                    max={VALIDATION.evoMax}
                    value={form.evoCount}
                    onChange={(e) => setForm({ ...form, evoCount: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm font-mono text-white tabular-nums focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="acc-status" className="block text-xs font-medium text-slate-300 mb-1.5">
                    Listing Status
                  </label>
                  <select
                    id="acc-status"
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value as AccountStatus })}
                    className="w-full px-3 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm text-white capitalize focus:outline-none"
                  >
                    {ACCOUNT_STATUSES.map((s) => (
                      <option key={s} value={s} className="capitalize">
                        {s.charAt(0).toUpperCase() + s.slice(1)}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={form.featured}
                      onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                      className="w-4 h-4 rounded border-slate-600 bg-[#080B12] accent-sky-500"
                    />
                    <span>Show first as featured</span>
                  </label>
                </div>
              </div>

              <div>
                <label htmlFor="acc-video" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Review Video Link (Optional YouTube / https://)
                </label>
                <input
                  id="acc-video"
                  type="url"
                  maxLength={VALIDATION.urlMax}
                  value={form.videoUrl}
                  onChange={(e) => setForm({ ...form, videoUrl: e.target.value })}
                  placeholder="https://youtube.com/watch?v=..."
                  className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none"
                />
              </div>
            </div>

            {/* Live Card Cover Preview & Direct Gallery Screenshot Uploader */}
            <div className="lg:col-span-5 space-y-4">
              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <p className="text-xs font-medium text-slate-300">Main Cover Screenshot</p>
                  {stagedCover && (
                    <button
                      type="button"
                      onClick={() => {
                        setStagedCover(null);
                        setCoverUrlDraft('');
                        setForm((prev) => ({ ...prev, imageUrl: '' }));
                      }}
                      className="text-[11px] text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      Remove Cover
                    </button>
                  )}
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragTarget('cover');
                  }}
                  onDragLeave={() => setDragTarget((prev) => (prev === 'cover' ? null : prev))}
                  onDrop={handleDropCover}
                  className={`relative rounded-xl overflow-hidden border transition-colors ${
                    dragTarget === 'cover'
                      ? 'border-sky-400 ring-2 ring-sky-400/30'
                      : 'border-slate-800'
                  }`}
                >
                  <AccountCover
                    imageUrl={previewCoverSrc}
                    title={form.title || 'Preview'}
                    coverTheme={form.coverTheme}
                    region={form.region}
                    level={form.level}
                    rank={form.rank}
                    evoCount={form.evoCount}
                  />
                </div>

                <input
                  ref={coverInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => void handleCoverFilePick(e.target.files)}
                />

                <div className="grid grid-cols-2 gap-2.5 mt-2.5">
                  <button
                    type="button"
                    disabled={processingMedia || saving}
                    onClick={() => coverInputRef.current?.click()}
                    className="col-span-2 inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-xs rounded-lg transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <ImagePlus className="w-4 h-4 shrink-0" />
                    <span>{stagedCover ? 'Change Cover from Gallery' : 'Choose Cover from Gallery'}</span>
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="acc-theme" className="block text-xs font-medium text-slate-300 mb-1.5">
                  Fallback Card Theme (if no cover photo)
                </label>
                <select
                  id="acc-theme"
                  value={form.coverTheme}
                  onChange={(e) => setForm({ ...form, coverTheme: e.target.value as CoverTheme })}
                  className="w-full px-3 py-2 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-xs text-white focus:outline-none"
                >
                  {COVER_THEMES.map((themeKey) => (
                    <option key={themeKey} value={themeKey}>
                      {COVER_THEME_STYLES[themeKey].label}
                    </option>
                  ))}
                </select>
              </div>

              {/* Multi-Select Gallery Screenshots */}
              <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-slate-300">
                    Account Screenshots ({stagedGallery.length}/{VALIDATION.galleryMax})
                  </span>
                  {processingMedia && processingLabel && (
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-sky-400">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      {processingLabel}
                    </span>
                  )}
                </div>

                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => void handleGalleryFilesPick(e.target.files)}
                />

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragTarget('gallery');
                  }}
                  onDragLeave={() => setDragTarget((prev) => (prev === 'gallery' ? null : prev))}
                  onDrop={handleDropGallery}
                  onClick={() => {
                    if (!processingMedia && !saving && stagedGallery.length < VALIDATION.galleryMax) {
                      galleryInputRef.current?.click();
                    }
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && stagedGallery.length < VALIDATION.galleryMax) {
                      e.preventDefault();
                      galleryInputRef.current?.click();
                    }
                  }}
                  className={`rounded-xl border border-dashed px-4 py-3.5 text-center transition-colors cursor-pointer ${
                    dragTarget === 'gallery'
                      ? 'border-sky-400 bg-sky-500/10'
                      : 'border-slate-700 hover:border-sky-500/70 bg-[#080B12]'
                  } ${stagedGallery.length >= VALIDATION.galleryMax ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <div className="inline-flex items-center justify-center gap-2 text-xs font-semibold text-sky-300">
                    <Upload className="w-4 h-4 shrink-0" />
                    <span>Add Screenshots from Gallery</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Select one or multiple vault / Evo screenshots at once (auto-compressed)
                  </p>
                </div>

                {stagedGallery.length > 0 && (
                  <div className="grid grid-cols-3 gap-2 pt-1">
                    {stagedGallery.map((item, idx) => (
                      <GalleryThumb
                        key={item.key}
                        src={item.src}
                        index={idx}
                        onSetCover={() => handleMakeCoverFromGallery(idx)}
                        onRemove={() =>
                          setStagedGallery((prev) => prev.filter((_, i) => i !== idx))
                        }
                      />
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setShowUrlInputs((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer pt-1"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>{showUrlInputs ? 'Hide image URL fields' : 'Or paste https:// image URL instead'}</span>
                </button>

                {showUrlInputs && (
                  <div className="space-y-2 p-3 rounded-lg bg-[#080B12] border border-slate-800">
                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={coverUrlDraft}
                        onChange={(e) => setCoverUrlDraft(e.target.value)}
                        placeholder="Cover https://..."
                        className="flex-1 min-w-0 px-2.5 py-1.5 bg-[#0F1623] border border-slate-700 focus:border-sky-400 rounded text-xs text-white placeholder:text-slate-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoverUrl}
                        className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded text-xs font-medium cursor-pointer shrink-0"
                      >
                        Set Cover
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={newGalleryUrl}
                        onChange={(e) => setNewGalleryUrl(e.target.value)}
                        placeholder="Screenshot https://..."
                        className="flex-1 min-w-0 px-2.5 py-1.5 bg-[#0F1623] border border-slate-700 focus:border-sky-400 rounded text-xs text-white placeholder:text-slate-500 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={handleAddGalleryUrl}
                        className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-100 rounded text-xs font-medium inline-flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Add
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-800">
            <div>
              <label htmlFor="acc-evo-list" className="block text-xs font-medium text-slate-300 mb-1.5">
                Evo Guns Details
              </label>
              <textarea
                id="acc-evo-list"
                rows={3}
                maxLength={VALIDATION.highlightsMax}
                value={form.evoHighlights}
                onChange={(e) => setForm({ ...form, evoHighlights: e.target.value })}
                placeholder="AK Blue Flame Draco Lv.7, MP40 Predatory Cobra Lv.7, M1014 Green Flame..."
                className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none resize-none"
              />
            </div>

            <div>
              <label htmlFor="acc-bundles" className="block text-xs font-medium text-slate-300 mb-1.5">
                Rare Bundles &amp; Vault Highlights
              </label>
              <textarea
                id="acc-bundles"
                rows={3}
                maxLength={VALIDATION.highlightsMax}
                value={form.bundlesHighlights}
                onChange={(e) => setForm({ ...form, bundlesHighlights: e.target.value })}
                placeholder="Sakura, Hip Hop, Angelic Pants, 320+ Vault bundles, Rare Emotes..."
                className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none resize-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="acc-desc" className="block text-xs font-medium text-slate-300 mb-1.5">
              Seller Notes &amp; Handover Details
            </label>
            <textarea
              id="acc-desc"
              rows={3}
              maxLength={VALIDATION.descriptionMax}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Clean personal account, recovery number changeable immediately, no bans..."
              className="w-full px-3.5 py-2.5 bg-[#080B12] border border-slate-700 focus:border-sky-400 rounded-lg text-sm text-white placeholder:text-slate-500 focus:outline-none resize-none"
            />
          </div>

          {error && (
            <p className="text-sm text-rose-400" role="alert">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2.5 text-sm font-medium text-slate-300 hover:text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving || processingMedia}
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-sky-500 hover:bg-sky-400 text-slate-950 font-semibold text-sm rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              {saving && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>
                {saving
                  ? processingLabel || 'Saving...'
                  : initial
                    ? 'Save Changes'
                    : 'Publish Account'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
