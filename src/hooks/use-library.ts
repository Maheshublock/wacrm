"use client";

import { useCallback, useEffect, useState } from "react";
import type { LibraryItem } from "@/lib/library/types";

/** The account's library items, loaded from /api/library. */
export function useLibrary(enabled = true) {
  const [items, setItems] = useState<LibraryItem[]>([]);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/library");
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Failed to load the library");
      setItems((json.items ?? []) as LibraryItem[]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load the library");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (enabled) void reload();
  }, [enabled, reload]);

  return { items, loading, error, reload, setItems };
}
