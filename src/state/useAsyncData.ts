import { useCallback, useEffect, useState } from "react";

import { ApiError } from "../api/client.ts";
import { resolveNextCursor } from "./reducer.ts";

/** Extract a localized error code string from an unknown rejection value. */
export function errorCodeOf(err: unknown): string {
  return err instanceof ApiError ? err.code : "unknown";
}

/** Combine initial page results with cursor-appended items and error state. */
export function mergeCursorPage<Item>(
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
  const items = [...(initialItems ?? []), ...extraItems];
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
