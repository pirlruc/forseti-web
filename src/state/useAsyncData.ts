import { useCallback, useEffect, useRef, useState } from "react";

import { ApiError } from "../api/client.ts";
import { resolveNextCursor } from "./reducer.ts";

/** Extract a localized error code string from an unknown rejection value. */
export function errorCodeOf(err: unknown): string {
  return err instanceof ApiError ? err.code : "unknown";
}

/** Combine initial page results with cursor-appended items and error state. */
export function mergeCursorPage<Item extends { readonly id: number }>(
  initialItems: readonly Item[] | undefined,
  initialNextCursor: string | null | undefined,
  extraItems: readonly Item[],
  extraCursor: string | null | undefined,
  pageError: string | null,
  loadMoreError: string | null,
): {
  readonly items: readonly Item[];
  readonly nextCursor: string | null;
  readonly errorCode: string | null;
} {
  // Rows can move between pages while the reader pages through them.
  const byId = new Map([...(initialItems ?? []), ...extraItems].map((item) => [item.id, item]));
  const items = [...byId.values()];
  const initialCursor = resolveNextCursor(null, [], initialNextCursor ?? null).cursor;
  const nextCursor = extraCursor !== undefined ? extraCursor : initialCursor;
  const errorCode = loadMoreError ?? pageError;
  return { items, nextCursor, errorCode };
}

/** Result returned by `useAsyncData`. */
export interface AsyncDataState<T> {
  readonly data: T | null;
  readonly loading: boolean;
  readonly errorCode: string | null;
  readonly reload: () => void;
}

/** Load an asynchronous resource with unmount-safe cancellation and reload trigger. */
export function useAsyncData<T>(loader: () => Promise<T>): AsyncDataState<T> {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const reload = useCallback(() => {
    setTick((n) => n + 1);
  }, []);

  useEffect(() => {
    let active = true;
    setData(null);
    setLoading(true);
    setErrorCode(null);
    void loader()
      .then((value) => {
        if (active) {
          setData(value);
          setLoading(false);
        }
      })
      .catch((err: unknown) => {
        if (active) {
          setData(null);
          setErrorCode(errorCodeOf(err));
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [loader, tick]);

  return { data, loading, errorCode, reload };
}

/** Cursor-based "Load more" pagination state and guarded fetch helper. */
export function useCursorLoadMore<Item>(
  resetKey: unknown,
  seenCursors: readonly string[],
  fetchPage: (cursor: string) => Promise<{ readonly items: readonly Item[]; readonly next_cursor: string | null }>,
  onAdvance: (cursor: string) => void,
): {
  readonly extraItems: readonly Item[];
  readonly extraCursor: string | null | undefined;
  readonly loadingMore: boolean;
  readonly loadMoreError: string | null;
  readonly loadMore: (cursor: string) => Promise<void>;
} {
  const [extraItems, setExtraItems] = useState<readonly Item[]>([]);
  const [extraCursor, setExtraCursor] = useState<string | null | undefined>(undefined);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);
  const generation = useRef(0);

  useEffect(() => {
    setExtraItems([]);
    setExtraCursor(undefined);
    setLoadMoreError(null);
    setLoadingMore(false);
    return () => {
      // Requests started for the previous filters must not touch the new results.
      generation.current += 1;
    };
  }, [resetKey]);

  async function loadMore(cursor: string): Promise<void> {
    if (loadingMore) {
      return;
    }
    const startedIn = generation.current;
    setLoadingMore(true);
    setLoadMoreError(null);
    try {
      const page = await fetchPage(cursor);
      if (startedIn !== generation.current) {
        return;
      }
      setExtraItems((prev) => [...prev, ...page.items]);
      const paged = resolveNextCursor(cursor, seenCursors, page.next_cursor);
      onAdvance(cursor);
      setExtraCursor(paged.cursor);
    } catch (err) {
      if (startedIn === generation.current) {
        setLoadMoreError(errorCodeOf(err));
      }
    } finally {
      if (startedIn === generation.current) {
        setLoadingMore(false);
      }
    }
  }

  return { extraItems, extraCursor, loadingMore, loadMoreError, loadMore };
}
