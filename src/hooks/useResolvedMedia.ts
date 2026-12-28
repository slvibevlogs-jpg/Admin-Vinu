import { useEffect, useMemo, useState } from 'react';
import { getCachedMediaUrl, resolveMediaSource } from '../lib/storeService';

export function useResolvedMediaUrl(src?: string): {
  resolvedUrl: string;
  loading: boolean;
} {
  const trimmed = (src ?? '').trim();
  const syncValue = trimmed ? getCachedMediaUrl(trimmed) : '';
  const [asyncResolved, setAsyncResolved] = useState<{
    key: string;
    url: string;
  }>({ key: '', url: '' });

  useEffect(() => {
    if (!trimmed || syncValue !== null) return;
    let cancelled = false;
    void resolveMediaSource(trimmed).then((url) => {
      if (!cancelled) {
        setAsyncResolved({ key: trimmed, url });
      }
    });
    return () => {
      cancelled = true;
    };
  }, [trimmed, syncValue]);

  if (!trimmed) {
    return { resolvedUrl: '', loading: false };
  }
  if (syncValue !== null) {
    return { resolvedUrl: syncValue, loading: false };
  }
  if (asyncResolved.key === trimmed) {
    return { resolvedUrl: asyncResolved.url, loading: false };
  }
  return { resolvedUrl: '', loading: true };
}

export interface ResolvedMediaItem {
  source: string;
  resolvedUrl: string;
  loading: boolean;
}

export function useResolvedMediaList(sources: string[]): ResolvedMediaItem[] {
  const cleaned = useMemo(
    () => sources.map((s) => s.trim()).filter(Boolean),
    [sources],
  );
  const signature = cleaned.join('|');
  const [resolvedMap, setResolvedMap] = useState<Record<string, string>>({});

  useEffect(() => {
    if (cleaned.length === 0) return;
    const pending = cleaned.filter((src) => getCachedMediaUrl(src) === null);
    if (pending.length === 0) return;

    let cancelled = false;
    void Promise.all(
      pending.map(async (src) => {
        const url = await resolveMediaSource(src);
        return [src, url] as const;
      }),
    ).then((entries) => {
      if (cancelled) return;
      setResolvedMap((prev) => {
        const next = { ...prev };
        for (const [src, url] of entries) {
          next[src] = url;
        }
        return next;
      });
    });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [signature]);

  return useMemo(
    () =>
      cleaned.map((source) => {
        const sync = getCachedMediaUrl(source);
        if (sync !== null) {
          return { source, resolvedUrl: sync, loading: false };
        }
        if (Object.prototype.hasOwnProperty.call(resolvedMap, source)) {
          return { source, resolvedUrl: resolvedMap[source], loading: false };
        }
        return { source, resolvedUrl: '', loading: true };
      }),
    [cleaned, resolvedMap],
  );
}
