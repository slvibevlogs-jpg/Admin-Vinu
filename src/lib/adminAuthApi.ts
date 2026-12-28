export interface AdminAuthStatus {
  mode: 'server' | 'static';
  configured: boolean;
  source: 'env' | 'claimed' | 'unconfigured' | 'firebase';
  authenticated: boolean;
  username: string | null;
}

export interface AdminLoginResult {
  token: string;
  username: string;
  expiresAt: number;
}

async function readJsonSafe<T>(res: Response): Promise<(T & { error?: string }) | null> {
  const ct = res.headers.get('content-type') ?? '';
  if (!ct.toLowerCase().includes('application/json')) {
    return null;
  }
  try {
    return (await res.json()) as T & { error?: string };
  } catch {
    return null;
  }
}

const STATIC_HOST_STATUS: AdminAuthStatus = {
  mode: 'static',
  configured: true,
  source: 'firebase',
  authenticated: true,
  username: 'Google Admin',
};

/**
 * Checks whether the Express /api/admin backend is available.
 * On static hosts like Netlify (where /api/admin/status returns HTML or 404),
 * cleanly switches to Firebase Google Auth persistence secured by firestore.rules.
 */
export async function fetchAdminAuthStatus(token: string | null): Promise<AdminAuthStatus> {
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  try {
    const res = await fetch('/api/admin/status', { headers });
    if (res.status === 404 || res.status === 405) {
      return STATIC_HOST_STATUS;
    }
    const data = await readJsonSafe<Omit<AdminAuthStatus, 'mode'>>(res);
    if (!data) {
      // Static host SPA fallback served index.html instead of JSON
      return STATIC_HOST_STATUS;
    }
    if (!res.ok) {
      throw new Error(data.error || 'Unable to check admin login status.');
    }
    return {
      mode: 'server',
      configured: Boolean(data.configured),
      source: data.source ?? 'unconfigured',
      authenticated: Boolean(data.authenticated),
      username: data.username ?? null,
    };
  } catch (err) {
    if (err instanceof TypeError) {
      // Network/unreachable backend on static deployment
      return STATIC_HOST_STATUS;
    }
    throw err;
  }
}

export async function setupAdminCredentials(
  username: string,
  password: string,
): Promise<AdminLoginResult> {
  const res = await fetch('/api/admin/setup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await readJsonSafe<AdminLoginResult>(res);
  if (!res.ok || !data?.token) {
    throw new Error(data?.error || 'Could not save admin login credentials.');
  }
  return data;
}

export async function loginAdminCredentials(
  username: string,
  password: string,
): Promise<AdminLoginResult> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username, password }),
  });
  const data = await readJsonSafe<AdminLoginResult>(res);
  if (!res.ok || !data?.token) {
    throw new Error(data?.error || 'Invalid username or password.');
  }
  return data;
}

export async function logoutAdminSession(token: string | null): Promise<void> {
  if (!token) return;
  try {
    await fetch('/api/admin/logout', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // Clearing local React memory token still logs the client out.
  }
}
