import { UserProfile } from '../types';

const TOKEN_KEY = 'aura_auth_token';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null) {
  try {
    if (token) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {}
}

function getAuthHeaders(): HeadersInit {
  const token = getStoredToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  return headers;
}

export function mapDbUserToProfile(dbUser: any): UserProfile {
  return {
    id: dbUser.id,
    name: dbUser.name,
    email: dbUser.email,
    role: dbUser.role || 'Bride',
    weddingDate: dbUser.wedding_date || dbUser.weddingDate || '12 December 2026',
    partnerName: dbUser.partner_name || dbUser.partnerName || 'David Kamau',
    venue: dbUser.venue || 'Karen Blixen Coffee Garden, Nairobi',
    avatarUrl: dbUser.avatar_url || dbUser.avatarUrl || undefined,
  };
}

// Auth API
export async function apiRegister(data: {
  email: string;
  password: string;
  name: string;
  role?: string;
  weddingDate?: string;
}): Promise<{ user: UserProfile; token: string }> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });

  const body = await res.json();
  if (!res.ok) {
    throw new Error(body.error || 'Failed to register');
  }

  setStoredToken(body.token);
  return {
    user: mapDbUserToProfile(body.user),
    token: body.token,
  };
}

export async function apiLogin(email: string, password: string): Promise<{ user: UserProfile; token: string }> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });

  const body = await res.json();
  if (!res.ok) {
    throw new Error(body.error || 'Invalid email or password');
  }

  setStoredToken(body.token);
  return {
    user: mapDbUserToProfile(body.user),
    token: body.token,
  };
}

export async function apiGetMe(): Promise<UserProfile | null> {
  const token = getStoredToken();
  if (!token) return null;

  try {
    const res = await fetch('/api/auth/me', {
      method: 'GET',
      headers: getAuthHeaders(),
    });

    if (!res.ok) {
      if (res.status === 401) {
        setStoredToken(null);
      }
      return null;
    }

    const body = await res.json();
    return mapDbUserToProfile(body.user);
  } catch (error) {
    console.error('Failed to get current user:', error);
    return null;
  }
}

export async function apiUpdateProfile(updates: Partial<UserProfile>): Promise<UserProfile> {
  const res = await fetch('/api/user/profile', {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({
      name: updates.name,
      email: updates.email,
      role: updates.role,
      weddingDate: updates.weddingDate,
      partnerName: updates.partnerName,
      venue: updates.venue,
      avatarUrl: updates.avatarUrl,
    }),
  });

  const body = await res.json();
  if (!res.ok) {
    throw new Error(body.error || 'Failed to update profile');
  }

  return mapDbUserToProfile(body.user);
}

// RSVP API
export async function apiGetRsvps(): Promise<any[]> {
  const token = getStoredToken();
  if (!token) return [];

  const res = await fetch('/api/user/rsvps', {
    method: 'GET',
    headers: getAuthHeaders(),
  });

  if (!res.ok) return [];
  const body = await res.json();
  return body.rsvps || [];
}

export async function apiAddRsvp(rsvp: { name: string; party?: number; event?: string; status?: string }): Promise<any> {
  const res = await fetch('/api/user/rsvps', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(rsvp),
  });

  const body = await res.json();
  if (!res.ok) {
    throw new Error(body.error || 'Failed to add guest');
  }
  return body.rsvp;
}

export async function apiDeleteRsvp(id: string): Promise<boolean> {
  const res = await fetch(`/api/user/rsvps/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  return res.ok;
}

export async function apiUpdateRsvpStatus(id: string, status: string): Promise<any> {
  const res = await fetch(`/api/user/rsvps/${id}/status`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
    body: JSON.stringify({ status }),
  });
  const body = await res.json();
  return body.rsvp;
}
