"use client";

import { useCallback, useEffect, useRef, useState, type Dispatch, type SetStateAction } from "react";
import { useAuth } from "@/components/providers";

export class ApiError extends Error {
  status: number;
  requestId?: string;
  constructor(message: string, status: number, requestId?: string) { super(message); this.status = status; this.requestId = requestId; }
}

export async function apiRequest<T>(path: string, token: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set("authorization", `Bearer ${token}`);
  const response = await fetch(path, { ...init, headers });
  const requestId = response.headers.get("x-request-id") || undefined;
  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as { detail?: string; message?: string };
    throw new ApiError(body.message || body.detail || `Request failed (${response.status})`, response.status, requestId);
  }
  return await response.json() as T;
}

export function useApi<T>(path: string | null) {
  const { session, logout } = useAuth();
  const token = session?.access_token;
  const requestKey = path && session ? `${session.username}:${session.role}:${path}` : "";
  const [result, setResult] = useState<{ key: string; data: T | null }>({ key: "", data: null });
  const [errorState, setErrorState] = useState<{ key: string; error: ApiError | null }>({ key: "", error: null });
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const requestVersion = useRef(0);
  const [revision, setRevision] = useState(0);
  const reload = useCallback(() => setRevision((value) => value + 1), []);

  useEffect(() => {
    if (!path || !token || !requestKey) return;
    const controller = new AbortController();
    const version = ++requestVersion.current;
    const run = async () => {
      // Yield once so React does not synchronously cascade state updates inside the effect.
      await Promise.resolve();
      if (controller.signal.aborted || version !== requestVersion.current) return;
      setPendingKey(requestKey);
      setErrorState({ key: requestKey, error: null });
      try {
        const data = await apiRequest<T>(path, token, { signal: controller.signal });
        if (!controller.signal.aborted && version === requestVersion.current) setResult({ key: requestKey, data });
      } catch (reason) {
        if (controller.signal.aborted || version !== requestVersion.current) return;
        const error = reason instanceof ApiError ? reason : new ApiError("Network request failed", 0);
        setErrorState({ key: requestKey, error });
        if (error.status === 401) logout();
      } finally {
        if (version === requestVersion.current) setPendingKey((current) => current === requestKey ? null : current);
      }
    };
    void run();
    return () => controller.abort();
  }, [path, token, requestKey, revision, logout]);

  const setData: Dispatch<SetStateAction<T | null>> = useCallback((value) => {
    setResult((current) => {
      const previous = current.key === requestKey ? current.data : null;
      const data = typeof value === "function" ? (value as (previousData: T | null) => T | null)(previous) : value;
      return { key: requestKey, data };
    });
  }, [requestKey]);
  const data = result.key === requestKey ? result.data : null;
  const error = errorState.key === requestKey ? errorState.error : null;
  const loading = Boolean(requestKey) && result.key !== requestKey && !error;
  const refreshing = pendingKey === requestKey;
  return { data, setData, error, loading, refreshing, reload };
}
