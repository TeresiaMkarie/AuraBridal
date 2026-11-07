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
      category TEXT NOT NULL,
      allocated REAL DEFAULT 0,
      spent REAL DEFAULT 0,
      status TEXT DEFAULT 'Pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Seed default demonstration bridal profile if no users exist
  const existingCount = db.prepare('SELECT COUNT(*) as count FROM users').get() as { count: number };
  if (existingCount.count === 0) {
    const salt = bcrypt.genSaltSync(10);
    const hash = bcrypt.hashSync('password123', salt);
    const defaultUserId = 'user-alexandra-vance';

    db.prepare(`
      INSERT INTO users (id, email, password_hash, name, role, wedding_date, partner_name, venue, avatar_url)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      defaultUserId,
      'alexandra.vance@couture.com',
      hash,
      'Alexandra Vance',
      'Bride',
      '12 December 2026',
      'David Kamau',
      'Karen Blixen Coffee Garden, Nairobi',
      '/images/real-wedding-paris.jpg'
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
  }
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
    INSERT INTO users (id, email, password_hash, name, role, wedding_date)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    id,
    data.email.trim().toLowerCase(),
    passwordHash,
    data.name.trim(),
    data.role || 'Bride',
    data.weddingDate || '12 December 2026'
  );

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
