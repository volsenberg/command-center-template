declare global {
  interface Window {
    COMMAND_CENTER_API_BASE?: string;
  }
}

export function resolveApiBase(): string {
  if (typeof window !== "undefined" && window.COMMAND_CENTER_API_BASE) {
    return window.COMMAND_CENTER_API_BASE.replace(/\/+$/, "");
  }
  const viteBase = (
    import.meta as unknown as { env?: Record<string, string | undefined> }
  ).env?.VITE_API_BASE;
  if (viteBase) {
    return viteBase.replace(/\/+$/, "");
  }
  return "/api";
}

export function buildApiUrl(path: string): string {
  const base = resolveApiBase();
  const stripped = path.replace(/^\/api(?=\/|\?|$)/, "");
  const normalized = stripped.startsWith("/") ? stripped : `/${stripped}`;
  return `${base}${normalized}`;
}

export async function fetchApiJson<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const url = buildApiUrl(path);
  const res = await fetch(url, {
    ...init,
    credentials: "include",
    headers: {
      Accept: "application/json",
      "X-Requested-With": "XMLHttpRequest",
      ...init?.headers,
    },
  });

  if (res.status === 401) {
    throw new Error("Session expired. Please sign in again.");
  }
  if (res.status === 403) {
    throw new Error("Access to Command Center data is restricted.");
  }
  if (!res.ok) {
    let errMsg = `HTTP ${res.status}`;
    try {
      const payload = (await res.json()) as { error?: string; message?: string };
      if (payload.error || payload.message) {
        errMsg = payload.error ?? payload.message ?? errMsg;
      }
    } catch {
      // ignore non-JSON body
    }
    throw new Error(errMsg);
  }

  return (await res.json()) as T;
}
