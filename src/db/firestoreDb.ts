import { initializeApp, getApps, getApp } from "firebase-admin/app";
import { getAuth as getAdminAuth } from "firebase-admin/auth";
import { getFirestore, Firestore, Timestamp } from "firebase-admin/firestore";
import crypto from "crypto";
import firebaseConfigJson from "../../firebase-applet-config.json";

// Initialize Firebase Admin App
const adminApp = getApps().length === 0
  ? initializeApp({
      projectId: firebaseConfigJson.projectId
    })
  : getApp();

export const adminAuth = getAdminAuth(adminApp);

// Initialize Cloud Firestore database instance using configured Database ID
const databaseId = firebaseConfigJson.firestoreDatabaseId;
export const firestore: Firestore = databaseId 
  ? getFirestore(adminApp, databaseId) 
  : getFirestore(adminApp);

// Password Hashing Helpers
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
  } catch (_e) {
    return false;
  }
}

// JWT Helpers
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
    const decodedPayload = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8'));
    if (decodedPayload.exp && Math.floor(Date.now() / 1000) > decodedPayload.exp) return null;
    return { userId: decodedPayload.sub, email: decodedPayload.email, name: decodedPayload.name };
  } catch (_e) {
    return null;
  }
}

// In-Memory Fallback Cache when Firestore throws PERMISSION_DENIED or is unreachable
interface MemoryStore {
  users: Map<string, any>;
  user_settings: Map<string, any>;
  bills: Map<string, any[]>;
  appliances: Map<string, any[]>;
  alerts: Map<string, any[]>;
  recommendations: Map<string, any[]>;
}

const memStore: MemoryStore = {
  users: new Map(),
  user_settings: new Map(),
  bills: new Map(),
  appliances: new Map(),
  alerts: new Map(),
  recommendations: new Map()
};

// Seed default demo data into memory store
function seedMemoryStore() {
  const demoEmail = 'user@energyforecast.ai';
  const demoId = 'default_user';
  const pwdHash = hashPassword('demo123456');

  memStore.users.set(demoId, {
    id: demoId,
    firebase_uid: demoId,
    name: 'Smart Meter User',
    email: demoEmail,
    password_hash: pwdHash,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  });

  memStore.user_settings.set(demoId, {
    id: demoId,
    user_id: demoId,
    monthly_budget: 3000.0,
    tariff_configuration: JSON.stringify({ baseRate: 8.6, slabEnabled: true }),
    currency: 'INR',
    notification_preferences: JSON.stringify({ emailAlerts: true, pushNotifications: true, budgetWarnings: true }),
    updated_at: new Date().toISOString()
  });

  memStore.bills.set(demoId, [
    { id: 'b1', user_id: demoId, billing_period: 'July 2026', consumption: 265, bill_amount: 2279, status: 'Paid' },
    { id: 'b2', user_id: demoId, billing_period: 'June 2026', consumption: 290, bill_amount: 2494, status: 'Paid' },
    { id: 'b3', user_id: demoId, billing_period: 'May 2026', consumption: 310, bill_amount: 2666, status: 'Paid' },
    { id: 'b4', user_id: demoId, billing_period: 'April 2026', consumption: 280, bill_amount: 2408, status: 'Paid' }
  ]);

  memStore.appliances.set(demoId, [
    { id: 'app1', user_id: demoId, name: 'Air Conditioner (1.5 Ton)', category: 'Cooling', power_rating: 1500, usage_hours: 6.5, daily_consumption: 9.75, monthly_consumption: 292.5, status: 'Active' },
    { id: 'app2', user_id: demoId, name: 'Refrigerator (350L)', category: 'Kitchen', power_rating: 200, usage_hours: 24.0, daily_consumption: 2.4, monthly_consumption: 72.0, status: 'Active' },
    { id: 'app3', user_id: demoId, name: 'Washing Machine', category: 'Laundry', power_rating: 500, usage_hours: 1.5, daily_consumption: 0.75, monthly_consumption: 22.5, status: 'Active' },
    { id: 'app4', user_id: demoId, name: 'Water Heater / Geyser', category: 'Heating', power_rating: 2000, usage_hours: 1.0, daily_consumption: 2.0, monthly_consumption: 60.0, status: 'Active' }
  ]);

  memStore.alerts.set(demoId, [
    { id: 'al1', user_id: demoId, alert_type: 'usage_status', severity: 'warning', title: 'Real-Time Load Deviation Evaluated', message: 'Current household load monitored against rolling baseline.', read_status: 0 },
    { id: 'al2', user_id: demoId, alert_type: 'forecast_high', severity: 'warning', title: 'Bi-LSTM Forecast Alert', message: "Tomorrow's consumption projected to reach peak demand levels.", read_status: 0 }
  ]);

  memStore.recommendations.set(demoId, [
    { id: 'rec1', user_id: demoId, title: 'Optimized Cooling Schedule', message: 'Raise AC temperature setting to 24°C to reduce monthly compressor consumption by 15%.', priority: 'high', estimated_saving_kwh: 43.8, estimated_saving_cost: 376.6 }
  ]);
}

seedMemoryStore();

// Ensure default demo user exists in Firestore or memory
export async function initFirestoreDatabase() {
  try {
    const demoEmail = 'user@energyforecast.ai';
    const existing = await getUserByEmail(demoEmail);
    if (!existing) {
      const demoId = 'default_user';
      const pwdHash = hashPassword('demo123456');
      
      await firestore.collection('users').doc(demoId).set({
        id: demoId,
        name: 'Smart Meter User',
        email: demoEmail,
        password_hash: pwdHash,
        created_at: Timestamp.now(),
        updated_at: Timestamp.now()
      });

      await firestore.collection('user_settings').doc(demoId).set({
        id: demoId,
        user_id: demoId,
        monthly_budget: 3000.0,
        tariff_configuration: JSON.stringify({ baseRate: 8.6, slabEnabled: true }),
        currency: 'INR',
        notification_preferences: JSON.stringify({ emailAlerts: true, pushNotifications: true, budgetWarnings: true }),
        updated_at: Timestamp.now()
      });

      // Seed default bills
      const bills = [
        { period: 'July 2026', kwh: 265, amount: 2279 },
        { period: 'June 2026', kwh: 290, amount: 2494 },
        { period: 'May 2026', kwh: 310, amount: 2666 },
        { period: 'April 2026', kwh: 280, amount: 2408 }
      ];
      for (const b of bills) {
        const id = crypto.randomUUID();
        await firestore.collection('bills').doc(id).set({
          id,
          user_id: demoId,
          billing_period: b.period,
          consumption: b.kwh,
          bill_amount: b.amount,
          status: 'Paid',
          created_at: Timestamp.now()
        });
      }

      // Seed default appliances
      const appliances = [
        { name: 'Air Conditioner (1.5 Ton)', category: 'Cooling', rating: 1500, hours: 6.5, daily: 9.75, monthly: 292.5 },
        { name: 'Refrigerator (350L)', category: 'Kitchen', rating: 200, hours: 24.0, daily: 2.4, monthly: 72.0 },
        { name: 'Washing Machine', category: 'Laundry', rating: 500, hours: 1.5, daily: 0.75, monthly: 22.5 },
        { name: 'Water Heater / Geyser', category: 'Heating', rating: 2000, hours: 1.0, daily: 2.0, monthly: 60.0 }
      ];
      for (const app of appliances) {
        const id = crypto.randomUUID();
        await firestore.collection('appliances').doc(id).set({
          id,
          user_id: demoId,
          name: app.name,
          category: app.category,
          power_rating: app.rating,
          usage_hours: app.hours,
          daily_consumption: app.daily,
          monthly_consumption: app.monthly,
          status: 'Active',
          created_at: Timestamp.now()
        });
      }

      // Seed default alerts
      const alerts = [
        { alert_type: 'usage_status', severity: 'warning', title: 'Real-Time Load Deviation Evaluated', message: 'Current household load monitored against rolling baseline.', read_status: 0 },
        { alert_type: 'forecast_high', severity: 'warning', title: 'Bi-LSTM Forecast Alert', message: "Tomorrow's consumption projected to reach peak demand levels.", read_status: 0 }
      ];
      for (const al of alerts) {
        const id = crypto.randomUUID();
        await firestore.collection('alerts').doc(id).set({
          id,
          user_id: demoId,
          ...al,
          created_at: Timestamp.now()
        });
      }

      // Seed default recommendations
      const id = crypto.randomUUID();
      await firestore.collection('recommendations').doc(id).set({
        id,
        user_id: demoId,
        title: 'Optimized Cooling Schedule',
        message: 'Raise AC temperature setting to 24°C to reduce monthly compressor consumption by 15%.',
        priority: 'high',
        estimated_saving_kwh: 43.8,
        estimated_saving_cost: 376.6,
        created_at: Timestamp.now()
      });
    }
  } catch (err: any) {
    console.warn('[Firestore Notice] Operating with in-memory state fallback:', err?.message || err);
  }
}

// User Queries
export async function getUserByEmail(email: string): Promise<any | null> {
  if (!email) return null;
  const cleanEmail = email.trim().toLowerCase();
  try {
    const snapshot = await firestore.collection('users').where('email', '==', cleanEmail).limit(1).get();
    if (!snapshot.empty) return snapshot.docs[0].data();
  } catch (_e) {
    // Fallback to in-memory store
  }

  for (const u of memStore.users.values()) {
    if (u.email === cleanEmail) return u;
  }
  return null;
}

export async function getUserById(id: string): Promise<any | null> {
  if (!id) return null;
  try {
    const doc = await firestore.collection('users').doc(id).get();
    if (doc.exists) return doc.data();

    const snapshot = await firestore.collection('users').where('firebase_uid', '==', id).limit(1).get();
    if (!snapshot.empty) return snapshot.docs[0].data();
  } catch (_e) {
    // Fallback
  }

  if (memStore.users.has(id)) return memStore.users.get(id);
  for (const u of memStore.users.values()) {
    if (u.id === id || u.firebase_uid === id) return u;
  }
  return null;
}

export async function getUserByFirebaseUid(uid: string): Promise<any | null> {
  return getUserById(uid);
}

export async function createOrUpdateFirebaseUser({ uid, name, email, photoUrl }: { uid: string; name: string; email: string; photoUrl?: string }): Promise<any> {
  const existing = await getUserByFirebaseUid(uid);
  if (existing) {
    const updateData: any = {
      name: name || existing.name,
      email: email ? email.toLowerCase() : existing.email,
      updated_at: new Date().toISOString()
    };
    if (photoUrl) updateData.photo_url = photoUrl;

    try {
      await firestore.collection('users').doc(existing.id).update(updateData);
    } catch (_e) {}

    const updated = { ...existing, ...updateData };
    memStore.users.set(existing.id, updated);
    return updated;
  }

  const existingEmail = await getUserByEmail(email);
  if (existingEmail) {
    const updateData: any = {
      firebase_uid: uid,
      name: name || existingEmail.name,
      updated_at: new Date().toISOString()
    };
    if (photoUrl) updateData.photo_url = photoUrl;

    try {
      await firestore.collection('users').doc(existingEmail.id).update(updateData);
    } catch (_e) {}

    const updated = { ...existingEmail, ...updateData };
    memStore.users.set(existingEmail.id, updated);
    return updated;
  }

  // Create new user
  const userId = uid;
  const newUser = {
    id: userId,
    firebase_uid: uid,
    name: name || 'Google User',
    email: email.toLowerCase(),
    password_hash: 'FIREBASE_OAUTH',
    photo_url: photoUrl || null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  try {
    await firestore.collection('users').doc(userId).set({
      ...newUser,
      created_at: Timestamp.now(),
      updated_at: Timestamp.now()
    });
  } catch (_e) {}

  memStore.users.set(userId, newUser);

  // Default settings
  const settings = {
    id: userId,
    user_id: userId,
    monthly_budget: 3000.0,
    currency: 'INR',
    notification_preferences: JSON.stringify({ emailAlerts: true, pushNotifications: true, budgetWarnings: true }),
    tariff_configuration: JSON.stringify({ baseRate: 8.6, slabEnabled: true }),
    updated_at: new Date().toISOString()
  };

  try {
    await firestore.collection('user_settings').doc(userId).set({
      ...settings,
      updated_at: Timestamp.now()
    });
  } catch (_e) {}

  memStore.user_settings.set(userId, settings);

  // Seed default bills into memory
  const bills = [
    { id: crypto.randomUUID(), user_id: userId, billing_period: 'July 2026', consumption: 265, bill_amount: 2279, status: 'Paid' },
    { id: crypto.randomUUID(), user_id: userId, billing_period: 'June 2026', consumption: 290, bill_amount: 2494, status: 'Paid' }
  ];
  memStore.bills.set(userId, bills);

  // Seed default appliances into memory
  const appliances = [
    { id: crypto.randomUUID(), user_id: userId, name: 'Air Conditioner (1.5 Ton)', category: 'Cooling', power_rating: 1500, usage_hours: 6.5, daily_consumption: 9.75, monthly_consumption: 292.5, status: 'Active' },
    { id: crypto.randomUUID(), user_id: userId, name: 'Refrigerator (350L)', category: 'Kitchen', power_rating: 200, usage_hours: 24.0, daily_consumption: 2.4, monthly_consumption: 72.0, status: 'Active' }
  ];
  memStore.appliances.set(userId, appliances);

  // Seed default alerts into memory
  memStore.alerts.set(userId, [
    { id: crypto.randomUUID(), user_id: userId, alert_type: 'welcome', severity: 'info', title: 'Account Initialized', message: 'Welcome to ENERGYFORECAST AI!', read_status: 0 }
  ]);

  // Seed default recommendations into memory
  memStore.recommendations.set(userId, [
    { id: crypto.randomUUID(), user_id: userId, title: 'Optimized Cooling Schedule', message: 'Raise AC temperature setting to 24°C to reduce monthly compressor consumption by 15%.', priority: 'high', estimated_saving_kwh: 43.8, estimated_saving_cost: 376.6 }
  ]);

  return newUser;
}

export async function createUser({ name, email, password }: { name: string; email: string; password: string }): Promise<any> {
  const userId = crypto.randomUUID();
  const pwdHash = hashPassword(password);

  const newUser = {
    id: userId,
    name: name.trim(),
    email: email.trim().toLowerCase(),
    password_hash: pwdHash,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };

  try {
    await firestore.collection('users').doc(userId).set({
      ...newUser,
      created_at: Timestamp.now(),
      updated_at: Timestamp.now()
    });
  } catch (_e) {}

  memStore.users.set(userId, newUser);

  const settings = {
    id: userId,
    user_id: userId,
    monthly_budget: 3000.0,
    currency: 'INR',
    notification_preferences: JSON.stringify({ emailAlerts: true, pushNotifications: true, budgetWarnings: true }),
    tariff_configuration: JSON.stringify({ baseRate: 8.6, slabEnabled: true }),
    updated_at: new Date().toISOString()
  };

  try {
    await firestore.collection('user_settings').doc(userId).set({
      ...settings,
      updated_at: Timestamp.now()
    });
  } catch (_e) {}

  memStore.user_settings.set(userId, settings);

  memStore.bills.set(userId, [
    { id: crypto.randomUUID(), user_id: userId, billing_period: 'July 2026', consumption: 265, bill_amount: 2279, status: 'Paid' },
    { id: crypto.randomUUID(), user_id: userId, billing_period: 'June 2026', consumption: 290, bill_amount: 2494, status: 'Paid' }
  ]);

  memStore.appliances.set(userId, [
    { id: crypto.randomUUID(), user_id: userId, name: 'Air Conditioner (1.5 Ton)', category: 'Cooling', power_rating: 1500, usage_hours: 6.5, daily_consumption: 9.75, monthly_consumption: 292.5, status: 'Active' },
    { id: crypto.randomUUID(), user_id: userId, name: 'Refrigerator (350L)', category: 'Kitchen', power_rating: 200, usage_hours: 24.0, daily_consumption: 2.4, monthly_consumption: 72.0, status: 'Active' }
  ]);

  memStore.alerts.set(userId, [
    { id: crypto.randomUUID(), user_id: userId, alert_type: 'usage_status', severity: 'warning', title: 'Real-Time Load Deviation Evaluated', message: 'Current household load monitored against rolling baseline.', read_status: 0 }
  ]);

  memStore.recommendations.set(userId, [
    { id: crypto.randomUUID(), user_id: userId, title: 'Optimized Cooling Schedule', message: 'Raise AC temperature setting to 24°C to reduce monthly compressor consumption by 15%.', priority: 'high', estimated_saving_kwh: 43.8, estimated_saving_cost: 376.6 }
  ]);

  return newUser;
}

// User Settings
export async function getUserSettings(userId: string): Promise<any> {
  try {
    const doc = await firestore.collection('user_settings').doc(userId).get();
    if (doc.exists) return doc.data();
  } catch (_e) {}

  if (memStore.user_settings.has(userId)) {
    return memStore.user_settings.get(userId);
  }

  const defaultSettings = {
    id: userId,
    user_id: userId,
    monthly_budget: 3000.0,
    currency: 'INR',
    notification_preferences: JSON.stringify({ emailAlerts: true, pushNotifications: true, budgetWarnings: true }),
    tariff_configuration: JSON.stringify({ baseRate: 8.6, slabEnabled: true }),
    updated_at: new Date().toISOString()
  };

  memStore.user_settings.set(userId, defaultSettings);
  return defaultSettings;
}

export async function updateUserSettings(userId: string, data: { monthly_budget?: number; currency?: string; notification_preferences?: string; tariff_configuration?: string; name?: string; email?: string }) {
  if (data.name || data.email) {
    const userUpdates: any = { updated_at: new Date().toISOString() };
    if (data.name) userUpdates.name = data.name;
    if (data.email) userUpdates.email = data.email.toLowerCase();

    try {
      await firestore.collection('users').doc(userId).update({ ...userUpdates, updated_at: Timestamp.now() });
    } catch (_e) {}

    const existingUser = memStore.users.get(userId);
    if (existingUser) {
      memStore.users.set(userId, { ...existingUser, ...userUpdates });
    }
  }

  const current = await getUserSettings(userId);
  const updatedSettings = {
    ...current,
    monthly_budget: data.monthly_budget !== undefined ? data.monthly_budget : current.monthly_budget,
    currency: data.currency || current.currency,
    notification_preferences: data.notification_preferences || current.notification_preferences,
    tariff_configuration: data.tariff_configuration || current.tariff_configuration,
    updated_at: new Date().toISOString()
  };

  try {
    await firestore.collection('user_settings').doc(userId).set({ ...updatedSettings, updated_at: Timestamp.now() }, { merge: true });
  } catch (_e) {}

  memStore.user_settings.set(userId, updatedSettings);
  return updatedSettings;
}

// User Bills
export async function getUserBills(userId: string): Promise<any[]> {
  try {
    const snapshot = await firestore.collection('bills').where('user_id', '==', userId).get();
    if (!snapshot.empty) {
      return snapshot.docs.map(doc => doc.data());
    }
  } catch (_e) {}

  return memStore.bills.get(userId) || memStore.bills.get('default_user') || [];
}

export async function addUserBill(userId: string, bill: { billing_period: string; consumption: number; bill_amount: number; status?: string }) {
  const id = crypto.randomUUID();
  const newBill = {
    id,
    user_id: userId,
    billing_period: bill.billing_period,
    consumption: bill.consumption,
    bill_amount: bill.bill_amount,
    status: bill.status || 'Paid',
    created_at: new Date().toISOString()
  };

  try {
    await firestore.collection('bills').doc(id).set({ ...newBill, created_at: Timestamp.now() });
  } catch (_e) {}

  const list = memStore.bills.get(userId) || [];
  list.push(newBill);
  memStore.bills.set(userId, list);

  return newBill;
}

// User Appliances
export async function getUserAppliances(userId: string): Promise<any[]> {
  try {
    const snapshot = await firestore.collection('appliances').where('user_id', '==', userId).get();
    if (!snapshot.empty) {
      return snapshot.docs.map(doc => doc.data());
    }
  } catch (_e) {}

  return memStore.appliances.get(userId) || memStore.appliances.get('default_user') || [];
}

export async function addUserAppliance(userId: string, app: any) {
  const id = crypto.randomUUID();
  const newApp = {
    id,
    user_id: userId,
    name: app.name,
    category: app.category || 'General',
    power_rating: app.power_rating || 100,
    usage_hours: app.usage_hours || 1,
    daily_consumption: app.daily_consumption || 1,
    monthly_consumption: app.monthly_consumption || 30,
    status: app.status || 'Active',
    created_at: new Date().toISOString()
  };

  try {
    await firestore.collection('appliances').doc(id).set({ ...newApp, created_at: Timestamp.now() });
  } catch (_e) {}

  const list = memStore.appliances.get(userId) || [];
  list.push(newApp);
  memStore.appliances.set(userId, list);

  return newApp;
}

// User Alerts
export async function getUserAlerts(userId: string): Promise<any[]> {
  try {
    const snapshot = await firestore.collection('alerts').where('user_id', '==', userId).get();
    if (!snapshot.empty) {
      return snapshot.docs.map(doc => doc.data());
    }
  } catch (_e) {}

  return memStore.alerts.get(userId) || memStore.alerts.get('default_user') || [];
}

export async function addUserAlert(userId: string, alert: any) {
  const id = crypto.randomUUID();
  const newAlert = {
    id,
    user_id: userId,
    alert_type: alert.alert_type || 'info',
    severity: alert.severity || 'info',
    title: alert.title,
    message: alert.message,
    read_status: alert.read_status ? 1 : 0,
    created_at: new Date().toISOString()
  };

  try {
    await firestore.collection('alerts').doc(id).set({ ...newAlert, created_at: Timestamp.now() });
  } catch (_e) {}

  const list = memStore.alerts.get(userId) || [];
  list.push(newAlert);
  memStore.alerts.set(userId, list);

  return newAlert;
}

// User Recommendations
export async function getUserRecommendations(userId: string): Promise<any[]> {
  try {
    const snapshot = await firestore.collection('recommendations').where('user_id', '==', userId).get();
    if (!snapshot.empty) {
      return snapshot.docs.map(doc => doc.data());
    }
  } catch (_e) {}

  return memStore.recommendations.get(userId) || memStore.recommendations.get('default_user') || [];
}

export async function addUserRecommendation(userId: string, rec: any) {
  const id = crypto.randomUUID();
  const newRec = {
    id,
    user_id: userId,
    title: rec.title,
    message: rec.message,
    priority: rec.priority || 'medium',
    estimated_saving_kwh: rec.estimated_saving_kwh || 0,
    estimated_saving_cost: rec.estimated_saving_cost || 0,
    created_at: new Date().toISOString()
  };

  try {
    await firestore.collection('recommendations').doc(id).set({ ...newRec, created_at: Timestamp.now() });
  } catch (_e) {}

  const list = memStore.recommendations.get(userId) || [];
  list.push(newRec);
  memStore.recommendations.set(userId, list);

  return newRec;
}
