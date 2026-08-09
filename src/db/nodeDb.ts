import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

const DB_PATH = path.resolve(process.cwd(), 'backend/database/energyforecast.db');

// Ensure parent folder exists
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

export const db = new DatabaseSync(DB_PATH);

// Initialize DB Tables
export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS user_settings (
      id TEXT PRIMARY KEY,
      user_id TEXT UNIQUE NOT NULL,
      monthly_budget REAL DEFAULT 3000.0,
      tariff_configuration TEXT DEFAULT '{"baseRate": 8.6, "slabEnabled": true}',
      currency TEXT DEFAULT 'INR',
      notification_preferences TEXT DEFAULT '{"emailAlerts": true, "pushNotifications": true, "budgetWarnings": true}',
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS energy_data (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      timestamp TEXT NOT NULL,
      energy_kwh REAL NOT NULL,
      voltage REAL,
      current REAL,
      power REAL,
      appliance TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS bills (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      billing_period TEXT NOT NULL,
      consumption REAL NOT NULL,
      bill_amount REAL NOT NULL,
      status TEXT DEFAULT 'Paid',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS appliances (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      category TEXT DEFAULT 'General',
      power_rating REAL DEFAULT 100.0,
      usage_hours REAL DEFAULT 1.0,
      daily_consumption REAL DEFAULT 1.0,
      monthly_consumption REAL DEFAULT 30.0,
      status TEXT DEFAULT 'Active',
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS alerts (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      alert_type TEXT NOT NULL,
      severity TEXT DEFAULT 'info',
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      read_status INTEGER DEFAULT 0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS recommendations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      priority TEXT DEFAULT 'medium',
      estimated_saving_kwh REAL DEFAULT 0.0,
      estimated_saving_cost REAL DEFAULT 0.0,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  // Column migrations for Firebase UID and Photo URL
  try {
    db.exec("ALTER TABLE users ADD COLUMN firebase_uid TEXT;");
  } catch (_e) {}
  try {
    db.exec("ALTER TABLE users ADD COLUMN photo_url TEXT;");
  } catch (_e) {}

  // Ensure default demo user exists in DB for fallback compatibility
  const demoEmail = 'user@energyforecast.ai';
  const existing = getUserByEmail(demoEmail);
  if (!existing) {
    createUser({
      name: 'Smart Meter User',
      email: demoEmail,
      password: 'password123'
    });
  }
}

// Security: Password Hashing
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha256').toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  try {
    const parts = storedHash.split(':');
    if (parts.length !== 2) return false;
    const [salt, hash] = parts;
    const computed = crypto.pbkdf2Sync(password, salt, 10000, 64, 'sha256').toString('hex');
    return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(computed, 'hex'));
  } catch (err) {
    return false;
  }
}

// JWT Token generation & verification
const JWT_SECRET = process.env.JWT_SECRET || 'energyforecast_jwt_secret_2026';

export function generateJwtToken(user: { id: string; email: string; name: string }): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const exp = Math.floor(Date.now() / 1000) + (30 * 24 * 60 * 60); // 30 days
  const payload = Buffer.from(JSON.stringify({ sub: user.id, email: user.email, name: user.name, exp })).toString('base64url');
  const signature = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${payload}`).digest('base64url');
  return `${header}.${payload}.${signature}`;
}

export function verifyJwtToken(token: string): { userId: string; email: string; name: string } | null {
  try {
    if (!token) return null;
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, payload, signature] = parts;
    const expectedSig = crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${payload}`).digest('base64url');
    if (signature !== expectedSig) return null;

    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
    if (data.exp && Math.floor(Date.now() / 1000) > data.exp) return null;
    return { userId: data.sub, email: data.email, name: data.name };
  } catch (err) {
    return null;
  }
}

// User CRUD
export function getUserByEmail(email: string): any {
  const stmt = db.prepare('SELECT * FROM users WHERE LOWER(email) = LOWER(?)');
  return stmt.get(email.trim());
}

export function getUserById(id: string): any {
  const stmt = db.prepare('SELECT * FROM users WHERE id = ? OR firebase_uid = ?');
  return stmt.get(id, id);
}

export function getUserByFirebaseUid(uid: string): any {
  const stmt = db.prepare('SELECT * FROM users WHERE firebase_uid = ? OR id = ?');
  return stmt.get(uid, uid);
}

export function createOrUpdateFirebaseUser({ uid, name, email, photoUrl }: { uid: string; name: string; email: string; photoUrl?: string }): any {
  const existingByUid = getUserByFirebaseUid(uid);
  if (existingByUid) {
    db.prepare('UPDATE users SET name = ?, email = ?, photo_url = COALESCE(?, photo_url), updated_at = CURRENT_TIMESTAMP WHERE id = ? OR firebase_uid = ?').run(
      name || existingByUid.name,
      email ? email.toLowerCase() : existingByUid.email,
      photoUrl || null,
      existingByUid.id,
      uid
    );
    return getUserById(existingByUid.id);
  }

  const existingByEmail = getUserByEmail(email);
  if (existingByEmail) {
    db.prepare('UPDATE users SET firebase_uid = ?, name = ?, photo_url = COALESCE(?, photo_url), updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(
      uid,
      name || existingByEmail.name,
      photoUrl || null,
      existingByEmail.id
    );
    return getUserById(existingByEmail.id);
  }

  // Create new user record with firebase_uid
  const userId = uid; // Use Firebase UID directly as user ID for pristine 1:1 mapping
  const stmt = db.prepare('INSERT INTO users (id, firebase_uid, name, email, password_hash, photo_url) VALUES (?, ?, ?, ?, ?, ?)');
  stmt.run(userId, uid, name || 'Google User', email.toLowerCase(), 'FIREBASE_OAUTH', photoUrl || null);

  // Seed default settings and data for new Google user
  const settingsId = crypto.randomUUID();
  db.prepare('INSERT INTO user_settings (id, user_id, monthly_budget, currency) VALUES (?, ?, ?, ?)').run(settingsId, userId, 3000.0, 'INR');

  const bills = [
    { period: 'July 2026', kwh: 265, amount: 2279 },
    { period: 'June 2026', kwh: 290, amount: 2494 },
    { period: 'May 2026', kwh: 310, amount: 2666 }
  ];
  for (const b of bills) {
    db.prepare('INSERT INTO bills (id, user_id, billing_period, consumption, bill_amount, status) VALUES (?, ?, ?, ?, ?, ?)').run(
      crypto.randomUUID(), userId, b.period, b.kwh, b.amount, 'Paid'
    );
  }

  const appliances = [
    { name: 'Air Conditioner (1.5 Ton)', category: 'Cooling', rating: 1500, hours: 6.5, daily: 9.75, monthly: 292.5 },
    { name: 'Refrigerator (350L)', category: 'Kitchen', rating: 200, hours: 24.0, daily: 2.4, monthly: 72.0 },
    { name: 'Smart TV & Soundbar', category: 'Entertainment', rating: 150, hours: 5.0, daily: 0.75, monthly: 22.5 }
  ];
  for (const app of appliances) {
    db.prepare('INSERT INTO appliances (id, user_id, name, category, power_rating, usage_hours, daily_consumption, monthly_consumption, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
      crypto.randomUUID(), userId, app.name, app.category, app.rating, app.hours, app.daily, app.monthly, 'Active'
    );
  }

  db.prepare('INSERT INTO alerts (id, user_id, alert_type, severity, title, message, read_status) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    crypto.randomUUID(), userId, 'welcome', 'info', 'Google Sign-In Account Initialized', 'Welcome to ENERGYFORECAST AI. Your data is isolated and protected by Firebase Authentication.', 0
  );

  db.prepare('INSERT INTO recommendations (id, user_id, title, message, priority, estimated_saving_kwh, estimated_saving_cost) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    crypto.randomUUID(), userId, 'Optimized Cooling Schedule', 'Raise AC temperature setting to 24°C to reduce monthly compressor consumption by 15%.', 'high', 43.8, 376.6
  );

  return getUserById(userId);
}

export function createUser({ name, email, password }: { name: string; email: string; password: string }): any {
  const userId = crypto.randomUUID();
  const pwdHash = hashPassword(password);

  const stmt = db.prepare('INSERT INTO users (id, name, email, password_hash) VALUES (?, ?, ?, ?)');
  stmt.run(userId, name.trim(), email.trim().toLowerCase(), pwdHash);

  // Insert settings
  const settingsId = crypto.randomUUID();
  const settingsStmt = db.prepare('INSERT INTO user_settings (id, user_id, monthly_budget, currency) VALUES (?, ?, ?, ?)');
  settingsStmt.run(settingsId, userId, 3000.0, 'INR');

  // Insert default seed bills for user
  const bills = [
    { period: 'July 2026', kwh: 265, amount: 2279 },
    { period: 'June 2026', kwh: 290, amount: 2494 },
    { period: 'May 2026', kwh: 310, amount: 2666 },
    { period: 'April 2026', kwh: 280, amount: 2408 }
  ];
  for (const b of bills) {
    db.prepare('INSERT INTO bills (id, user_id, billing_period, consumption, bill_amount, status) VALUES (?, ?, ?, ?, ?, ?)').run(
      crypto.randomUUID(), userId, b.period, b.kwh, b.amount, 'Paid'
    );
  }

  // Insert default appliances for user
  const appliances = [
    { name: 'Air Conditioner (1.5 Ton)', category: 'Cooling', rating: 1500, hours: 6.5, daily: 9.75, monthly: 292.5 },
    { name: 'Refrigerator (350L)', category: 'Kitchen', rating: 200, hours: 24.0, daily: 2.4, monthly: 72.0 },
    { name: 'Washing Machine', category: 'Laundry', rating: 500, hours: 1.5, daily: 0.75, monthly: 22.5 },
    { name: 'Water Heater / Geyser', category: 'Heating', rating: 2000, hours: 1.0, daily: 2.0, monthly: 60.0 }
  ];
  for (const app of appliances) {
    db.prepare('INSERT INTO appliances (id, user_id, name, category, power_rating, usage_hours, daily_consumption, monthly_consumption, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
      crypto.randomUUID(), userId, app.name, app.category, app.rating, app.hours, app.daily, app.monthly, 'Active'
    );
  }

  // Insert default alerts for user
  db.prepare('INSERT INTO alerts (id, user_id, alert_type, severity, title, message, read_status) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    crypto.randomUUID(), userId, 'usage_status', 'warning', 'Real-Time Load Deviation Evaluated', 'Current household load monitored against rolling baseline.', 0
  );
  db.prepare('INSERT INTO alerts (id, user_id, alert_type, severity, title, message, read_status) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    crypto.randomUUID(), userId, 'forecast_high', 'warning', 'Bi-LSTM Forecast Alert', "Tomorrow's consumption projected to reach peak demand levels.", 0
  );

  // Insert default recommendations
  db.prepare('INSERT INTO recommendations (id, user_id, title, message, priority, estimated_saving_kwh, estimated_saving_cost) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    crypto.randomUUID(), userId, 'Optimized Cooling Schedule', 'Raise AC temperature setting to 24°C to reduce monthly compressor consumption by 15%.', 'high', 43.8, 376.6
  );

  return getUserById(userId);
}

// User Settings
export function getUserSettings(userId: string): any {
  const stmt = db.prepare('SELECT * FROM user_settings WHERE user_id = ?');
  let row = stmt.get(userId);
  if (!row) {
    const settingsId = crypto.randomUUID();
    db.prepare('INSERT INTO user_settings (id, user_id, monthly_budget, currency) VALUES (?, ?, ?, ?)').run(settingsId, userId, 3000.0, 'INR');
    row = db.prepare('SELECT * FROM user_settings WHERE user_id = ?').get(userId);
  }
  return row;
}

export function updateUserSettings(userId: string, data: { monthly_budget?: number; currency?: string; notification_preferences?: string; tariff_configuration?: string; name?: string; email?: string }) {
  if (data.name || data.email) {
    if (data.name) {
      db.prepare('UPDATE users SET name = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(data.name, userId);
    }
    if (data.email) {
      db.prepare('UPDATE users SET email = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(data.email.toLowerCase(), userId);
    }
  }

  const current = getUserSettings(userId);
  const monthly_budget = data.monthly_budget !== undefined ? data.monthly_budget : current.monthly_budget;
  const currency = data.currency || current.currency;
  const notification_preferences = data.notification_preferences || current.notification_preferences;
  const tariff_configuration = data.tariff_configuration || current.tariff_configuration;

  db.prepare(`
    UPDATE user_settings 
    SET monthly_budget = ?, currency = ?, notification_preferences = ?, tariff_configuration = ?
    WHERE user_id = ?
  `).run(monthly_budget, currency, notification_preferences, tariff_configuration, userId);

  return getUserSettings(userId);
}

// User Data Queries (Isolated by userId)
export function getUserBills(userId: string): any[] {
  return db.prepare('SELECT * FROM bills WHERE user_id = ? ORDER BY created_at DESC').all(userId);
}

export function addUserBill(userId: string, bill: { billing_period: string; consumption: number; bill_amount: number; status?: string }) {
  const id = crypto.randomUUID();
  db.prepare('INSERT INTO bills (id, user_id, billing_period, consumption, bill_amount, status) VALUES (?, ?, ?, ?, ?, ?)').run(
    id, userId, bill.billing_period, bill.consumption, bill.bill_amount, bill.status || 'Paid'
  );
  return db.prepare('SELECT * FROM bills WHERE id = ?').get(id);
}

export function getUserAppliances(userId: string): any[] {
  return db.prepare('SELECT * FROM appliances WHERE user_id = ?').all(userId);
}

export function addUserAppliance(userId: string, app: any) {
  const id = crypto.randomUUID();
  db.prepare('INSERT INTO appliances (id, user_id, name, category, power_rating, usage_hours, daily_consumption, monthly_consumption, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)').run(
    id, userId, app.name, app.category || 'General', app.power_rating || 100, app.usage_hours || 1, app.daily_consumption || 1, app.monthly_consumption || 30, app.status || 'Active'
  );
  return db.prepare('SELECT * FROM appliances WHERE id = ?').get(id);
}

export function getUserAlerts(userId: string): any[] {
  return db.prepare('SELECT * FROM alerts WHERE user_id = ? ORDER BY created_at DESC').all(userId);
}

export function addUserAlert(userId: string, alert: any) {
  // Prevent duplicate titles for user
  const dup = db.prepare('SELECT id FROM alerts WHERE user_id = ? AND title = ? AND read_status = 0').get(userId, alert.title);
  if (dup) return dup;

  const id = crypto.randomUUID();
  db.prepare('INSERT INTO alerts (id, user_id, alert_type, severity, title, message, read_status) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    id, userId, alert.alert_type || 'info', alert.severity || 'info', alert.title, alert.message, alert.read_status ? 1 : 0
  );
  return db.prepare('SELECT * FROM alerts WHERE id = ?').get(id);
}

export function getUserRecommendations(userId: string): any[] {
  return db.prepare('SELECT * FROM recommendations WHERE user_id = ? ORDER BY created_at DESC').all(userId);
}

export function addUserRecommendation(userId: string, rec: any) {
  const id = crypto.randomUUID();
  db.prepare('INSERT INTO recommendations (id, user_id, title, message, priority, estimated_saving_kwh, estimated_saving_cost) VALUES (?, ?, ?, ?, ?, ?, ?)').run(
    id, userId, rec.title, rec.message, rec.priority || 'medium', rec.estimated_saving_kwh || 0, rec.estimated_saving_cost || 0
  );
  return db.prepare('SELECT * FROM recommendations WHERE id = ?').get(id);
}

export function getUserEnergyData(userId: string): any[] {
  return db.prepare('SELECT * FROM energy_data WHERE user_id = ? ORDER BY timestamp DESC').all(userId);
}

export function addUserEnergyData(userId: string, data: any) {
  const id = crypto.randomUUID();
  db.prepare('INSERT INTO energy_data (id, user_id, timestamp, energy_kwh, voltage, current, power, appliance) VALUES (?, ?, ?, ?, ?, ?, ?, ?)').run(
    id, userId, data.timestamp, data.energy_kwh, data.voltage || null, data.current || null, data.power || null, data.appliance || null
  );
  return db.prepare('SELECT * FROM energy_data WHERE id = ?').get(id);
}
