import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';

// Ensure data directory exists
const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'atelier.sqlite');
export const db = new Database(DB_PATH);

// Enable foreign keys and WAL mode for reliability
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Initialize schema
export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL COLLATE NOCASE,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      role TEXT DEFAULT 'Bride',
      wedding_date TEXT DEFAULT '12 December 2026',
      partner_name TEXT DEFAULT 'David Kamau',
      venue TEXT DEFAULT 'Karen Blixen Coffee Garden, Nairobi',
      avatar_url TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS rsvps (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      party INTEGER DEFAULT 1,
      event TEXT DEFAULT 'Wedding',
      status TEXT DEFAULT 'Awaiting',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS budget_items (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      item_name TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL,
      unit_price REAL DEFAULT 0,
      quantity INTEGER DEFAULT 1,
      allocated REAL DEFAULT 0,
      spent REAL DEFAULT 0,
      status TEXT DEFAULT 'Pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS chat_threads (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      peer_user_id TEXT,
      peer_email TEXT,
      contact_name TEXT NOT NULL,
      contact_role TEXT DEFAULT 'Wedding Contact',
      avatar_color TEXT DEFAULT '#059669',
      avatar_url TEXT,
      status_text TEXT DEFAULT 'Online',
      unread_count INTEGER DEFAULT 0,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id TEXT PRIMARY KEY,
      thread_id TEXT NOT NULL,
      sender TEXT NOT NULL,
      sender_name TEXT NOT NULL,
      message_type TEXT DEFAULT 'text',
      text_content TEXT DEFAULT '',
      image_data TEXT,
      reply_to_text TEXT,
      reply_to_sender TEXT,
      time_label TEXT NOT NULL,
      status TEXT DEFAULT 'read',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (thread_id) REFERENCES chat_threads(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS milestones (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      date_label TEXT NOT NULL,
      title TEXT NOT NULL,
      location TEXT DEFAULT 'Nairobi',
      completed INTEGER DEFAULT 0,
      category TEXT DEFAULT 'General',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS automation_settings (
      user_id TEXT PRIMARY KEY,
      auto_sync_budget INTEGER DEFAULT 1,
      auto_timeline INTEGER DEFAULT 1,
      auto_rsvp_reminders INTEGER DEFAULT 1,
      auto_concierge_replies INTEGER DEFAULT 1,
      auto_store_sync INTEGER DEFAULT 1,
      guest_capacity INTEGER DEFAULT 184,
      booked_vendor_ids TEXT DEFAULT '["v1","v5","v9"]',
      last_auto_run TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      salon TEXT NOT NULL,
      full_name TEXT NOT NULL,
      email TEXT NOT NULL,
      phone TEXT NOT NULL,
      wedding_date TEXT NOT NULL,
      notes TEXT,
      status TEXT DEFAULT 'Confirmed',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Safe schema migrations for existing SQLite databases
  const safeAlter = (sql: string) => {
    try {
      db.exec(sql);
    } catch {
      // Column already exists
    }
  };
  safeAlter(`ALTER TABLE users ADD COLUMN target_budget REAL DEFAULT 45200`);
  safeAlter(`ALTER TABLE budget_items ADD COLUMN item_name TEXT NOT NULL DEFAULT ''`);
  safeAlter(`ALTER TABLE budget_items ADD COLUMN unit_price REAL DEFAULT 0`);
  safeAlter(`ALTER TABLE budget_items ADD COLUMN quantity INTEGER DEFAULT 1`);

  // Seed default demonstration bridal profile if no users exist
  const existingCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (existingCount.count === 0) {
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync('password123', salt);
    const defaultUserId = 'user-alexandra-vance';

    db.prepare(`
      INSERT INTO users (id, email, password_hash, name, role, wedding_date, partner_name, venue, avatar_url, target_budget)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      defaultUserId,
      'alexandra.vance@couture.com',
      hash,
      'Alexandra Vance',
      'Bride',
      '12 December 2026',
      'David Kamau',
      'Karen Blixen Coffee Garden, Nairobi',
      '/images/real-wedding-paris.jpg',
      45200
    );

    // Initial RSVPs
    const insertRsvp = db.prepare(`
      INSERT INTO rsvps (id, user_id, name, party, event, status)
      VALUES (?, ?, ?, ?, ?, ?)
    `);

    insertRsvp.run('1', defaultUserId, 'Wanjiku & Brian Kamau', 2, 'Both', 'Attending');
    insertRsvp.run('2', defaultUserId, 'Dr. Amina Mohamed', 1, 'Wedding', 'Attending');
    insertRsvp.run('3', defaultUserId, 'David & Sharon Omondi', 2, 'Wedding', 'Attending');
    insertRsvp.run('4', defaultUserId, 'Grace Muthoni', 1, 'Bridal Shower', 'Attending');
    insertRsvp.run('5', defaultUserId, 'Kevin Mutua', 2, 'Wedding', 'Awaiting');
    insertRsvp.run('6', defaultUserId, 'Faith Chebet', 1, 'Bridal Shower', 'Awaiting');
    insertRsvp.run('7', defaultUserId, 'Marcus Otieno', 1, 'Wedding', 'Declined');

    seedDefaultBudgetItems(defaultUserId);
    seedDefaultMilestones(defaultUserId);
    ensureAutomationSettings(defaultUserId);
  }
}

export function seedDefaultBudgetItems(userId: string) {
  const existing = db.prepare('SELECT COUNT(*) as count FROM budget_items WHERE user_id = ?').get(userId) as { count: number };
  if (existing.count > 0) return;

  const insertBudget = db.prepare(`
    INSERT INTO budget_items (id, user_id, item_name, category, unit_price, quantity, allocated, spent, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const defaults = [
    { name: 'Catering & Reception', category: 'Venue & Catering', unitPrice: 150, qty: 120, spent: 6000, status: 'Deposit' },
    { name: 'Venue Hire', category: 'Venue & Catering', unitPrice: 4500, qty: 1, spent: 2500, status: 'Deposit' },
    { name: 'Couture Gown & Veil', category: 'Attire', unitPrice: 6500, qty: 1, spent: 6500, status: 'Paid' },
    { name: 'Photography & Video', category: 'Media', unitPrice: 4800, qty: 1, spent: 1500, status: 'Deposit' },
    { name: 'Florals & Decor', category: 'Decor', unitPrice: 4200, qty: 1, spent: 1200, status: 'Deposit' },
    { name: 'Jewelry & Rings', category: 'Accessories', unitPrice: 3200, qty: 1, spent: 3200, status: 'Paid' },
    { name: 'Music & MC', category: 'Entertainment', unitPrice: 2200, qty: 1, spent: 0, status: 'Pending' },
    { name: 'Invitations & Cake', category: 'Stationery & Cake', unitPrice: 1800, qty: 1, spent: 500, status: 'Deposit' },
  ];

  defaults.forEach((d, idx) => {
    const id = `b_${userId.slice(-6)}_${Date.now()}_${idx}`;
    insertBudget.run(id, userId, d.name, d.category, d.unitPrice, d.qty, d.unitPrice * d.qty, d.spent, d.status);
  });
}

// User methods
export interface DbUser {
  id: string;
  email: string;
  name: string;
  role: string;
  wedding_date: string;
  partner_name: string;
  venue: string;
  avatar_url?: string;
  target_budget?: number;
  created_at: string;
  updated_at: string;
}

export function sanitizeUser(row: any): DbUser | null {
  if (!row) return null;
  return {
    id: row.id,
    email: row.email,
    name: row.name,
    role: row.role,
    wedding_date: row.wedding_date,
    partner_name: row.partner_name,
    venue: row.venue,
    avatar_url: row.avatar_url || undefined,
    target_budget: row.target_budget ?? 45200,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export function findUserByEmail(email: string) {
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  return row as any;
}

export function findUserById(id: string): DbUser | null {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id);
  return sanitizeUser(row);
}

export function createUser(data: {
  email: string;
  password: string;
  name: string;
  role?: string;
  weddingDate?: string;
}): DbUser {
  const salt = bcrypt.genSaltSync(10);
  const passwordHash = bcrypt.hashSync(data.password, salt);
  const id = 'usr_' + crypto.randomBytes(8).toString('hex');

  db.prepare(`
    INSERT INTO users (id, email, password_hash, name, role, wedding_date, target_budget)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    data.email.trim().toLowerCase(),
    passwordHash,
    data.name.trim(),
    data.role || 'Bride',
    data.weddingDate || '12 December 2026',
    45200
  );

  seedDefaultBudgetItems(id);
  seedDefaultMilestones(id);
  ensureAutomationSettings(id);
  return findUserById(id)!;
}

export function updateUserProfile(
  id: string,
  updates: {
    name?: string;
    email?: string;
    role?: string;
    weddingDate?: string;
    partnerName?: string;
    venue?: string;
    avatarUrl?: string;
  }
): DbUser | null {
  const currentUser = findUserById(id);
  if (!currentUser) return null;

  db.prepare(`
    UPDATE users SET
      name = COALESCE(?, name),
      email = COALESCE(?, email),
      role = COALESCE(?, role),
      wedding_date = COALESCE(?, wedding_date),
      partner_name = COALESCE(?, partner_name),
      venue = COALESCE(?, venue),
      avatar_url = COALESCE(?, avatar_url),
      updated_at = CURRENT_TIMESTAMP
    WHERE id = ?
  `).run(
    updates.name !== undefined ? updates.name : null,
    updates.email !== undefined ? updates.email : null,
    updates.role !== undefined ? updates.role : null,
    updates.weddingDate !== undefined ? updates.weddingDate : null,
    updates.partnerName !== undefined ? updates.partnerName : null,
    updates.venue !== undefined ? updates.venue : null,
    updates.avatarUrl !== undefined ? updates.avatarUrl : null,
    id
  );

  return findUserById(id);
}

// RSVP helpers
export function getUserRsvps(userId: string) {
  return db.prepare('SELECT * FROM rsvps WHERE user_id = ? ORDER BY created_at DESC').all(userId);
}

export function addUserRsvp(userId: string, data: { name: string; party?: number; event?: string; status?: string }) {
  const id = 'rsvp_' + Date.now();
  db.prepare(`
    INSERT INTO rsvps (id, user_id, name, party, event, status)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(id, userId, data.name, data.party || 1, data.event || 'Wedding', data.status || 'Awaiting');
  return db.prepare('SELECT * FROM rsvps WHERE id = ?').get(id);
}

export function deleteUserRsvp(userId: string, rsvpId: string) {
  return db.prepare('DELETE FROM rsvps WHERE id = ? AND user_id = ?').run(rsvpId, userId);
}

export function updateRsvpStatus(userId: string, rsvpId: string, status: string) {
  db.prepare('UPDATE rsvps SET status = ? WHERE id = ? AND user_id = ?').run(status, rsvpId, userId);
  return db.prepare('SELECT * FROM rsvps WHERE id = ?').get(rsvpId);
}

// Budget helpers
export interface DbBudgetItem {
  id: string;
  userId: string;
  name: string;
  category: string;
  unitPrice: number;
  quantity: number;
  allocated: number;
  spent: number;
  status: 'Pending' | 'Deposit' | 'Paid';
}

function mapBudgetRow(row: any): DbBudgetItem {
  const unitPrice = Number(row.unit_price || 0);
  const quantity = Number(row.quantity || 1);
  const allocated = unitPrice > 0 ? unitPrice * quantity : Number(row.allocated || 0);
  return {
    id: row.id,
    userId: row.user_id,
    name: row.item_name || row.category,
    category: row.category,
    unitPrice: unitPrice > 0 ? unitPrice : allocated,
    quantity,
    allocated,
    spent: Number(row.spent || 0),
    status: (row.status as 'Pending' | 'Deposit' | 'Paid') || 'Pending',
  };
}

export function getUserBudget(userId: string): { targetBudget: number; items: DbBudgetItem[] } {
  const userRow = db.prepare('SELECT target_budget FROM users WHERE id = ?').get(userId) as { target_budget?: number } | undefined;
  let rows = db.prepare('SELECT * FROM budget_items WHERE user_id = ? ORDER BY created_at ASC').all(userId) as any[];
  if (rows.length === 0) {
    seedDefaultBudgetItems(userId);
    rows = db.prepare('SELECT * FROM budget_items WHERE user_id = ? ORDER BY created_at ASC').all(userId) as any[];
  }
  return {
    targetBudget: Number(userRow?.target_budget ?? 45200),
    items: rows.map(mapBudgetRow),
  };
}

export function updateUserTargetBudget(userId: string, targetBudget: number): number {
  const val = Math.max(0, Number(targetBudget) || 0);
  db.prepare('UPDATE users SET target_budget = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(val, userId);
  return val;
}

export function addUserBudgetItem(
  userId: string,
  data: { name: string; category: string; unitPrice: number; quantity: number; spent?: number; status?: string }
): DbBudgetItem {
  const id = 'b_' + crypto.randomBytes(6).toString('hex');
  const unitPrice = Math.max(0, Number(data.unitPrice) || 0);
  const quantity = Math.max(1, Math.round(Number(data.quantity) || 1));
  const allocated = unitPrice * quantity;
  const spent = Math.max(0, Number(data.spent) || 0);
  const status = data.status || (spent >= allocated && allocated > 0 ? 'Paid' : spent > 0 ? 'Deposit' : 'Pending');

  db.prepare(`
    INSERT INTO budget_items (id, user_id, item_name, category, unit_price, quantity, allocated, spent, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, userId, data.name.trim(), data.category.trim(), unitPrice, quantity, allocated, spent, status);

  const row = db.prepare('SELECT * FROM budget_items WHERE id = ?').get(id);
  return mapBudgetRow(row);
}

export function updateUserBudgetItem(
  userId: string,
  itemId: string,
  updates: { name?: string; category?: string; unitPrice?: number; quantity?: number; spent?: number; status?: string }
): DbBudgetItem | null {
  const existing = db.prepare('SELECT * FROM budget_items WHERE id = ? AND user_id = ?').get(itemId, userId) as any;
  if (!existing) return null;

  const nextName = updates.name !== undefined ? updates.name.trim() : existing.item_name;
  const nextCategory = updates.category !== undefined ? updates.category.trim() : existing.category;
  const nextUnitPrice = updates.unitPrice !== undefined ? Math.max(0, Number(updates.unitPrice) || 0) : Number(existing.unit_price || existing.allocated);
  const nextQuantity = updates.quantity !== undefined ? Math.max(1, Math.round(Number(updates.quantity) || 1)) : Number(existing.quantity || 1);
  const nextAllocated = nextUnitPrice * nextQuantity;
  const nextSpent = updates.spent !== undefined ? Math.max(0, Number(updates.spent) || 0) : Number(existing.spent || 0);
  const nextStatus = updates.status !== undefined
    ? updates.status
    : (nextSpent >= nextAllocated && nextAllocated > 0 ? 'Paid' : nextSpent > 0 ? 'Deposit' : 'Pending');

  db.prepare(`
    UPDATE budget_items SET
      item_name = ?,
      category = ?,
      unit_price = ?,
      quantity = ?,
      allocated = ?,
      spent = ?,
      status = ?
    WHERE id = ? AND user_id = ?
  `).run(nextName, nextCategory, nextUnitPrice, nextQuantity, nextAllocated, nextSpent, nextStatus, itemId, userId);

  const updated = db.prepare('SELECT * FROM budget_items WHERE id = ?').get(itemId);
  return mapBudgetRow(updated);
}

export function deleteUserBudgetItem(userId: string, itemId: string) {
  return db.prepare('DELETE FROM budget_items WHERE id = ? AND user_id = ?').run(itemId, userId);
}

export function replaceUserBudgetFromEstimate(
  userId: string,
  targetBudget: number,
  items: Array<{ name: string; category: string; unitPrice: number; quantity: number }>
): { targetBudget: number; items: DbBudgetItem[] } {
  const tx = db.transaction(() => {
    updateUserTargetBudget(userId, targetBudget);
    db.prepare('DELETE FROM budget_items WHERE user_id = ?').run(userId);
    const insertStmt = db.prepare(`
      INSERT INTO budget_items (id, user_id, item_name, category, unit_price, quantity, allocated, spent, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    items.forEach((item, idx) => {
      const id = 'b_' + crypto.randomBytes(5).toString('hex') + '_' + idx;
      const unitPrice = Math.max(0, Number(item.unitPrice) || 0);
      const quantity = Math.max(1, Math.round(Number(item.quantity) || 1));
      insertStmt.run(id, userId, item.name, item.category, unitPrice, quantity, unitPrice * quantity, 0, 'Pending');
    });
  });

  tx();
  return getUserBudget(userId);
}

// ================= WHATSAPP-STYLE MESSAGING HELPERS =================

export interface DbChatMessage {
  id: string;
  threadId: string;
  sender: 'me' | 'them';
  senderName: string;
  type: 'text' | 'image';
  text: string;
  imageData?: string;
  replyTo?: { sender: string; text: string };
  time: string;
  status: 'sent' | 'delivered' | 'read';
}

export interface DbChatThread {
  id: string;
  peerUserId?: string;
  peerEmail?: string;
  contact: string;
  role: string;
  initial: string;
  color: string;
  avatarUrl?: string;
  statusText: string;
  unreadCount: number;
  updatedAt: string;
  messages: DbChatMessage[];
}

function mapChatMessage(row: any): DbChatMessage {
  return {
    id: row.id,
    threadId: row.thread_id,
    sender: row.sender === 'me' ? 'me' : 'them',
    senderName: row.sender_name,
    type: row.message_type === 'image' ? 'image' : 'text',
    text: row.text_content || '',
    imageData: row.image_data || undefined,
    replyTo: row.reply_to_text ? { sender: row.reply_to_sender || 'Contact', text: row.reply_to_text } : undefined,
    time: row.time_label,
    status: (row.status as 'sent' | 'delivered' | 'read') || 'read',
  };
}

export function seedDefaultChatThreads(userId: string) {
  const existing = db.prepare('SELECT COUNT(*) as count FROM chat_threads WHERE user_id = ?').get(userId) as { count: number };
  if (existing.count > 0) return;

  const insertThread = db.prepare(`
    INSERT INTO chat_threads (id, user_id, peer_email, contact_name, contact_role, avatar_color, avatar_url, status_text, unread_count)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertMsg = db.prepare(`
    INSERT INTO chat_messages (id, thread_id, sender, sender_name, message_type, text_content, image_data, time_label, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const suffix = userId.slice(-6) + '_' + Date.now();
  const t1 = `thr_partner_${suffix}`;
  const t2 = `thr_stylist_${suffix}`;
  const t3 = `thr_planner_${suffix}`;

  insertThread.run(t1, userId, 'david.kamau@aura.co.ke', 'David Kamau', 'Groom · Partner', '#059669', null, 'Online', 1);
  insertMsg.run(`msg_${suffix}_1`, t1, 'them', 'David Kamau', 'text', 'Hey love! Just checked out Alfajiri Villas in Diani and The Ridge Cabin — which one feels more like our vibe?', null, '09:42 AM', 'read');
  insertMsg.run(`msg_${suffix}_2`, t1, 'them', 'David Kamau', 'image', 'Look at this sunset view by the pool for our honeymoon shortlist.', '/images/real-wedding-ravello.jpg', '09:43 AM', 'read');

  insertThread.run(t2, userId, 'elena.vance@aura.co.ke', 'Elena Vance', 'Lead Bridal Stylist', '#C89D35', '/images/real-wedding-paris.jpg', 'Last seen today at 2:15 PM', 0);
  insertMsg.run(`msg_${suffix}_3`, t2, 'them', 'Elena Vance', 'text', 'Your silk tulle veil has arrived from Paris! Ready whenever you want to preview the beadwork details.', null, 'Yesterday', 'read');

  insertThread.run(t3, userId, 'wanjiku.events@aura.co.ke', 'Wanjiku Events', 'Wedding Coordinator', '#0284C7', null, 'Typing notes · Nairobi', 0);
  insertMsg.run(`msg_${suffix}_4`, t3, 'them', 'Wanjiku Events', 'text', 'Floral moodboard for Karen Blixen Coffee Garden is updated. Send over any inspiration photos anytime!', null, '2 days ago', 'read');
}

export function getUserChatThreads(userId: string): DbChatThread[] {
  seedDefaultChatThreads(userId);
  const threads = db
    .prepare('SELECT * FROM chat_threads WHERE user_id = ? ORDER BY updated_at DESC')
    .all(userId) as any[];

  return threads.map((t) => {
    const msgs = db
      .prepare('SELECT * FROM chat_messages WHERE thread_id = ? ORDER BY created_at ASC')
      .all(t.id) as any[];
    return {
      id: t.id,
      peerUserId: t.peer_user_id || undefined,
      peerEmail: t.peer_email || undefined,
      contact: t.contact_name,
      role: t.contact_role || 'Contact',
      initial: (t.contact_name || 'A').charAt(0).toUpperCase(),
      color: t.avatar_color || '#059669',
      avatarUrl: t.avatar_url || undefined,
      statusText: t.status_text || 'Online',
      unreadCount: Number(t.unread_count || 0),
      updatedAt: t.updated_at,
      messages: msgs.map(mapChatMessage),
    };
  });
}

export function listDirectoryUsers(excludeUserId: string) {
  const rows = db
    .prepare('SELECT id, name, email, role, avatar_url FROM users WHERE id != ? ORDER BY name ASC')
    .all(excludeUserId) as any[];
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    role: r.role || 'Member',
    avatarUrl: r.avatar_url || undefined,
  }));
}

export function createOrGetChatThread(
  userId: string,
  data: {
    peerUserId?: string;
    peerEmail?: string;
    contactName: string;
    contactRole?: string;
    avatarColor?: string;
    avatarUrl?: string;
    initialGreeting?: string;
  }
): DbChatThread {
  let existing: any = null;
  if (data.peerUserId) {
    existing = db
      .prepare('SELECT * FROM chat_threads WHERE user_id = ? AND peer_user_id = ?')
      .get(userId, data.peerUserId);
  }
  if (!existing && data.peerEmail) {
    existing = db
      .prepare('SELECT * FROM chat_threads WHERE user_id = ? AND LOWER(peer_email) = LOWER(?)')
      .get(userId, data.peerEmail);
  }
  if (!existing) {
    existing = db
      .prepare('SELECT * FROM chat_threads WHERE user_id = ? AND LOWER(contact_name) = LOWER(?)')
      .get(userId, data.contactName.trim());
  }

  if (existing) {
    const msgs = db.prepare('SELECT * FROM chat_messages WHERE thread_id = ? ORDER BY created_at ASC').all(existing.id) as any[];
    return {
      id: existing.id,
      peerUserId: existing.peer_user_id || undefined,
      peerEmail: existing.peer_email || undefined,
      contact: existing.contact_name,
      role: existing.contact_role || 'Contact',
      initial: existing.contact_name.charAt(0).toUpperCase(),
      color: existing.avatar_color || '#059669',
      avatarUrl: existing.avatar_url || undefined,
      statusText: existing.status_text || 'Online',
      unreadCount: Number(existing.unread_count || 0),
      updatedAt: existing.updated_at,
      messages: msgs.map(mapChatMessage),
    };
  }

  const threadId = 'thr_' + crypto.randomBytes(6).toString('hex');
  db.prepare(`
    INSERT INTO chat_threads (id, user_id, peer_user_id, peer_email, contact_name, contact_role, avatar_color, avatar_url, status_text, unread_count)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0)
  `).run(
    threadId,
    userId,
    data.peerUserId || null,
    data.peerEmail || null,
    data.contactName.trim(),
    data.contactRole || 'Wedding Contact',
    data.avatarColor || '#059669',
    data.avatarUrl || null,
    'Online'
  );

  if (data.initialGreeting) {
    const msgId = 'msg_' + crypto.randomBytes(6).toString('hex');
    const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    db.prepare(`
      INSERT INTO chat_messages (id, thread_id, sender, sender_name, message_type, text_content, time_label, status)
      VALUES (?, ?, 'them', ?, 'text', ?, ?, 'read')
    `).run(msgId, threadId, data.contactName.trim(), data.initialGreeting, timeLabel);
  }

  const created = db.prepare('SELECT * FROM chat_threads WHERE id = ?').get(threadId) as any;
  const msgs = db.prepare('SELECT * FROM chat_messages WHERE thread_id = ? ORDER BY created_at ASC').all(threadId) as any[];
  return {
    id: created.id,
    peerUserId: created.peer_user_id || undefined,
    peerEmail: created.peer_email || undefined,
    contact: created.contact_name,
    role: created.contact_role || 'Contact',
    initial: created.contact_name.charAt(0).toUpperCase(),
    color: created.avatar_color || '#059669',
    avatarUrl: created.avatar_url || undefined,
    statusText: created.status_text || 'Online',
    unreadCount: 0,
    updatedAt: created.updated_at,
    messages: msgs.map(mapChatMessage),
  };
}

export function sendChatMessage(
  userId: string,
  threadId: string,
  payload: {
    type?: 'text' | 'image';
    text?: string;
    imageData?: string;
    replyTo?: { sender: string; text: string };
    timeLabel?: string;
  }
): DbChatMessage | null {
  const thread = db.prepare('SELECT * FROM chat_threads WHERE id = ? AND user_id = ?').get(threadId, userId) as any;
  if (!thread) return null;

  const senderUser = findUserById(userId);
  const senderName = senderUser?.name || 'You';
  const msgId = 'msg_' + crypto.randomBytes(6).toString('hex');
  const timeLabel = payload.timeLabel || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const msgType = payload.type === 'image' && payload.imageData ? 'image' : 'text';

  db.prepare(`
    INSERT INTO chat_messages (id, thread_id, sender, sender_name, message_type, text_content, image_data, reply_to_text, reply_to_sender, time_label, status)
    VALUES (?, ?, 'me', ?, ?, ?, ?, ?, ?, ?, 'delivered')
  `).run(
    msgId,
    threadId,
    senderName,
    msgType,
    payload.text || '',
    payload.imageData || null,
    payload.replyTo?.text || null,
    payload.replyTo?.sender || null,
    timeLabel
  );

  db.prepare('UPDATE chat_threads SET updated_at = CURRENT_TIMESTAMP, unread_count = 0 WHERE id = ?').run(threadId);

  // Deliver to peer user's inbox if messaging another real registered user in SQLite!
  let peerUser: any = null;
  if (thread.peer_user_id) {
    peerUser = findUserById(thread.peer_user_id);
  } else if (thread.peer_email) {
    peerUser = findUserByEmail(thread.peer_email);
  }

  if (peerUser && peerUser.id !== userId) {
    let peerThread = db
      .prepare('SELECT * FROM chat_threads WHERE user_id = ? AND (peer_user_id = ? OR LOWER(peer_email) = LOWER(?))')
      .get(peerUser.id, userId, senderUser?.email || '') as any;

    if (!peerThread) {
      const peerThreadId = 'thr_' + crypto.randomBytes(6).toString('hex');
      db.prepare(`
        INSERT INTO chat_threads (id, user_id, peer_user_id, peer_email, contact_name, contact_role, avatar_color, avatar_url, status_text, unread_count)
        VALUES (?, ?, ?, ?, ?, ?, '#059669', ?, 'Online', 1)
      `).run(
        peerThreadId,
        peerUser.id,
        userId,
        senderUser?.email || null,
        senderName,
        senderUser?.role || 'Bride',
        senderUser?.avatar_url || null
      );
      peerThread = db.prepare('SELECT * FROM chat_threads WHERE id = ?').get(peerThreadId);
    } else {
      db.prepare('UPDATE chat_threads SET updated_at = CURRENT_TIMESTAMP, unread_count = unread_count + 1 WHERE id = ?').run(peerThread.id);
    }

    const peerMsgId = 'msg_' + crypto.randomBytes(6).toString('hex');
    db.prepare(`
      INSERT INTO chat_messages (id, thread_id, sender, sender_name, message_type, text_content, image_data, reply_to_text, reply_to_sender, time_label, status)
      VALUES (?, ?, 'them', ?, ?, ?, ?, ?, ?, ?, 'delivered')
    `).run(
      peerMsgId,
      peerThread.id,
      senderName,
      msgType,
      payload.text || '',
      payload.imageData || null,
      payload.replyTo?.text || null,
      payload.replyTo?.sender || null,
      timeLabel
    );
  }

  const inserted = db.prepare('SELECT * FROM chat_messages WHERE id = ?').get(msgId);
  return mapChatMessage(inserted);
}

export function markThreadRead(userId: string, threadId: string) {
  db.prepare('UPDATE chat_threads SET unread_count = 0 WHERE id = ? AND user_id = ?').run(threadId, userId);
}

export function deleteChatMessage(userId: string, threadId: string, msgId: string) {
  const thread = db.prepare('SELECT id FROM chat_threads WHERE id = ? AND user_id = ?').get(threadId, userId);
  if (!thread) return false;
  db.prepare('DELETE FROM chat_messages WHERE id = ? AND thread_id = ?').run(msgId, threadId);
  return true;
}

// ================= FULL APP AUTOMATION ENGINE =================

export interface DbMilestone {
  id: string;
  date: string;
  title: string;
  location: string;
  completed: boolean;
  category: string;
}

export interface DbAutomationSettings {
  autoSyncBudget: boolean;
  autoTimeline: boolean;
  autoRsvpReminders: boolean;
  autoConciergeReplies: boolean;
  autoStoreSync: boolean;
  guestCapacity: number;
  bookedVendorIds: string[];
  lastAutoRun: string | null;
}

function parseWeddingDateFlexible(raw?: string): Date | null {
  if (!raw || !raw.trim()) return null;
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) return parsed;
  return null;
}

function formatShortDate(d: Date): string {
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function ensureAutomationSettings(userId: string): DbAutomationSettings {
  let row = db.prepare('SELECT * FROM automation_settings WHERE user_id = ?').get(userId) as any;
  if (!row) {
    db.prepare(`
      INSERT INTO automation_settings (
        user_id, auto_sync_budget, auto_timeline, auto_rsvp_reminders,
        auto_concierge_replies, auto_store_sync, guest_capacity, booked_vendor_ids
      ) VALUES (?, 1, 1, 1, 1, 1, 184, '["v1","v5","v9"]')
    `).run(userId);
    row = db.prepare('SELECT * FROM automation_settings WHERE user_id = ?').get(userId) as any;
  }
  let bookedIds: string[] = ['v1', 'v5', 'v9'];
  try {
    const parsed = JSON.parse(row.booked_vendor_ids || '[]');
    if (Array.isArray(parsed)) bookedIds = parsed;
  } catch {}

  return {
    autoSyncBudget: Boolean(row.auto_sync_budget),
    autoTimeline: Boolean(row.auto_timeline),
    autoRsvpReminders: Boolean(row.auto_rsvp_reminders),
    autoConciergeReplies: Boolean(row.auto_concierge_replies),
    autoStoreSync: Boolean(row.auto_store_sync),
    guestCapacity: Number(row.guest_capacity || 184),
    bookedVendorIds: bookedIds,
    lastAutoRun: row.last_auto_run || null,
  };
}

export function updateAutomationSettings(
  userId: string,
  patch: Partial<DbAutomationSettings>
): DbAutomationSettings {
  const current = ensureAutomationSettings(userId);
  const next: DbAutomationSettings = {
    autoSyncBudget: patch.autoSyncBudget !== undefined ? patch.autoSyncBudget : current.autoSyncBudget,
    autoTimeline: patch.autoTimeline !== undefined ? patch.autoTimeline : current.autoTimeline,
    autoRsvpReminders: patch.autoRsvpReminders !== undefined ? patch.autoRsvpReminders : current.autoRsvpReminders,
    autoConciergeReplies: patch.autoConciergeReplies !== undefined ? patch.autoConciergeReplies : current.autoConciergeReplies,
    autoStoreSync: patch.autoStoreSync !== undefined ? patch.autoStoreSync : current.autoStoreSync,
    guestCapacity: patch.guestCapacity !== undefined ? Math.max(10, Number(patch.guestCapacity) || 184) : current.guestCapacity,
    bookedVendorIds: patch.bookedVendorIds !== undefined ? patch.bookedVendorIds : current.bookedVendorIds,
    lastAutoRun: patch.lastAutoRun !== undefined ? patch.lastAutoRun : current.lastAutoRun,
  };

  db.prepare(`
    UPDATE automation_settings SET
      auto_sync_budget = ?,
      auto_timeline = ?,
      auto_rsvp_reminders = ?,
      auto_concierge_replies = ?,
      auto_store_sync = ?,
      guest_capacity = ?,
      booked_vendor_ids = ?,
      last_auto_run = ?
    WHERE user_id = ?
  `).run(
    next.autoSyncBudget ? 1 : 0,
    next.autoTimeline ? 1 : 0,
    next.autoRsvpReminders ? 1 : 0,
    next.autoConciergeReplies ? 1 : 0,
    next.autoStoreSync ? 1 : 0,
    next.guestCapacity,
    JSON.stringify(next.bookedVendorIds),
    next.lastAutoRun,
    userId
  );

  return next;
}

function mapMilestoneRow(row: any): DbMilestone {
  return {
    id: row.id,
    date: row.date_label,
    title: row.title,
    location: row.location || 'Nairobi',
    completed: Boolean(row.completed),
    category: row.category || 'General',
  };
}

export function seedDefaultMilestones(userId: string) {
  const existing = db.prepare('SELECT COUNT(*) as count FROM milestones WHERE user_id = ?').get(userId) as { count: number };
  if (existing.count > 0) return;

  const user = findUserById(userId);
  const weddingDate = user?.wedding_date || '12 December 2026';
  const venue = user?.venue || 'Karen Blixen Coffee Garden, Nairobi';

  const insert = db.prepare(`
    INSERT INTO milestones (id, user_id, date_label, title, location, completed, category)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  const defaults = [
    { date: 'Sat · 01:30 PM', title: 'Cake Tasting & Veil Fitting', location: 'Karen Atelier', completed: 0, cat: 'Attire' },
    { date: 'Tue · 09:00 AM', title: 'Floral Design & Silhouette Review', location: 'Westlands Suite', completed: 0, cat: 'Decor' },
    { date: '14 Nov 2026', title: 'Bridal Shower · Champagne & Pearls', location: 'Karen Country Club', completed: 1, cat: 'Celebration' },
    { date: weddingDate, title: 'Official Wedding Ceremony', location: venue, completed: 0, cat: 'Ceremony' },
  ];

  defaults.forEach((d, idx) => {
    insert.run(`ms_${userId.slice(-6)}_${idx}`, userId, d.date, d.title, d.location, d.completed, d.cat);
  });
}

export function getUserMilestones(userId: string): DbMilestone[] {
  seedDefaultMilestones(userId);
  const rows = db.prepare('SELECT * FROM milestones WHERE user_id = ? ORDER BY completed ASC, created_at DESC').all(userId) as any[];
  return rows.map(mapMilestoneRow);
}

export function addUserMilestone(
  userId: string,
  data: { date?: string; title: string; location?: string; category?: string; completed?: boolean }
): DbMilestone {
  const id = 'ms_' + crypto.randomBytes(6).toString('hex');
  db.prepare(`
    INSERT INTO milestones (id, user_id, date_label, title, location, completed, category)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    userId,
    (data.date || 'Upcoming').trim(),
    data.title.trim(),
    (data.location || 'Nairobi').trim(),
    data.completed ? 1 : 0,
    data.category || 'General'
  );
  const row = db.prepare('SELECT * FROM milestones WHERE id = ?').get(id);
  return mapMilestoneRow(row);
}

export function toggleUserMilestone(userId: string, milestoneId: string): DbMilestone | null {
  const existing = db.prepare('SELECT * FROM milestones WHERE id = ? AND user_id = ?').get(milestoneId, userId) as any;
  if (!existing) return null;
  const nextVal = existing.completed ? 0 : 1;
  db.prepare('UPDATE milestones SET completed = ? WHERE id = ? AND user_id = ?').run(nextVal, milestoneId, userId);
  return mapMilestoneRow(db.prepare('SELECT * FROM milestones WHERE id = ?').get(milestoneId));
}

export function deleteUserMilestone(userId: string, milestoneId: string) {
  return db.prepare('DELETE FROM milestones WHERE id = ? AND user_id = ?').run(milestoneId, userId);
}

export function autoGenerateTimeline(userId: string): { added: number; milestones: DbMilestone[] } {
  const user = findUserById(userId);
  const venue = user?.venue || 'Karen Blixen Coffee Garden, Nairobi';
  const parsedWedding = parseWeddingDateFlexible(user?.wedding_date) || new Date(Date.now() + 30 * 86400000);
  const now = new Date();

  const offsetDate = (daysBeforeWedding: number) => {
    const target = new Date(parsedWedding.getTime() - daysBeforeWedding * 86400000);
    const effective = target < now ? new Date(now.getTime() + Math.max(1, Math.round((parsedWedding.getTime() - now.getTime()) / 86400000 / 2)) * 86400000) : target;
    return formatShortDate(effective);
  };

  // Sync the Official Wedding Ceremony row with latest wedding_date & venue
  db.prepare(`
    UPDATE milestones SET date_label = ?, location = ?
    WHERE user_id = ? AND title = 'Official Wedding Ceremony'
  `).run(user?.wedding_date || formatShortDate(parsedWedding), venue, userId);

  const blueprint = [
    { date: offsetDate(45), title: 'Menu Tasting & Seating Plan Lock', location: venue, cat: 'Catering' },
    { date: offsetDate(21), title: 'Final Couture Gown Alterations', location: 'Karen Flagship Atelier', cat: 'Attire' },
    { date: offsetDate(14), title: 'Send Final Guest List & Dietary Count', location: venue, cat: 'Invitations' },
    { date: offsetDate(7), title: 'Honeymoon Bags & Travel Confirmations', location: 'Nairobi / Coastal Flight', cat: 'Honeymoon' },
    { date: offsetDate(2), title: 'Ceremony Rehearsal & Floral Walkthrough', location: venue, cat: 'Ceremony' },
    { date: user?.wedding_date || formatShortDate(parsedWedding), title: 'Official Wedding Ceremony', location: venue, cat: 'Ceremony' },
  ];

  const existingTitles = new Set(
    (db.prepare('SELECT title FROM milestones WHERE user_id = ?').all(userId) as Array<{ title: string }>).map((r) =>
      r.title.toLowerCase()
    )
  );

  let added = 0;
  const insert = db.prepare(`
    INSERT INTO milestones (id, user_id, date_label, title, location, completed, category)
    VALUES (?, ?, ?, ?, ?, 0, ?)
  `);

  blueprint.forEach((b) => {
    if (!existingTitles.has(b.title.toLowerCase())) {
      insert.run('ms_' + crypto.randomBytes(6).toString('hex'), userId, b.date, b.title, b.location, b.cat);
      added += 1;
    }
  });

  return { added, milestones: getUserMilestones(userId) };
}

export function autoSyncBudgetWithHeadcount(userId: string): { updatedItems: number; totalGuests: number; budget: { targetBudget: number; items: DbBudgetItem[] } } {
  const settings = ensureAutomationSettings(userId);
  const rsvps = db.prepare('SELECT party, status FROM rsvps WHERE user_id = ?').all(userId) as Array<{ party: number; status: string }>;
  const activeGuestCount = rsvps
    .filter((r) => r.status !== 'Declined')
    .reduce((sum, r) => sum + Number(r.party || 1), 0);

  // Use the higher of active invited RSVPs or configured capacity when capacity is reasonable
  const targetHeadcount = activeGuestCount > 0 ? Math.max(activeGuestCount, Math.min(settings.guestCapacity, 220)) : settings.guestCapacity;

  const currentBudget = getUserBudget(userId);
  let updatedItems = 0;

  currentBudget.items.forEach((item) => {
    const lowerName = item.name.toLowerCase();
    const isPerGuest =
      lowerName.includes('catering') ||
      lowerName.includes('cake') ||
      lowerName.includes('stationery') ||
      item.category === 'Stationery & Cake';

    if (isPerGuest && item.quantity > 1 && item.quantity !== targetHeadcount) {
      updateUserBudgetItem(userId, item.id, { quantity: targetHeadcount });
      updatedItems += 1;
    }
  });

  return {
    updatedItems,
    totalGuests: targetHeadcount,
    budget: getUserBudget(userId),
  };
}

export function autoSendRsvpReminders(userId: string): { sentCount: number; guestNames: string[] } {
  const user = findUserById(userId);
  const awaiting = db
    .prepare(`SELECT * FROM rsvps WHERE user_id = ? AND status = 'Awaiting'`)
    .all(userId) as Array<{ id: string; name: string; event: string }>;

  const guestNames: string[] = [];
  const weddingDate = user?.wedding_date || '12 December 2026';
  const venue = user?.venue || 'Karen Blixen Coffee Garden, Nairobi';

  awaiting.forEach((guest) => {
    const thread = createOrGetChatThread(userId, {
      contactName: guest.name,
      contactRole: `Invited Guest · ${guest.event}`,
      avatarColor: '#C89D35',
    });

    const reminderText = `Hi ${guest.name}! A warm automated reminder for our ${guest.event} celebration on ${weddingDate} at ${venue}. Kindly confirm your attendance soon so we can reserve your seat!`;

    const alreadySent = (thread.messages || []).some((m) =>
      m.text.includes('automated reminder for our')
    );
    if (!alreadySent) {
      sendChatMessage(userId, thread.id, { type: 'text', text: reminderText });
      guestNames.push(guest.name);
    }
  });

  return { sentCount: guestNames.length, guestNames };
}

export function autoMatchHoneymoonAndVendors(userId: string): {
  recommendedResort: string;
  resortAddedToBudget: boolean;
  bookedVendorIds: string[];
} {
  const currentBudget = getUserBudget(userId);
  const totalEstimated = currentBudget.items.reduce((s, i) => s + i.allocated, 0);
  const remainingBudget = Math.max(0, currentBudget.targetBudget - totalEstimated);

  // Pick Kenyan honeymoon package fitting remaining budget
  let resort = {
    name: 'Honeymoon · The Ridge Cabin (4 nights)',
    nightly: 95,
    nights: 4,
    contact: 'The Ridge Cabin Concierge',
    location: 'Limuru Highlands',
  };
  if (remainingBudget >= 3200) {
    resort = {
      name: 'Honeymoon · Alfajiri Villas (4 nights)',
      nightly: 680,
      nights: 4,
      contact: 'Alfajiri Villas Concierge',
      location: 'Diani Beach',
    };
  } else if (remainingBudget >= 1400) {
    resort = {
      name: 'Honeymoon · Hemingways Watamu (4 nights)',
      nightly: 310,
      nights: 4,
      contact: 'Hemingways Watamu Concierge',
      location: 'Watamu Marine Park',
    };
  }

  const hasHoneymoonInBudget = currentBudget.items.some((i) => i.category === 'Honeymoon');
  let resortAddedToBudget = false;
  if (!hasHoneymoonInBudget) {
    addUserBudgetItem(userId, {
      name: resort.name,
      category: 'Honeymoon',
      unitPrice: resort.nightly,
      quantity: resort.nights,
      spent: 0,
      status: 'Pending',
    });
    resortAddedToBudget = true;
  }

  // Ensure curated core vendors are marked booked & have a concierge welcome thread
  const settings = ensureAutomationSettings(userId);
  const autoVendorIds = Array.from(new Set([...settings.bookedVendorIds, 'v1', 'v4', 'v5', 'v9']));
  updateAutomationSettings(userId, { bookedVendorIds: autoVendorIds });

  const thread = createOrGetChatThread(userId, {
    contactName: resort.contact,
    contactRole: resort.location,
    avatarColor: '#059669',
    initialGreeting: `Jambo! Your ${resort.nights}-night honeymoon inquiry at ${resort.location} ($${resort.nightly}/night EA Resident rate) is shortlisted and reserved on hold.`,
  });

  if (thread.messages.length === 0) {
    sendChatMessage(userId, thread.id, {
      type: 'text',
      text: `Hi Concierge! Please hold our ${resort.nights}-night romantic honeymoon dates around our wedding.`,
    });
  }

  return {
    recommendedResort: resort.contact.replace(' Concierge', ''),
    resortAddedToBudget,
    bookedVendorIds: autoVendorIds,
  };
}

export function createSalonBooking(
  userId: string | null,
  data: { salon: string; fullName: string; email: string; phone: string; weddingDate: string; notes?: string }
) {
  const id = 'bk_' + crypto.randomBytes(6).toString('hex');
  db.prepare(`
    INSERT INTO bookings (id, user_id, salon, full_name, email, phone, wedding_date, notes, status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Confirmed')
  `).run(id, userId, data.salon, data.fullName, data.email, data.phone, data.weddingDate, data.notes || '');

  let milestone: DbMilestone | null = null;
  if (userId) {
    milestone = addUserMilestone(userId, {
      date: data.weddingDate || 'Upcoming',
      title: `Private Atelier Fitting · ${data.salon.split('—')[0].trim()}`,
      location: data.salon,
      category: 'Fitting',
      completed: false,
    });

    const thread = createOrGetChatThread(userId, {
      contactName: data.salon.split('—')[0].trim(),
      contactRole: 'Salon Stylist',
      avatarColor: '#C89D35',
      initialGreeting: `Confirmed! Your private Champagne fitting at ${data.salon} for ${data.weddingDate} is scheduled. Notes received: ${data.notes || 'Classic Couture Consultation'}.`,
    });
    markThreadRead(userId, thread.id);
  }

  return { id, status: 'Confirmed', milestone };
}

export function syncOrderToBudgetAndCalendar(
  userId: string,
  items: Array<{ name: string; category: string; price: number; qty: number }>
) {
  const settings = ensureAutomationSettings(userId);
  if (!settings.autoStoreSync) {
    return { synced: false, addedItems: [] };
  }

  const addedItems: DbBudgetItem[] = [];
  items.forEach((p) => {
    const cat =
      p.category === 'dresses' || p.category === 'veils'
        ? 'Attire'
        : p.category === 'jewelry' || p.category === 'shoes' || p.category === 'accessories'
        ? 'Accessories'
        : 'Other';
    const created = addUserBudgetItem(userId, {
      name: `Boutique · ${p.name}`,
      category: cat,
      unitPrice: p.price,
      quantity: p.qty,
      spent: p.price * p.qty,
      status: 'Paid',
    });
    addedItems.push(created);
  });

  const milestone = addUserMilestone(userId, {
    date: 'In 2 Weeks',
    title: `Couture Fitting & Delivery (${items.map((i) => i.name).slice(0, 2).join(', ')})`,
    location: 'Karen Flagship Atelier',
    category: 'Attire',
    completed: false,
  });

  return { synced: true, addedItems, milestone };
}

export function generateSmartConciergeReply(
  userId: string,
  threadId: string
): DbChatMessage | null {
  const settings = ensureAutomationSettings(userId);
  if (!settings.autoConciergeReplies) return null;

  const thread = db.prepare('SELECT * FROM chat_threads WHERE id = ? AND user_id = ?').get(threadId, userId) as any;
  if (!thread) return null;

  // Do not auto-reply if messaging another real human registered account in SQLite
  if (thread.peer_user_id) {
    const realPeer = findUserById(thread.peer_user_id);
    if (realPeer) return null;
  }

  const lastUserMsg = db
    .prepare(`SELECT * FROM chat_messages WHERE thread_id = ? AND sender = 'me' ORDER BY created_at DESC LIMIT 1`)
    .get(threadId) as any;
  if (!lastUserMsg) return null;

  const user = findUserById(userId);
  const firstName = user?.name.split(' ')[0] || 'there';
  const weddingDate = user?.wedding_date || '12 December 2026';
  const venue = user?.venue || 'Karen Blixen Coffee Garden, Nairobi';
  const contact = String(thread.contact_name || '');
  const textLower = String(lastUserMsg.text_content || '').toLowerCase();

  let reply = '';
  const contactLower = contact.toLowerCase();

  if (contactLower.includes('david') || String(thread.contact_role).toLowerCase().includes('partner')) {
    if (textLower.includes('diani') || textLower.includes('alfajiri')) {
      reply = `Alfajiri Villas in Diani sounds dreamy! Let's lock in 4 nights right after ${weddingDate}. I'll check our Honeymoon tab numbers too ❤️`;
    } else if (textLower.includes('ridge') || textLower.includes('cabin')) {
      reply = `A cozy escape at The Ridge Cabin right after ${venue} will feel so relaxing! Want me to message their concierge to hold the dates?`;
    } else {
      reply = `Love that idea ${firstName}! Everything for ${weddingDate} at ${venue} is coming together so smoothly ✨`;
    }
  } else if (contactLower.includes('elena') || contactLower.includes('stylist') || contactLower.includes('atelier')) {
    if (textLower.includes('fitting') || textLower.includes('book') || textLower.includes('date') || textLower.includes('veil')) {
      reply = `Wonderful, ${firstName}! I have reserved a priority fitting slot at our Karen Atelier ahead of ${weddingDate}. Your cathedral veil & silk bodice measurements are pre-loaded.`;
    } else {
      reply = `Thank you ${firstName}! Our seamstresses noted your styling details for ${weddingDate}. Share any gown or veil photos here anytime!`;
    }
  } else if (contactLower.includes('wanjiku') || contactLower.includes('coordinator')) {
    const rsvps = db.prepare(`SELECT COUNT(*) as count FROM rsvps WHERE user_id = ? AND status = 'Attending'`).get(userId) as { count: number };
    reply = `Got it ${firstName}! I've synced your notes for ${venue} (${rsvps.count} confirmed parties so far) and updated your floral & catering coordination sheet.`;
  } else if (contactLower.includes('concierge') || contactLower.includes('villa') || contactLower.includes('cabin') || contactLower.includes('watamu') || contactLower.includes('mara') || contactLower.includes('majlis')) {
    reply = `Jambo ${firstName}! Thank you for reaching out. We have suite availability following ${weddingDate} with complimentary champagne breakfast, sunset transfers, and our full honeymoon perk package. Shall I hold a provisional booking for you?`;
  } else if (contactLower.includes('bella') || contactLower.includes('serena') || contactLower.includes('lumière') || contactLower.includes('maison') || contactLower.includes('heirloom')) {
    reply = `Hello ${firstName}! We are available on ${weddingDate} at ${venue}. We've attached our tailored package estimate for your celebration — let us know when you'd like to confirm!`;
  } else if (String(thread.contact_role).toLowerCase().includes('guest')) {
    reply = `Thank you so much for the update ${firstName}! We cannot wait to celebrate with you at ${venue} on ${weddingDate} 🥂`;
  } else {
    reply = `Thanks ${firstName}! Received your message and updated our notes for ${weddingDate}.`;
  }

  const msgId = 'msg_' + crypto.randomBytes(6).toString('hex');
  const timeLabel = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  db.prepare(`
    INSERT INTO chat_messages (id, thread_id, sender, sender_name, message_type, text_content, time_label, status)
    VALUES (?, ?, 'them', ?, 'text', ?, ?, 'read')
  `).run(msgId, threadId, contact, reply, timeLabel);

  db.prepare('UPDATE chat_threads SET updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(threadId);
  return mapChatMessage(db.prepare('SELECT * FROM chat_messages WHERE id = ?').get(msgId));
}

export function runFullAutoPilot(userId: string) {
  const timelineRes = autoGenerateTimeline(userId);
  const budgetRes = autoSyncBudgetWithHeadcount(userId);
  const rsvpRes = autoSendRsvpReminders(userId);
  const matchRes = autoMatchHoneymoonAndVendors(userId);

  const nowIso = new Date().toISOString();
  const automation = updateAutomationSettings(userId, {
    autoSyncBudget: true,
    autoTimeline: true,
    autoRsvpReminders: true,
    autoConciergeReplies: true,
    autoStoreSync: true,
    lastAutoRun: nowIso,
  });

  return {
    summary: {
      milestonesAdded: timelineRes.added,
      budgetItemsScaled: budgetRes.updatedItems,
      rsvpRemindersSent: rsvpRes.sentCount,
      recommendedResort: matchRes.recommendedResort,
      resortAddedToBudget: matchRes.resortAddedToBudget,
      bookedVendorCount: matchRes.bookedVendorIds.length,
    },
    automation,
    milestones: timelineRes.milestones,
    budget: budgetRes.budget,
    rsvps: getUserRsvps(userId),
    threads: getUserChatThreads(userId),
  };
}



