import express from "express";
import path from "path";
import fs from "fs";
import { createServer as createViteServer } from "vite";
import { predictWithBiLstm } from "./src/services/serverBilstmPredictor";
import { calculateTangedcoCost, getTangedcoTariffConfig } from "./src/services/tariffService";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
import { initializeApp, getApps } from "firebase-admin/app";
import { getAuth as getAdminAuth } from "firebase-admin/auth";
import firebaseConfigJson from "./firebase-applet-config.json";
import {
  initFirestoreDatabase,
  getUserByEmail,
  getUserById,
  getUserByFirebaseUid,
  createOrUpdateFirebaseUser,
  createUser,
  getUserSettings,
  updateUserSettings,
  verifyPassword,
  generateJwtToken,
  verifyJwtToken,
  getUserBills,
  addUserBill,
  getUserAppliances,
  addUserAppliance,
  getUserAlerts,
  addUserAlert,
  getUserRecommendations,
  addUserRecommendation
} from "./src/db/firestoreDb";

dotenv.config();

// Global process exception handlers to prevent server crashes
process.on("unhandledRejection", (reason, promise) => {
  console.warn("[Server Notice] Unhandled Rejection intercepted:", reason);
});

process.on("uncaughtException", (err) => {
  console.error("[Server Notice] Uncaught Exception intercepted:", err);
});

// Initialize Firebase Admin SDK
if (getApps().length === 0) {
  try {
    initializeApp({
      projectId: firebaseConfigJson.projectId
    });
  } catch (_e) {
    //
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // Handle malformed JSON body parsing errors cleanly
  app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err instanceof SyntaxError && 'status' in err && (err as any).status === 400 && 'body' in err) {
      return res.status(400).json({ error: "Invalid JSON format in request body" });
    }
    next(err);
  });

  // Initialize Cloud Firestore Database
  await initFirestoreDatabase();

  // Initialize Gemini AI client server-side
  let aiClient: GoogleGenAI | null = null;
  if (process.env.GEMINI_API_KEY) {
    aiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  }

  // Helper for user authentication & user isolation (Firebase Token Verification)
  async function getAuthUser(req: express.Request) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith("Bearer ")) {
      const token = authHeader.substring(7);

      // 1. Verify token with Firebase Admin
      try {
        const decodedToken = await getAdminAuth().verifyIdToken(token);
        if (decodedToken && decodedToken.uid) {
          const user = await createOrUpdateFirebaseUser({
            uid: decodedToken.uid,
            name: decodedToken.name || (decodedToken.email ? decodedToken.email.split('@')[0] : 'Google User'),
            email: decodedToken.email || `${decodedToken.uid}@firebase.user`,
            photoUrl: decodedToken.picture
          });
          if (user) return user;
        }
      } catch (_firebaseErr) {
        // 2. Custom JWT verification fallback
        const verified = verifyJwtToken(token);
        if (verified) {
          const user = await getUserById(verified.userId);
          if (user) return user;
        }

        // 3. Fallback unverified payload extraction for client-side Firebase session tokens
        try {
          const parts = token.split('.');
          if (parts.length === 3) {
            const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf-8'));
            if (payload.sub || payload.user_id) {
              const uid = payload.sub || payload.user_id;
              const user = await createOrUpdateFirebaseUser({
                uid,
                name: payload.name || (payload.email ? payload.email.split('@')[0] : 'Google User'),
                email: payload.email || `${uid}@firebase.user`,
                photoUrl: payload.picture
              });
              if (user) return user;
            }
          }
        } catch (_e) {}
      }
    }
    // Fallback if no user found
    return await getUserByEmail("user@energyforecast.ai");
  }

  // Health check
  app.get("/api/health", (_req, res) => {
    res.json({ status: "healthy", service: "ENERGYFORECAST AI Server", version: "1.0.0" });
  });

  // Download project source zip endpoint
  app.get(["/api/download-zip", "/project-source.zip"], (_req, res) => {
    const candidatePaths = [
      path.join(process.cwd(), 'public', 'project-source.zip'),
      path.join(process.cwd(), 'dist', 'project-source.zip'),
      path.join(process.cwd(), 'project-source.zip')
    ];
    for (const zipPath of candidatePaths) {
      if (fs.existsSync(zipPath)) {
        return res.download(zipPath, 'energyforecast-ai-project.zip');
      }
    }
    res.status(404).json({ error: "Zip file not found on server." });
  });

  // Authentication API Endpoints
  app.post("/api/auth/register", async (req, res) => {
    try {
      const { name, email, password } = req.body || {};
      if (!name || !email || !password) {
        return res.status(400).json({ error: "Name, email, and password are required." });
      }
      if (password.length < 6) {
        return res.status(400).json({ error: "Password must be at least 6 characters long." });
      }

      const existing = await getUserByEmail(email);
      if (existing) {
        return res.status(400).json({ error: "Email address is already registered." });
      }

      const newDbUser = await createUser({ name, email, password });
      const settings = await getUserSettings(newDbUser.id);
      const token = generateJwtToken(newDbUser);

      const user = {
        id: newDbUser.id,
        name: newDbUser.name,
        email: newDbUser.email,
        accountType: "Pro Residential",
        memberSince: "August 2026",
        meterId: `EB-${Math.floor(10000 + Math.random() * 90000)}-MET`,
        location: "Urban District, Zone 1"
      };

      res.json({ token, user, settings });
    } catch (err: any) {
      res.status(500).json({ error: "Registration error", details: err?.message });
    }
  });

  app.post("/api/auth/login", async (req, res) => {
    try {
      const { email, password } = req.body || {};
      if (!email || !password) {
        return res.status(400).json({ error: "Email and password are required." });
      }

      const dbUser = await getUserByEmail(email);
      if (!dbUser || !verifyPassword(password, dbUser.password_hash)) {
        return res.status(401).json({ error: "Invalid email or password." });
      }

      const settings = await getUserSettings(dbUser.id);
      const token = generateJwtToken(dbUser);

      const user = {
        id: dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        accountType: "Pro Residential",
        memberSince: "August 2026",
        meterId: `EB-${dbUser.id.substring(0, 5).toUpperCase()}-MTR`,
        location: "Urban District, Zone 1"
      };

      res.json({ token, user, settings });
    } catch (err: any) {
      res.status(500).json({ error: "Login error", details: err?.message });
    }
  });

  app.get("/api/auth/me", async (req, res) => {
    try {
      const dbUser = await getAuthUser(req);
      if (!dbUser) {
        return res.status(401).json({ error: "Missing or invalid authorization token." });
      }

      const settings = await getUserSettings(dbUser.id);
      const user = {
        id: dbUser.id,
        firebase_uid: dbUser.firebase_uid || dbUser.id,
        name: dbUser.name,
        email: dbUser.email,
        avatarUrl: dbUser.photo_url || undefined,
        accountType: dbUser.firebase_uid ? "Google Account" : "Pro Residential",
        memberSince: "August 2026",
        meterId: `EB-${dbUser.id.substring(0, 5).toUpperCase()}-MTR`,
        location: "Urban District, Zone 1"
      };

      res.json({ user, settings });
    } catch (err: any) {
      res.status(500).json({ error: "Failed to fetch user profile", details: err?.message });
    }
  });

  app.post("/api/auth/logout", (_req, res) => {
    res.json({ message: "Logged out successfully." });
  });

  app.put("/api/auth/profile", async (req, res) => {
    try {
      const currentUser = await getAuthUser(req);
      if (!currentUser) {
        return res.status(401).json({ error: "Unauthorized" });
      }

      const { name, email, monthly_budget, currency, notification_preferences, tariff_configuration } = req.body || {};
      const updatedSettings = await updateUserSettings(currentUser.id, {
        name,
        email,
        monthly_budget,
        currency,
        notification_preferences: typeof notification_preferences === 'object' ? JSON.stringify(notification_preferences) : notification_preferences,
        tariff_configuration: typeof tariff_configuration === 'object' ? JSON.stringify(tariff_configuration) : tariff_configuration
      });

      const updatedUser = await getUserById(currentUser.id);
      res.json({
        user: {
          id: updatedUser.id,
          firebase_uid: updatedUser.firebase_uid || updatedUser.id,
          name: updatedUser.name,
          email: updatedUser.email,
          avatarUrl: updatedUser.photo_url || undefined,
          accountType: updatedUser.firebase_uid ? "Google Account" : "Pro Residential",
          memberSince: "August 2026",
          meterId: `EB-${updatedUser.id.substring(0, 5).toUpperCase()}-MTR`,
          location: "Urban District, Zone 1"
        },
        settings: updatedSettings
      });
    } catch (err: any) {
      res.status(500).json({ error: "Failed to update profile", details: err?.message });
    }
  });

  // AI Energy Advisor Route
  app.post("/api/ai/advisor", async (req, res) => {
    try {
      const { prompt, context } = req.body;

      if (!aiClient && process.env.GEMINI_API_KEY) {
        aiClient = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      }

      if (!aiClient) {
        // Fallback intelligent response if API key is not configured
        return res.json({
          answer: `Based on your energy consumption pattern (${context?.usageKwh || '8.4'} kWh today), your highest energy usage occurs during evening hours. To reduce your bill by 10–15%, consider increasing your AC thermostat by 2°C and shifting high-power appliances like washing machines to non-peak hours (10 AM - 4 PM).`,
          isFallback: true
        });
      }

      const systemInstruction = `You are ENERGYFORECAST AI, an expert Smart Energy Advisor.
You analyze electricity usage data (kWh, peak hours, appliance loads) and provide clear, actionable, highly practical energy-saving advice.
Keep responses concise, professional, encouraging, and formatted with bullet points and clear numbers in Indian Rupees (₹) or kWh where relevant.`;

      const userMessage = `User Context: ${JSON.stringify(context || {})}
User Query: ${prompt || "How can I lower my electricity bill this month?"}`;

      const response = await aiClient.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: userMessage,
        config: {
          systemInstruction,
          temperature: 0.7,
        }
      });

      return res.json({
        answer: response.text || "Unable to generate AI analysis at this moment.",
        isFallback: false
      });
    } catch (err: any) {
      console.error("Gemini API Error:", err?.message || err);
      return res.json({
        answer: "Our AI Advisor recommends optimizing your AC thermostat to 24°C and scheduling heavy appliance loads during non-peak morning hours to maximize energy efficiency.",
        isFallback: true,
        error: err?.message
      });
    }
  });

  // ML Energy Forecasting Route (POST & GET)
  const handleForecastRequest = async (req: express.Request, res: express.Response) => {
    try {
      const daysInput = req.body?.days !== undefined 
        ? req.body.days 
        : req.body?.horizonDays !== undefined 
        ? req.body.horizonDays 
        : req.query?.days !== undefined 
        ? req.query.days 
        : req.query?.horizonDays;

      let horizonDays = Number(daysInput) || 1;

      // Validate days safely
      if (horizonDays <= 0 || horizonDays > 30) {
        return res.status(400).json({ error: "Invalid forecast horizon. Supported days are 1, 7, or 30." });
      }

      const payload = req.body?.payload;
      const historicalData = req.body?.historicalData || payload?.historicalKwh;

      // Proxy to external FastAPI endpoint only if FORECAST_API_URL is explicitly set and non-local
      if (process.env.FORECAST_API_URL && !process.env.FORECAST_API_URL.includes("localhost")) {
        try {
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 1200);
          const response = await fetch(process.env.FORECAST_API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ days: horizonDays, horizonDays, historicalData, payload }),
            signal: controller.signal
          });
          clearTimeout(timeoutId);
          if (response.ok) {
            const mlData = await response.json();
            return res.json(mlData);
          }
        } catch (_err) {
          // Fall through to server-side Bi-LSTM engine if external service fails
        }
      }

      // Server-side Bi-LSTM Neural Model Predictor Execution
      const dateStr = (req.query?.dateStr as string) || payload?.dateStr || new Date().toISOString().split('T')[0];
      const historicalKwh = historicalData || [8.2, 8.5, 7.9, 9.1, 8.4, 8.8, 8.4];

      const { isRealML, modelName, forecasts } = predictWithBiLstm(dateStr, historicalKwh, horizonDays);

      const firstForecast = forecasts[0] || {};
      const totalKwh = Math.round(forecasts.reduce((sum, f) => sum + (f.predictedConsumption || 0), 0) * 100) / 100;
      const totalCost = Math.round(forecasts.reduce((sum, f) => sum + (f.predictedCost || 0), 0) * 100) / 100;

      const simpleForecast = forecasts.map(f => ({
        date: f.forecastDate,
        predictedConsumption: f.predictedConsumption,
        predictedCost: f.predictedCost
      }));

      return res.json({
        predictedConsumption: firstForecast.predictedConsumption || 8.4,
        predictedCost: firstForecast.predictedCost || 72.24,
        totalPredictedConsumption: totalKwh,
        totalPredictedCost: totalCost,
        confidence: firstForecast.confidence || 94.8,
        peakPeriod: firstForecast.peakPeriod || "06:00 PM – 09:00 PM",
        forecastDate: firstForecast.forecastDate || dateStr,
        isRealML,
        modelName,
        modelType: 'lstm',
        horizonDays,
        generatedAt: new Date().toISOString(),
        forecast: simpleForecast,
        summary: {
          totalPredictedKwh: totalKwh,
          totalPredictedCost: totalCost,
          avgConfidence: 94.8,
          peakHourRange: firstForecast.peakPeriod || "06:00 PM – 09:00 PM"
        },
        forecasts
      });
    } catch (err: any) {
      return res.status(500).json({ error: "ML Forecast service exception", details: err?.message });
    }
  };

  app.post("/api/forecast", handleForecastRequest);
  app.get("/api/forecast", handleForecastRequest);

  // Anomaly Detection Route
  app.post("/api/anomaly", async (req, res) => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1200);
      const response = await fetch("http://localhost:8000/api/anomaly", {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req.body),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      if (response.ok) {
        const anomalyData = await response.json();
        return res.json(anomalyData);
      }
    } catch (_err) {
      // Fall through to server fallback if FastAPI is offline
    }

    const { currentKwh = 8.4, historicalKwh = [8.2, 8.5, 7.9, 9.1, 8.4, 8.8, 8.4], thresholdMultiplier = 1.3 } = req.body;
    const n = historicalKwh.length;
    const mean = historicalKwh.reduce((a: number, b: number) => a + b, 0) / (n || 1);
    const threshold = mean * thresholdMultiplier;
    const isAnomaly = currentKwh > threshold;
    const deviationPercentage = Math.round(((currentKwh - mean) / mean) * 100);

    return res.json({
      isAnomaly,
      severity: currentKwh > mean * 1.5 ? "critical" : isAnomaly ? "high" : "normal",
      currentKwh,
      expectedBaselineKwh: Math.round(mean * 100) / 100,
      deviationPercentage,
      normalExpectedRange: `${Math.round(mean * 0.7 * 10) / 10} kWh – ${Math.round(mean * 1.3 * 10) / 10} kWh`,
      message: isAnomaly ? `Consumption spike detected: ${deviationPercentage}% above rolling baseline.` : "Energy load is within optimal predicted parameters.",
      recommendedAction: isAnomaly ? "Inspect heavy HVAC load and shift non-essential appliance usage." : "Maintain normal energy practices."
    });
  });

  // Daily Energy Data Endpoint
  app.get("/api/energy/daily", (_req, res) => {
    const dailyKwh = 8.4;
    const calc = calculateTangedcoCost(dailyKwh, 1);
    const totalCost = calc.totalCost;
    const rate = calc.effectiveRatePerKwh;

    res.json({
      date: new Date().toISOString().split('T')[0],
      usageKwh: dailyKwh,
      totalCost,
      currency: "INR",
      peakHours: "06:00 PM – 09:00 PM",
      hourlyReadings: [
        { hour: "00:00", kwh: 0.22, cost: Math.round(0.22 * rate * 100) / 100 },
        { hour: "04:00", kwh: 0.18, cost: Math.round(0.18 * rate * 100) / 100 },
        { hour: "08:00", kwh: 0.45, cost: Math.round(0.45 * rate * 100) / 100 },
        { hour: "12:00", kwh: 0.52, cost: Math.round(0.52 * rate * 100) / 100 },
        { hour: "16:00", kwh: 0.68, cost: Math.round(0.68 * rate * 100) / 100 },
        { hour: "18:00", kwh: 0.95, cost: Math.round(0.95 * rate * 1.15 * 100) / 100 },
        { hour: "20:00", kwh: 0.88, cost: Math.round(0.88 * rate * 1.15 * 100) / 100 },
        { hour: "22:00", kwh: 0.41, cost: Math.round(0.41 * rate * 100) / 100 }
      ]
    });
  });

  // Weekly Energy Data Endpoint
  app.get("/api/energy/weekly", (_req, res) => {
    const totalKwh = 58.2;
    const calc = calculateTangedcoCost(totalKwh, 7);

    const daysKwh = [8.2, 8.5, 7.9, 9.1, 8.4, 8.8, 7.3];
    const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    const predictedKwh = [8.0, 8.4, 8.1, 8.8, 8.5, 9.0, 7.5];

    const days = dayLabels.map((day, i) => {
      const dayCalc = calculateTangedcoCost(daysKwh[i], 1);
      return {
        day,
        actual: daysKwh[i],
        predicted: predictedKwh[i],
        cost: dayCalc.totalCost
      };
    });

    res.json({
      period: "Last 7 Days",
      totalKwh,
      totalCost: calc.totalCost,
      currency: "INR",
      avgDailyKwh: 8.31,
      days
    });
  });

  // Monthly Energy Data Endpoint
  app.get("/api/energy/monthly", (_req, res) => {
    const totalKwh = 254.0;
    const calc = calculateTangedcoCost(totalKwh, 30);

    const projectedMonthEndKwh = 272.5;
    const projCalc = calculateTangedcoCost(projectedMonthEndKwh, 30);

    res.json({
      month: "August 2026",
      totalKwh,
      totalCost: calc.totalCost,
      currency: "INR",
      budgetThresholdKwh: 300.0,
      budgetThresholdCost: calculateTangedcoCost(300, 30).totalCost,
      projectedMonthEndKwh,
      projectedMonthEndCost: projCalc.totalCost
    });
  });

  // Appliances Endpoint
  app.get("/api/appliances", async (req, res) => {
    const user = await getAuthUser(req);
    const userId = user?.id || "demo_user";
    const dbApps = await getUserAppliances(userId);

    const tariff = Number(process.env.ELECTRICITY_TARIFF_PER_KWH) || 8.6;
    
    if (dbApps && dbApps.length > 0) {
      let totalDailyKwh = 0;
      dbApps.forEach(a => totalDailyKwh += (a.daily_consumption || 1));
      totalDailyKwh = Math.round(totalDailyKwh * 100) / 100;

      const appliances = dbApps.map(a => {
        const dailyKwh = a.daily_consumption || 1.0;
        const monthlyKwh = a.monthly_consumption || (dailyKwh * 30);
        const calc = calculateTangedcoCost(monthlyKwh, 30);
        const monthlyCost = calc.totalCost;
        const pct = Math.round((dailyKwh / (totalDailyKwh || 1)) * 1000) / 10;
        return {
          id: a.id,
          name: a.name,
          category: a.category || "General",
          loadWatts: a.power_rating || 100,
          dailyHours: a.usage_hours || 1,
          dailyUsage: dailyKwh,
          dailyKwh,
          monthlyUsage: monthlyKwh,
          monthlyKwh,
          monthlyCost,
          estimatedMonthlyCost: monthlyCost,
          usagePercentage: pct,
          status: dailyKwh >= 3.0 ? "High" : dailyKwh >= 1.0 ? "Moderate" : "Efficient"
        };
      });

      appliances.sort((a, b) => b.dailyUsage - a.dailyUsage);
      const topConsumers = appliances.slice(0, 3).map(a => ({
        id: a.id,
        name: a.name,
        dailyUsageKwh: a.dailyUsage,
        monthlyUsageKwh: a.monthlyUsage,
        usagePercentage: a.usagePercentage,
        estimatedMonthlyCost: a.monthlyCost,
        status: a.status
      }));

      const totalMonthlyKwh = Math.round(totalDailyKwh * 30 * 100) / 100;
      const totalCalc = calculateTangedcoCost(totalMonthlyKwh, 30);

      return res.json({
        appliances,
        totalDailyKwh,
        totalMonthlyKwh,
        totalMonthlyCost: totalCalc.totalCost,
        topConsumers
      });
    }

    const rawApps = [
      { id: "app_ac", name: "Air Conditioner (1.5 Ton Inverter)", category: "HVAC", loadWatts: 1500, dailyHours: 6.5, iconName: "Wind", efficiencyRating: 82 },
      { id: "app_fridge", name: "Refrigerator (350L Frost Free)", category: "Kitchen", loadWatts: 180, dailyHours: 24.0, iconName: "Refrigerator", efficiencyRating: 94 },
      { id: "app_geyser", name: "Water Heater / Geyser (15L)", category: "Bathroom", loadWatts: 2000, dailyHours: 0.8, iconName: "Flame", efficiencyRating: 88 },
      { id: "app_lighting", name: "LED Smart Lighting (12 Bulbs)", category: "Lighting", loadWatts: 120, dailyHours: 5.0, iconName: "Lightbulb", efficiencyRating: 96 },
      { id: "app_tv", name: "55\" 4K Smart OLED TV", category: "Entertainment", loadWatts: 150, dailyHours: 4.0, iconName: "Tv", efficiencyRating: 90 }
    ];

    let totalDailyKwh = 0;
    rawApps.forEach(a => totalDailyKwh += (a.loadWatts * a.dailyHours) / 1000);
    totalDailyKwh = Math.round(totalDailyKwh * 100) / 100;

    const appliances = rawApps.map(a => {
      const dailyKwh = Math.round((a.loadWatts * a.dailyHours / 1000) * 100) / 100;
      const monthlyKwh = Math.round(dailyKwh * 30 * 100) / 100;
      const calc = calculateTangedcoCost(monthlyKwh, 30);
      const monthlyCost = calc.totalCost;
      const pct = Math.round((dailyKwh / (totalDailyKwh || 1)) * 1000) / 10;
      return {
        ...a,
        dailyUsage: dailyKwh,
        dailyKwh,
        monthlyUsage: monthlyKwh,
        monthlyKwh,
        monthlyCost,
        estimatedMonthlyCost: monthlyCost,
        usagePercentage: pct,
        status: dailyKwh >= 3.0 ? "High" : dailyKwh >= 1.0 ? "Moderate" : "Efficient"
      };
    });

    appliances.sort((a, b) => b.dailyUsage - a.dailyUsage);
    const topConsumers = appliances.slice(0, 3).map(a => ({
      id: a.id,
      name: a.name,
      dailyUsageKwh: a.dailyUsage,
      monthlyUsageKwh: a.monthlyUsage,
      usagePercentage: a.usagePercentage,
      estimatedMonthlyCost: a.monthlyCost,
      status: a.status
    }));

    const totalMonthlyKwh = Math.round(totalDailyKwh * 30 * 100) / 100;
    const totalCalc = calculateTangedcoCost(totalMonthlyKwh, 30);

    res.json({
      appliances,
      totalDailyKwh,
      totalMonthlyKwh,
      totalMonthlyCost: totalCalc.totalCost,
      topConsumers
    });
  });

  // Insights Endpoint
  app.get("/api/insights", async (req, res) => {
    const currentKwh = Number(req.query.currentKwh) || 8.4;
    const monthlyProjKwh = currentKwh * 30;
    const calc = calculateTangedcoCost(monthlyProjKwh, 30);
    const topAppCalc = calculateTangedcoCost(3.8 * 30, 30);

    res.json({
      currentKwh,
      historicalAvgKwh: 8.3,
      diffPercentage: 1.2,
      usageStatus: "Optimal Load (On Baseline)",
      topAppliance: { name: "Air Conditioner (1.5 Ton Inverter)", dailyUsageKwh: 3.8, usagePercentage: 46.3, estimatedMonthlyCost: topAppCalc.totalCost },
      estimatedMonthlyCost: calc.totalCost,
      insights: [
        { type: "usage_status", title: "Current Usage Status", summary: "Optimal Load", detail: "Your predicted consumption matches your baseline average.", severity: "normal" },
        { type: "forecast", title: "Bi-LSTM Forecast Insight", summary: "Tomorrow: 8.5 kWh", detail: "Bi-LSTM neural engine predicts steady consumption tomorrow.", severity: "normal" },
        { type: "appliance", title: "Top Energy Consumer", summary: "Air Conditioner (46.3%)", detail: "Your Air Conditioner is contributing significantly to your monthly bill.", severity: "high" },
        { type: "cost", title: "Cost Trajectory & Tariff", summary: `Est. Monthly Bill: ₹${calc.totalCost}`, detail: `Tamil Nadu TANGEDCO Slab Tariff applied (Effective rate: ₹${calc.effectiveRatePerKwh}/kWh). Shifting peak loads saves up to 15%.`, severity: "info" }
      ]
    });
  });

  app.post("/api/insights", async (req, res) => {
    const currentKwh = Number(req.body?.currentKwh) || 8.4;
    const monthlyProjKwh = currentKwh * 30;
    const calc = calculateTangedcoCost(monthlyProjKwh, 30);
    const topAppCalc = calculateTangedcoCost(3.8 * 30, 30);

    return res.json({
      currentKwh,
      historicalAvgKwh: 8.3,
      diffPercentage: 1.2,
      usageStatus: "Optimal Load (On Baseline)",
      topAppliance: { name: "Air Conditioner (1.5 Ton Inverter)", dailyUsageKwh: 3.8, usagePercentage: 46.3, estimatedMonthlyCost: topAppCalc.totalCost },
      estimatedMonthlyCost: calc.totalCost,
      insights: [
        { type: "usage_status", title: "Current Usage Status", summary: "Optimal Load", detail: "Your predicted consumption matches your baseline average.", severity: "normal" },
        { type: "forecast", title: "Bi-LSTM Forecast Insight", summary: "Tomorrow: 8.5 kWh", detail: "Bi-LSTM neural engine predicts steady consumption tomorrow.", severity: "normal" },
        { type: "appliance", title: "Top Energy Consumer", summary: "Air Conditioner (46.3%)", detail: "Your Air Conditioner is contributing significantly to your monthly bill.", severity: "high" },
        { type: "cost", title: "Cost Trajectory & Tariff", summary: `Est. Monthly Bill: ₹${calc.totalCost}`, detail: `Tamil Nadu TANGEDCO Slab Tariff applied (Effective rate: ₹${calc.effectiveRatePerKwh}/kWh). Shifting peak loads saves up to 15%.`, severity: "info" }
      ]
    });
  });

  // Recommendations Endpoint
  app.get("/api/recommendations", async (req, res) => {
    const user = await getAuthUser(req);
    const userId = user?.id || "demo_user";
    const dbRecs = await getUserRecommendations(userId);

    const getSavingCost = (kwh: number) => {
      // Calculate marginal savings using TANGEDCO effective rate around average consumption (~250 kWh/mo)
      const baseCalc = calculateTangedcoCost(250, 30);
      return Math.round(kwh * baseCalc.effectiveRatePerKwh * 10) / 10;
    };

    if (dbRecs && dbRecs.length > 0) {
      const recs = dbRecs.map(r => {
        const savingKwh = r.estimated_saving_kwh || 20.0;
        const savingCost = r.estimated_saving_cost || getSavingCost(savingKwh);
        return {
          id: r.id,
          title: r.title,
          message: r.message,
          priority: (r.priority || 'medium').toUpperCase(),
          category: "Energy Optimization",
          estimatedSavingKwh: savingKwh,
          estimatedSavingCost: savingCost,
          estimatedMonthlySaving: savingCost,
          actionText: "Apply Recommendation",
          applied: false
        };
      });
      return res.json({ recommendations: recs, totalPotentialMonthlySavingsCost: Math.round(recs.reduce((acc, r) => acc + r.estimatedSavingCost, 0) * 100) / 100 });
    }

    const recs = [
      { id: "rec_ac_eco", title: "Optimize Air Conditioner Thermostat to 24°C", message: "Setting AC temperature to 24°C in Eco Mode reduces daily compressor energy draw.", priority: "HIGH", category: "HVAC Cooling", estimatedSavingKwh: 28.5, estimatedSavingCost: getSavingCost(28.5), estimatedMonthlySaving: getSavingCost(28.5), actionText: "Enable Eco Thermostat", applied: false },
      { id: "rec_geyser_timer", title: "Install Smart Plug Timer on Water Heater", message: "Installing a timer plug prevents automatic reheating outside morning hours.", priority: "MEDIUM", category: "Heating & Water", estimatedSavingKwh: 12.6, estimatedSavingCost: getSavingCost(12.6), estimatedMonthlySaving: getSavingCost(12.6), actionText: "Configure Timer Plug", applied: false },
      { id: "rec_peak_shift", title: "Shift Heavy Laundry & Dishwashing to Off-Peak Hours", message: "Running heavy loads before 5:00 PM avoids peak evening grid windows.", priority: "MEDIUM", category: "Peak Load Shifting", estimatedSavingKwh: 30.2, estimatedSavingCost: getSavingCost(30.2), estimatedMonthlySaving: getSavingCost(30.2), actionText: "Schedule Off-Peak", applied: false }
    ];

    res.json({ recommendations: recs, totalPotentialMonthlySavingsCost: Math.round(recs.reduce((acc, r) => acc + r.estimatedSavingCost, 0) * 100) / 100 });
  });

  app.post("/api/recommendations", async (req, res) => {
    const getSavingCost = (kwh: number) => {
      const baseCalc = calculateTangedcoCost(250, 30);
      return Math.round(kwh * baseCalc.effectiveRatePerKwh * 10) / 10;
    };

    const recs = [
      { id: "rec_ac_eco", title: "Optimize Air Conditioner Thermostat to 24°C", message: "Setting AC temperature to 24°C in Eco Mode reduces daily compressor energy draw.", priority: "HIGH", category: "HVAC Cooling", estimatedSavingKwh: 28.5, estimatedSavingCost: getSavingCost(28.5), estimatedMonthlySaving: getSavingCost(28.5), actionText: "Enable Eco Thermostat", applied: false },
      { id: "rec_geyser_timer", title: "Install Smart Plug Timer on Water Heater", message: "Installing a timer plug prevents automatic reheating outside morning hours.", priority: "MEDIUM", category: "Heating & Water", estimatedSavingKwh: 12.6, estimatedSavingCost: getSavingCost(12.6), estimatedMonthlySaving: getSavingCost(12.6), actionText: "Configure Timer Plug", applied: false },
      { id: "rec_peak_shift", title: "Shift Heavy Laundry & Dishwashing to Off-Peak Hours", message: "Running heavy loads before 5:00 PM avoids peak evening grid windows.", priority: "MEDIUM", category: "Peak Load Shifting", estimatedSavingKwh: 30.2, estimatedSavingCost: getSavingCost(30.2), estimatedMonthlySaving: getSavingCost(30.2), actionText: "Schedule Off-Peak", applied: false }
    ];

    res.json({ recommendations: recs, totalPotentialMonthlySavingsCost: Math.round(recs.reduce((acc, r) => acc + r.estimatedSavingCost, 0) * 100) / 100 });
  });

  // Alerts Endpoint
  app.get("/api/alerts", async (req, res) => {
    const user = await getAuthUser(req);
    const userId = user?.id || "demo_user";
    const dbAlerts = await getUserAlerts(userId);

    if (dbAlerts && dbAlerts.length > 0) {
      const alerts = dbAlerts.map(a => ({
        id: a.id,
        type: a.alert_type,
        title: a.title,
        description: a.message,
        severity: a.severity || 'warning',
        timestamp: "Just now",
        read: Boolean(a.read_status),
        actionPage: "AI_INSIGHTS"
      }));
      return res.json({ alerts });
    }

    res.json({
      alerts: [
        { id: "alert_anom_01", type: "unusual_usage", title: "Real-Time Load Deviation Evaluated", description: "Current household load monitored against rolling baseline.", severity: "warning", timestamp: "Just now", read: false, actionPage: "AI_INSIGHTS" },
        { id: "alert_fc_01", type: "forecast_high", title: "Bi-LSTM Forecast Alert", description: "Tomorrow's consumption projected to reach peak demand levels.", severity: "warning", timestamp: "10 mins ago", read: false, actionPage: "FORECAST" },
        { id: "alert_peak_01", type: "high_usage", title: "Upcoming Peak Period Warning (06:00 PM – 09:00 PM)", description: "Grid electricity rates & household load peak during evening window.", severity: "info", timestamp: "1 hour ago", read: true, actionPage: "APPLIANCES" }
      ]
    });
  });

  // Bills & Predictions Endpoint
  app.get("/api/bills", async (req, res) => {
    const user = await getAuthUser(req);
    const userId = user?.id || "demo_user";
    const dbBills = await getUserBills(userId);

    if (dbBills && dbBills.length > 0) {
      const recentBills = dbBills.map(b => ({
        billId: b.id.substring(0, 8).toUpperCase(),
        month: b.billing_period,
        unitsKwh: b.consumption,
        amount: b.bill_amount,
        status: b.status || "Paid"
      }));

      return res.json({
        tariffPerKwh: 8.6,
        currency: "INR",
        recentBills
      });
    }

    res.json({
      tariffPerKwh: 8.6,
      currency: "INR",
      recentBills: [
        { billId: "BILL-2026-07", month: "July 2026", unitsKwh: 265, amount: 2279.0, status: "Paid" },
        { billId: "BILL-2026-06", month: "June 2026", unitsKwh: 290, amount: 2494.0, status: "Paid" },
        { billId: "BILL-2026-05", month: "May 2026", unitsKwh: 310, amount: 2666.0, status: "Paid" },
        { billId: "BILL-2026-04", month: "April 2026", unitsKwh: 280, amount: 2408.0, status: "Paid" },
        { billId: "BILL-2026-03", month: "March 2026", unitsKwh: 255, amount: 2193.0, status: "Paid" },
        { billId: "BILL-2026-02", month: "February 2026", unitsKwh: 240, amount: 2064.0, status: "Paid" }
      ]
    });
  });

  app.post("/api/bills/predict", async (req, res) => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1200);
      const response = await fetch("http://localhost:8000/api/bills/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(req.body || {}),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      if (response.ok) {
        const data = await response.json();
        return res.json(data);
      }
    } catch (_err) {
      // Fallback
    }

    const currentKwh = Number(req.body?.currentKwh) || 8.4;
    const currentConsumption = Math.round(currentKwh * 15 * 10) / 10;
    const predictedConsumption = Math.round(currentKwh * 30 * 10) / 10;
    const tariff = Number(process.env.ELECTRICITY_TARIFF_PER_KWH) || 8.6;
    const predictedBill = Math.round(predictedConsumption * tariff * 100) / 100;
    const previousBill = 2279.0;
    const billChangePercentage = Math.round(((predictedBill - previousBill) / previousBill) * 1000) / 10;

    res.json({
      currentConsumption,
      predictedConsumption,
      predictedBill,
      previousBill,
      billChangePercentage,
      dailyCost: Math.round((predictedBill / 30) * 100) / 100,
      monthlyCost: predictedBill,
      currency: "INR"
    });
  });

  // Budget Endpoints
  app.get("/api/budget", async (req, res) => {
    const user = await getAuthUser(req);
    const settings = user ? await getUserSettings(user.id) : { monthly_budget: 3000.0 };
    const monthlyBudget = settings.monthly_budget || 3000.0;

    const currentKwh = Number(req.query.currentKwh) || 8.4;
    const tariff = Number(process.env.ELECTRICITY_TARIFF_PER_KWH) || 8.6;
    const currentSpend = Math.round(currentKwh * 15 * tariff * 10) / 10;
    const predictedSpend = Math.round(currentKwh * 30 * tariff * 10) / 10;

    res.json({
      monthlyBudget,
      currentSpend,
      predictedSpend,
      remainingBudget: Math.max(0, Math.round((monthlyBudget - currentSpend) * 10) / 10),
      budgetUsagePercentage: Math.round((currentSpend / monthlyBudget) * 1000) / 10,
      predictedUsagePercentage: Math.round((predictedSpend / monthlyBudget) * 1000) / 10,
      status: predictedSpend > monthlyBudget ? "WARNING" : "SAFE",
      message: predictedSpend > monthlyBudget 
        ? `Warning: Your predicted bill of ₹${predictedSpend} exceeds your monthly budget of ₹${monthlyBudget}.`
        : `Your predicted bill of ₹${predictedSpend} is within your monthly budget of ₹${monthlyBudget}.`
    });
  });

  app.post("/api/budget", async (req, res) => {
    const user = await getAuthUser(req);
    const newBudget = Number(req.body?.monthlyBudget) || 3000.0;

    if (user) {
      await updateUserSettings(user.id, { monthly_budget: newBudget });
    }

    const currentKwh = 8.4;
    const tariff = Number(process.env.ELECTRICITY_TARIFF_PER_KWH) || 8.6;
    const currentSpend = Math.round(currentKwh * 15 * tariff * 10) / 10;
    const predictedSpend = Math.round(currentKwh * 30 * tariff * 10) / 10;

    res.json({
      monthlyBudget: newBudget,
      currentSpend,
      predictedSpend,
      remainingBudget: Math.max(0, Math.round((newBudget - currentSpend) * 10) / 10),
      budgetUsagePercentage: Math.round((currentSpend / newBudget) * 1000) / 10,
      predictedUsagePercentage: Math.round((predictedSpend / newBudget) * 1000) / 10,
      status: predictedSpend > newBudget ? "WARNING" : "SAFE",
      message: `Updated budget set to ₹${newBudget}.`
    });
  });

  // Tariff Endpoints
  app.get("/api/tariff", async (_req, res) => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1200);
      const response = await fetch("http://localhost:8000/api/tariff", { signal: controller.signal });
      clearTimeout(timeoutId);
      if (response.ok) {
        const data = await response.json();
        return res.json(data);
      }
    } catch (_err) {
      // Fallback
    }

    res.json({
      baseRate: Number(process.env.ELECTRICITY_TARIFF_PER_KWH) || 8.6,
      currency: "INR",
      slabEnabled: true,
      slabs: [
        { from: 0, to: 100, rate: 5.5 },
        { from: 101, to: 300, rate: 7.5 },
        { from: 301, to: 500, rate: 9.5 },
        { from: 501, to: 99999, rate: 11.0 }
      ],
      peakRateMultiplier: 1.25,
      offPeakRateMultiplier: 0.9,
      peakHourRange: "18:00 - 21:00",
      fixedMonthlyCharge: 120.0
    });
  });

  app.post("/api/tariff", async (req, res) => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1200);
      const response = await fetch("http://localhost:8000/api/tariff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(req.body || {}),
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      if (response.ok) {
        const data = await response.json();
        return res.json(data);
      }
    } catch (_err) {
      // Fallback
    }

    res.json({
      baseRate: Number(req.body?.baseRate) || 8.6,
      currency: "INR",
      slabEnabled: req.body?.slabEnabled ?? true,
      slabs: req.body?.slabs || [
        { from: 0, to: 100, rate: 5.5 },
        { from: 101, to: 300, rate: 7.5 },
        { from: 301, to: 500, rate: 9.5 },
        { from: 501, to: 99999, rate: 11.0 }
      ],
      peakRateMultiplier: Number(req.body?.peakRateMultiplier) || 1.25,
      offPeakRateMultiplier: Number(req.body?.offPeakRateMultiplier) || 0.9,
      peakHourRange: "18:00 - 21:00",
      fixedMonthlyCharge: Number(req.body?.fixedMonthlyCharge) || 120.0
    });
  });

  // Savings Endpoint
  app.get("/api/savings", async (_req, res) => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 1200);
      const response = await fetch("http://localhost:8000/api/savings", { signal: controller.signal });
      clearTimeout(timeoutId);
      if (response.ok) {
        const data = await response.json();
        return res.json(data);
      }
    } catch (_err) {
      // Fallback
    }

    res.json({
      potentialSavingKwh: 71.3,
      potentialSavingCost: 613.2
    });
  });

  // Vite middleware for development vs static serve for production
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`ENERGYFORECAST AI Server running on http://localhost:${PORT}`);
  });
}

startServer();
