import { DailyEnergyRecord, NavigationPage } from '../types';
import { BudgetSummary } from './budgetBillingService';

export type AlertSeverity = 'info' | 'warning' | 'critical' | 'success';

export type AlertType =
  | 'high_usage'
  | 'forecast_high'
  | 'budget_warning'
  | 'budget_exceeded'
  | 'unusual_usage'
  | 'forecast_change'
  | 'saving_recommendation';

export interface SystemAlert {
  id: string;
  type: AlertType;
  title: string;
  description: string;
  timestamp: string;
  severity: AlertSeverity;
  read: boolean;
  category: 'usage' | 'forecast' | 'budget' | 'anomaly' | 'recommendation';
  actionPage?: NavigationPage;
}

export interface AlertPreferences {
  energyAlerts: boolean; // Energy Usage Alerts
  forecastAlerts: boolean; // Forecast Alerts
  budgetAlerts: boolean; // Budget Alerts
  anomalyAlerts: boolean; // Anomaly Alerts
  recommendationAlerts: boolean; // AI Recommendation Alerts
}

const ALERTS_STORAGE_KEY = 'energy_system_alerts_v3';
const DELETED_IDS_STORAGE_KEY = 'energy_deleted_alert_ids_v3';
const PREFERENCES_STORAGE_KEY = 'energy_alert_preferences_v3';

const DEFAULT_PREFERENCES: AlertPreferences = {
  energyAlerts: true,
  forecastAlerts: true,
  budgetAlerts: true,
  anomalyAlerts: true,
  recommendationAlerts: true
};

/**
 * Retrieve saved notification preferences
 */
export function getAlertPreferences(): AlertPreferences {
  const saved = localStorage.getItem(PREFERENCES_STORAGE_KEY);
  if (saved) {
    try {
      return { ...DEFAULT_PREFERENCES, ...JSON.parse(saved) };
    } catch (e) {
      console.error('Failed to parse alert preferences', e);
    }
  }
  return DEFAULT_PREFERENCES;
}

/**
 * Save notification preferences
 */
export function saveAlertPreferences(prefs: AlertPreferences): void {
  localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(prefs));
}

/**
 * Get deleted alert IDs to avoid re-generating dismissed alerts
 */
function getDeletedAlertIds(): Set<string> {
  const saved = localStorage.getItem(DELETED_IDS_STORAGE_KEY);
  if (saved) {
    try {
      return new Set(JSON.parse(saved));
    } catch (e) {
      console.error('Failed to parse deleted alert IDs', e);
    }
  }
  return new Set();
}

/**
 * Save deleted alert IDs
 */
function addDeletedAlertId(id: string): void {
  const set = getDeletedAlertIds();
  set.add(id);
  localStorage.setItem(DELETED_IDS_STORAGE_KEY, JSON.stringify(Array.from(set)));
}

/**
 * Generate data-driven alerts from energy record and budget summary
 */
export function generateSystemAlerts(
  record: DailyEnergyRecord,
  budgetSummary: BudgetSummary
): SystemAlert[] {
  const prefs = getAlertPreferences();
  const deletedIds = getDeletedAlertIds();
  
  // Existing stored alerts
  let storedAlerts: SystemAlert[] = [];
  const savedJson = localStorage.getItem(ALERTS_STORAGE_KEY);
  if (savedJson) {
    try {
      storedAlerts = JSON.parse(savedJson);
    } catch (e) {
      console.error('Failed to parse stored alerts', e);
    }
  }

  const dateKey = record.dateStr; // e.g. "2026-08-08"
  const newCandidateAlerts: SystemAlert[] = [];

  // 1. HIGH ENERGY USAGE ALERT
  if (prefs.energyAlerts) {
    const highUsageId = `alert_high_usage_${dateKey}`;
    if (!deletedIds.has(highUsageId)) {
      const isHigh = record.usageChangePercent > 10 || record.usageKwh > 11.5;
      if (isHigh) {
        newCandidateAlerts.push({
          id: highUsageId,
          type: 'high_usage',
          title: '⚡ High Energy Usage Detected',
          description: `Today's power consumption (${record.usageKwh} kWh) is ${record.usageChangePercent > 0 ? '+' : ''}${record.usageChangePercent}% higher than yesterday's baseline.`,
          timestamp: `Today at 02:15 PM`,
          severity: record.usageChangePercent > 20 ? 'critical' : 'warning',
          read: false,
          category: 'usage',
          actionPage: 'analytics'
        });
      }
    }
  }

  // 2. HIGH CONSUMPTION FORECAST
  if (prefs.forecastAlerts) {
    const forecastHighId = `alert_forecast_high_${dateKey}`;
    if (!deletedIds.has(forecastHighId)) {
      if (record.tomorrowTrendPercent > 0 || record.tomorrowForecastKwh > 11) {
        newCandidateAlerts.push({
          id: forecastHighId,
          type: 'forecast_high',
          title: '📈 High Consumption Forecast',
          description: `Tomorrow's forecasted energy demand is projected at ${record.tomorrowForecastKwh} kWh (${record.tomorrowTrendPercent > 0 ? '+' : ''}${record.tomorrowTrendPercent}% trend).`,
          timestamp: `Today at 08:30 AM`,
          severity: 'warning',
          read: false,
          category: 'forecast',
          actionPage: 'forecast'
        });
      }
    }

    // 3. FORECAST CHANGE ALERT
    const forecastChangeId = `alert_forecast_change_${dateKey}`;
    if (!deletedIds.has(forecastChangeId)) {
      newCandidateAlerts.push({
        id: forecastChangeId,
        type: 'forecast_change',
        title: '🔮 Forecast Model Updated',
        description: `AI prediction engine calibrated your monthly bill target to ₹${budgetSummary.predictedMonthlyBill.toLocaleString()} based on current load profiles.`,
        timestamp: `Today at 06:00 AM`,
        severity: 'info',
        read: false,
        category: 'forecast',
        actionPage: 'forecast'
      });
    }
  }

  // 4. BUDGET ALERTS (EXCEEDED OR WARNING)
  if (prefs.budgetAlerts) {
    if (budgetSummary.predictedMonthlyBill > budgetSummary.monthlyBudget || budgetSummary.budgetUsagePercent >= 100) {
      const budgetExceededId = `alert_budget_exceeded_${dateKey}`;
      if (!deletedIds.has(budgetExceededId)) {
        const excess = budgetSummary.predictedMonthlyBill - budgetSummary.monthlyBudget;
        newCandidateAlerts.push({
          id: budgetExceededId,
          type: 'budget_exceeded',
          title: '🔴 Monthly Budget Exceeded',
          description: `Your predicted bill (₹${budgetSummary.predictedMonthlyBill.toLocaleString()}) may exceed your ₹${budgetSummary.monthlyBudget.toLocaleString()} limit by ₹${Math.abs(excess).toLocaleString()}.`,
          timestamp: `Today at 10:45 AM`,
          severity: 'critical',
          read: false,
          category: 'budget',
          actionPage: 'budget'
        });
      }
    } else if (budgetSummary.predictedUsagePercent >= 75 || budgetSummary.budgetUsagePercent >= 75) {
      const budgetWarningId = `alert_budget_warning_${dateKey}`;
      if (!deletedIds.has(budgetWarningId)) {
        newCandidateAlerts.push({
          id: budgetWarningId,
          type: 'budget_warning',
          title: '💰 Budget Warning',
          description: `Your projected bill of ₹${budgetSummary.predictedMonthlyBill.toLocaleString()} is approaching your ₹${budgetSummary.monthlyBudget.toLocaleString()} monthly budget (${budgetSummary.predictedUsagePercent}% threshold).`,
          timestamp: `Today at 10:45 AM`,
          severity: 'warning',
          read: false,
          category: 'budget',
          actionPage: 'budget'
        });
      }
    }
  }

  // 5. UNUSUAL ENERGY USAGE (ANOMALY)
  if (prefs.anomalyAlerts) {
    const unusualId = `alert_unusual_usage_${dateKey}`;
    if (!deletedIds.has(unusualId)) {
      newCandidateAlerts.push({
        id: unusualId,
        type: 'unusual_usage',
        title: '⚠ Unusual Energy Usage Detected',
        description: `Anomalous power spike (+38%) recorded in HVAC Compressor unit between 7:00 PM and 8:30 PM.`,
        timestamp: `Yesterday at 09:12 PM`,
        severity: 'critical',
        read: false,
        category: 'anomaly',
        actionPage: 'appliances'
      });
    }
  }

  // 6. ENERGY SAVING RECOMMENDATION
  if (prefs.recommendationAlerts) {
    const savingId = `alert_saving_rec_${dateKey}`;
    if (!deletedIds.has(savingId)) {
      newCandidateAlerts.push({
        id: savingId,
        type: 'saving_recommendation',
        title: '💡 Energy Saving Recommendation',
        description: `Optimize Air Conditioner thermostat to 24°C during peak evening hours to save up to ₹380 on your monthly bill.`,
        timestamp: `Aug 7, 2026 at 04:00 PM`,
        severity: 'success',
        read: false,
        category: 'recommendation',
        actionPage: 'ai-insights'
      });
    }
  }

  // Merge candidate alerts with stored alerts (preserving existing read states)
  const existingMap = new Map<string, SystemAlert>();
  storedAlerts.forEach((a) => existingMap.set(a.id, a));

  const finalAlerts: SystemAlert[] = [];

  // Add existing valid alerts (not deleted)
  storedAlerts.forEach((a) => {
    if (!deletedIds.has(a.id)) {
      finalAlerts.push(a);
    }
  });

  // Add new candidates that don't exist yet
  newCandidateAlerts.forEach((candidate) => {
    if (!existingMap.has(candidate.id) && !deletedIds.has(candidate.id)) {
      finalAlerts.unshift(candidate); // newest at top
    }
  });

  // Save merged list
  localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(finalAlerts));
  return finalAlerts;
}

/**
 * Fetch all current active alerts
 */
export function getActiveAlerts(): SystemAlert[] {
  const saved = localStorage.getItem(ALERTS_STORAGE_KEY);
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      console.error('Failed to parse active alerts', e);
    }
  }
  return [];
}

/**
 * Mark an alert as read
 */
export function markAlertAsRead(id: string): SystemAlert[] {
  const alerts = getActiveAlerts();
  const updated = alerts.map((a) => (a.id === id ? { ...a, read: true } : a));
  localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

/**
 * Mark all alerts as read
 */
export function markAllAlertsAsRead(): SystemAlert[] {
  const alerts = getActiveAlerts();
  const updated = alerts.map((a) => ({ ...a, read: true }));
  localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

/**
 * Delete an alert permanently
 */
export function deleteAlert(id: string): SystemAlert[] {
  addDeletedAlertId(id);
  const alerts = getActiveAlerts();
  const updated = alerts.filter((a) => a.id !== id);
  localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(updated));
  return updated;
}

/**
 * Count unread alerts
 */
export function getUnreadAlertCount(): number {
  const alerts = getActiveAlerts();
  return alerts.filter((a) => !a.read).length;
}
