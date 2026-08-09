export type NavigationPage = 
  | 'dashboard'
  | 'forecast'
  | 'appliances'
  | 'analytics'
  | 'ai-insights'
  | 'budget'
  | 'alerts'
  | 'eb-offices'
  | 'profile'
  | 'settings'
  | 'help';

export interface UserProfile {
  id?: string;
  firebase_uid?: string;
  name: string;
  email: string;
  avatarUrl?: string;
  accountType: string;
  memberSince: string;
  meterId: string;
  location: string;
}

export interface HourlyReading {
  hour: string; // e.g. "00:00", "01:00"
  kwh: number;
  cost: number;
  isPeak: boolean;
}

export interface DailyEnergyRecord {
  dateStr: string; // "YYYY-MM-DD"
  formattedDate: string; // "Saturday, August 8, 2026"
  usageKwh: number;
  usageChangePercent: number; // vs yesterday
  costAmount: number;
  costCurrency: string; // "₹"
  energyScore: number; // 0-100
  scoreStatus: 'Excellent' | 'Good' | 'Fair' | 'Needs Improvement';
  peakTimeRange: string; // e.g. "7:00 PM – 9:00 PM"
  predictedMonthlyBill: number;
  budgetMonthly: number;
  tomorrowForecastKwh: number;
  tomorrowForecastCost: number;
  tomorrowTrendPercent: number; // e.g. +4.8%
  hourlyReadings: HourlyReading[];
  historical7Days: { day: string; actual: number; predicted: number; avg: number }[];
  historical30Days: { date: string; actual: number; cost: number }[];
  historical12Months: { month: string; actual: number; cost: number }[];
}

export interface Appliance {
  id: string;
  name: string;
  iconName: string; // Lucide icon identifier
  todayUsageKwh: number;
  dailyAvgKwh: number;
  monthlyConsumptionKwh: number;
  estimatedMonthlyCost: number;
  status: 'efficient' | 'moderate' | 'high'; // efficient = green, moderate = amber, high = red
  operatingHoursPerDay: number;
  peakOperatingTime: string;
  efficiencyRating: number; // 0 - 100
  aiRecommendation: string;
  history7Days: number[];
}

export interface AIRecommendation {
  id: string;
  title: string;
  category: 'Appliance' | 'Schedule' | 'Peak Hours' | 'HVAC' | 'General';
  reason: string;
  expectedImpact: string;
  estimatedMonthlySaving: number;
  actionText: string;
  applied: boolean;
}

export interface AnomalyAlert {
  id: string;
  timestamp: string;
  title: string;
  description: string;
  applianceName?: string;
  percentageIncrease: number;
  severity: 'low' | 'medium' | 'high';
  recommendedAction: string;
  read: boolean;
}

export interface NotificationItem {
  id: string;
  type: 'forecast' | 'usage' | 'budget' | 'anomaly' | 'system';
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  priority: 'normal' | 'high' | 'critical';
}

export interface EBOffice {
  id: string;
  name: string;
  address: string;
  area: string;
  city: string;
  pincode: string;
  distanceKm: number;
  phone: string;
  openHours: string;
  isOpenNow: boolean;
  services: string[];
  latitude: number;
  longitude: number;
  googleMapsUrl: string;
  officerInCharge?: string;
  email?: string;
}

export interface BillingHistoryItem {
  id: string;
  month: string; // "July 2026"
  kwhUsed: number;
  amount: number;
  dueDate: string;
  status: 'Paid' | 'Pending' | 'Overdue';
  paymentDate?: string;
}

export interface MLFeaturePayload {
  dateStr: string;
  timeStr?: string;
  historicalKwh: number[];
  voltageVolts?: number; // e.g. 230V
  currentAmperes?: number; // e.g. 15.2A
  powerFactor?: number; // e.g. 0.95
  applianceLoadsKwh?: Record<string, number>;
  temperatureCelsius?: number; // e.g. 31°C
  previousDayKwh?: number;
  peakHourRatio?: number;
}

export interface SingleDayForecast {
  forecastDate: string; // "YYYY-MM-DD"
  formattedDate: string; // "Sunday, Aug 9"
  predictedConsumption: number; // in kWh
  predictedCost: number; // in currency amount
  confidence: number; // 0 - 100 percentage
  peakPeriod: string; // e.g. "06:00 PM – 09:00 PM"
  trendPercent: number; // e.g. +3.2%
  hourlyDistribution?: HourlyReading[];
}

export interface ForecastResponse {
  isRealML: boolean;
  modelName: string; // e.g., "Bi-LSTM Deep Neural Engine v2.4" or "XGBoost Regressor"
  modelType: 'lstm' | 'xgboost' | 'transformer' | 'deterministic_fallback';
  horizonDays: number; // 1, 7, or 30
  generatedAt: string;
  summary: {
    totalPredictedKwh: number;
    totalPredictedCost: number;
    avgConfidence: number;
    peakHourRange: string;
  };
  forecasts: SingleDayForecast[];
  noticeMessage?: string;
}
