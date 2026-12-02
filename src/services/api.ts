import { UserProfile, BudgetItem } from '../types';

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

// Budget API
export async function apiGetBudget(): Promise<{ targetBudget: number; items: BudgetItem[] } | null> {
  const token = getStoredToken();
  if (!token) return null;

  try {
    const res = await fetch('/api/user/budget', {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function apiUpdateTargetBudget(targetBudget: number): Promise<number | null> {
  const token = getStoredToken();
  if (!token) return null;

  const res = await fetch('/api/user/budget/target', {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify({ targetBudget }),
  });
  if (!res.ok) return null;
  const body = await res.json();
  return body.targetBudget;
}

export async function apiAddBudgetItem(item: {
  name: string;
  category: string;
  unitPrice: number;
  quantity: number;
  spent?: number;
  status?: string;
}): Promise<BudgetItem | null> {
  const token = getStoredToken();
  if (!token) return null;

  const res = await fetch('/api/user/budget/items', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(item),
  });
  if (!res.ok) return null;
  const body = await res.json();
  return body.item;
}

export async function apiUpdateBudgetItem(
  id: string,
  updates: Partial<{ name: string; category: string; unitPrice: number; quantity: number; spent: number; status: string }>
): Promise<BudgetItem | null> {
  const token = getStoredToken();
  if (!token) return null;

  const res = await fetch(`/api/user/budget/items/${id}`, {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(updates),
  });
  if (!res.ok) return null;
  const body = await res.json();
  return body.item;
}

export async function apiDeleteBudgetItem(id: string): Promise<boolean> {
  const token = getStoredToken();
  if (!token) return false;

  const res = await fetch(`/api/user/budget/items/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  return res.ok;
}

export async function apiApplyCalculatorBudget(
  targetBudget: number,
  items: Array<{ name: string; category: string; unitPrice: number; quantity: number }>
): Promise<{ targetBudget: number; items: BudgetItem[] } | null> {
  const token = getStoredToken();
  if (!token) return null;

  const res = await fetch('/api/user/budget/apply-calculator', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify({ targetBudget, items }),
  });
  if (!res.ok) return null;
  return await res.json();
}

// Messaging API (WhatsApp-style Web 2.0 real-time persistence)
export interface ChatMessageItem {
  id: string;
  threadId?: string;
  sender: 'me' | 'them';
  senderName?: string;
  type: 'text' | 'image';
  text: string;
  imageData?: string;
  replyTo?: { sender: string; text: string };
  time: string;
  status?: 'sent' | 'delivered' | 'read';
}

export interface ChatThreadItem {
  id: string;
  peerUserId?: string;
  peerEmail?: string;
  contact: string;
  role: string;
  initial: string;
  color: string;
  avatarUrl?: string;
  statusText?: string;
  unreadCount?: number;
  messages: ChatMessageItem[];
}

export interface DirectoryUser {
  id: string;
  name: string;
  email: string;
  role: string;
  avatarUrl?: string;
}

export async function apiGetMessages(): Promise<{ threads: ChatThreadItem[]; directory: DirectoryUser[] } | null> {
  const token = getStoredToken();
  if (!token) return null;

  try {
    const res = await fetch('/api/user/messages', {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function apiCreateOrGetThread(data: {
  peerUserId?: string;
  peerEmail?: string;
  contactName: string;
  contactRole?: string;
  avatarColor?: string;
  avatarUrl?: string;
  initialGreeting?: string;
}): Promise<ChatThreadItem | null> {
  const token = getStoredToken();
  if (!token) return null;

  const res = await fetch('/api/user/messages/threads', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) return null;
  const body = await res.json();
  return body.thread || null;
}

export async function apiSendMessage(
  threadId: string,
  payload: {
    type?: 'text' | 'image';
    text?: string;
    imageData?: string;
    replyTo?: { sender: string; text: string };
    timeLabel?: string;
  }
): Promise<ChatMessageItem | null> {
  const token = getStoredToken();
  if (!token) return null;

  const res = await fetch(`/api/user/messages/threads/${threadId}/send`, {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(payload),
  });
  if (!res.ok) return null;
  const body = await res.json();
  return body.message || null;
}

export async function apiMarkThreadRead(threadId: string): Promise<void> {
  const token = getStoredToken();
  if (!token) return;
  try {
    await fetch(`/api/user/messages/threads/${threadId}/read`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
  } catch {}
}

export async function apiDeleteChatMessage(threadId: string, msgId: string): Promise<boolean> {
  const token = getStoredToken();
  if (!token) return false;
  const res = await fetch(`/api/user/messages/threads/${threadId}/messages/${msgId}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  return res.ok;
}

export async function apiTriggerAutoReply(threadId: string): Promise<ChatMessageItem | null> {
  const token = getStoredToken();
  if (!token) return null;
  try {
    const res = await fetch(`/api/user/messages/threads/${threadId}/auto-reply`, {
      method: 'POST',
      headers: getAuthHeaders(),
    });
    if (!res.ok) return null;
    const body = await res.json();
    return body.message || null;
  } catch {
    return null;
  }
}

// Milestones & Automation API
export interface MilestoneItem {
  id: string;
  date: string;
  title: string;
  location: string;
  completed: boolean;
  category?: string;
}

export interface AutomationSettings {
  autoSyncBudget: boolean;
  autoTimeline: boolean;
  autoRsvpReminders: boolean;
  autoConciergeReplies: boolean;
  autoStoreSync: boolean;
  guestCapacity: number;
  bookedVendorIds: string[];
  lastAutoRun: string | null;
}

export async function apiGetMilestones(): Promise<MilestoneItem[] | null> {
  const token = getStoredToken();
  if (!token) return null;
  try {
    const res = await fetch('/api/user/milestones', { method: 'GET', headers: getAuthHeaders() });
    if (!res.ok) return null;
    const body = await res.json();
    return body.milestones || [];
  } catch {
    return null;
  }
}

export async function apiAddMilestone(data: { date: string; title: string; location: string; category?: string }): Promise<MilestoneItem | null> {
  const token = getStoredToken();
  if (!token) return null;
  const res = await fetch('/api/user/milestones', {
    method: 'POST',
    headers: getAuthHeaders(),
    body: JSON.stringify(data),
  });
  if (!res.ok) return null;
  const body = await res.json();
  return body.milestone || null;
}

export async function apiToggleMilestone(id: string): Promise<MilestoneItem | null> {
  const token = getStoredToken();
  if (!token) return null;
  const res = await fetch(`/api/user/milestones/${id}/toggle`, {
    method: 'PATCH',
    headers: getAuthHeaders(),
  });
  if (!res.ok) return null;
  const body = await res.json();
  return body.milestone || null;
}

export async function apiDeleteMilestone(id: string): Promise<boolean> {
  const token = getStoredToken();
  if (!token) return false;
  const res = await fetch(`/api/user/milestones/${id}`, {
    method: 'DELETE',
    headers: getAuthHeaders(),
  });
  return res.ok;
}

export async function apiAutoGenerateTimeline(): Promise<{ added: number; milestones: MilestoneItem[] } | null> {
  const token = getStoredToken();
  if (!token) return null;
  const res = await fetch('/api/user/milestones/auto-generate', {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  if (!res.ok) return null;
  return await res.json();
}

export async function apiGetAutomationSettings(): Promise<AutomationSettings | null> {
  const token = getStoredToken();
  if (!token) return null;
  try {
    const res = await fetch('/api/user/automation', { method: 'GET', headers: getAuthHeaders() });
    if (!res.ok) return null;
    const body = await res.json();
    return body.settings || null;
  } catch {
    return null;
  }
}

export async function apiUpdateAutomationSettings(patch: Partial<AutomationSettings>): Promise<AutomationSettings | null> {
  const token = getStoredToken();
  if (!token) return null;
  const res = await fetch('/api/user/automation', {
    method: 'PUT',
    headers: getAuthHeaders(),
    body: JSON.stringify(patch),
  });
  if (!res.ok) return null;
  const body = await res.json();
  return body.settings || null;
}

export async function apiRunFullAutoPilot(): Promise<any | null> {
  const token = getStoredToken();
  if (!token) return null;
  const res = await fetch('/api/user/automation/run-all', {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  if (!res.ok) return null;
  return await res.json();
}

export async function apiAutoSyncBudget(): Promise<{ updatedItems: number; totalGuests: number; budget: { targetBudget: number; items: BudgetItem[] } } | null> {
  const token = getStoredToken();
  if (!token) return null;
  const res = await fetch('/api/user/automation/sync-budget', {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  if (!res.ok) return null;
  return await res.json();
}

export async function apiAutoSendRsvpReminders(): Promise<{ sentCount: number; guestNames: string[] } | null> {
  const token = getStoredToken();
  if (!token) return null;
  const res = await fetch('/api/user/automation/rsvp-reminders', {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  if (!res.ok) return null;
  return await res.json();
}

export async function apiAutoMatchHoneymoon(): Promise<{ recommendedResort: string; resortAddedToBudget: boolean; bookedVendorIds: string[] } | null> {
  const token = getStoredToken();
  if (!token) return null;
  const res = await fetch('/api/user/automation/match-honeymoon', {
    method: 'POST',
    headers: getAuthHeaders(),
  });
  if (!res.ok) return null;
  return await res.json();
}

export async function apiSubmitBooking(data: {
  salon: string;
  fullName: string;
  email: string;
  phone: string;
  weddingDate: string;
  notes?: string;
}): Promise<any | null> {
  try {
    const res = await fetch('/api/user/bookings', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function apiSyncBoutiqueOrder(
  items: Array<{ name: string; category: string; price: number; qty: number }>
): Promise<any | null> {
  const token = getStoredToken();
  if (!token) return null;
  try {
    const res = await fetch('/api/user/orders/sync', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ items }),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}



