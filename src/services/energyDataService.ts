import {
  DailyEnergyRecord,
  Appliance,
  AIRecommendation,
  AnomalyAlert,
  NotificationItem,
  BillingHistoryItem,
  HourlyReading
} from '../types';

// Deterministic Pseudo-Random Number Generator based on seed string (e.g. "2026-08-08")
function seedRandom(seedStr: string): () => number {
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash << 5) - hash + seedStr.charCodeAt(i);
    hash |= 0;
  }
  return function () {
    const x = Math.sin(hash++) * 10000;
    return x - Math.floor(x);
  };
}

// Format date string to full human string
export function formatDateHuman(dateObj: Date): string {
  return dateObj.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric'
  });
}

// Get ISO date string YYYY-MM-DD
export function getISODateStr(dateObj: Date): string {
  return dateObj.toISOString().split('T')[0];
}

const TARIFF_PER_KWH = 8.6; // ₹8.60 per kWh

export function getDailyEnergyRecord(dateStr: string): DailyEnergyRecord {
  const rand = seedRandom(dateStr);
  const dateObj = new Date(dateStr + 'T00:00:00');
  const formattedDate = formatDateHuman(dateObj);

  // Generate deterministic baseline usage around 8.4 kWh +/- 2 kWh
  const baseKwh = 7.2 + rand() * 3.5;
  const usageKwh = Math.round(baseKwh * 100) / 100;

  // Yesterday usage calculation
  const yesterdayRand = seedRandom(dateStr + '_prev');
  const prevKwh = 7.0 + yesterdayRand() * 3.5;
  const changePercent = Math.round(((usageKwh - prevKwh) / prevKwh) * 1000) / 10;

  const costAmount = Math.round(usageKwh * TARIFF_PER_KWH * 100) / 100;
  const energyScore = Math.floor(74 + rand() * 22); // 74 to 96
  
  let scoreStatus: 'Excellent' | 'Good' | 'Fair' | 'Needs Improvement' = 'Good';
  if (energyScore >= 88) scoreStatus = 'Excellent';
  else if (energyScore >= 80) scoreStatus = 'Good';
  else if (energyScore >= 70) scoreStatus = 'Fair';
  else scoreStatus = 'Needs Improvement';

  // Peak times
  const peakHourStart = 18 + Math.floor(rand() * 2); // 18:00 or 19:00
  const peakTimeRange = `${peakHourStart > 12 ? peakHourStart - 12 : peakHourStart}:00 PM – ${peakHourStart + 2 > 12 ? peakHourStart - 10 : peakHourStart + 2}:00 PM`;

  // Tomorrow forecast
  const forecastRand = seedRandom(dateStr + '_next');
  const tomorrowForecastKwh = Math.round((usageKwh + (forecastRand() * 1.8 - 0.7)) * 100) / 100;
  const tomorrowForecastCost = Math.round(tomorrowForecastKwh * TARIFF_PER_KWH * 100) / 100;
  const tomorrowTrendPercent = Math.round(((tomorrowForecastKwh - usageKwh) / usageKwh) * 1000) / 10;

  // Monthly estimation
  const predictedMonthlyBill = Math.round((usageKwh * 30 * TARIFF_PER_KWH) * 0.95);
  
  // Get budget from localStorage or default 3000
  const savedBudget = localStorage.getItem('energy_monthly_budget');
  const budgetMonthly = savedBudget ? parseFloat(savedBudget) : 3000;

  // 24-hour breakdown curve
  const hourlyReadings: HourlyReading[] = [];
  for (let h = 0; h < 24; h++) {
    const hourLabel = `${h.toString().padStart(2, '0')}:00`;
    // Weight curve: high in evening (18-22), moderate in morning (7-9), low at night (0-6)
    let weight = 0.2;
    if (h >= 0 && h < 6) weight = 0.15 + rand() * 0.1;
    else if (h >= 6 && h < 9) weight = 0.45 + rand() * 0.2;
    else if (h >= 9 && h < 17) weight = 0.35 + rand() * 0.15;
    else if (h >= 17 && h < 22) weight = 0.75 + rand() * 0.3; // Peak!
    else weight = 0.3 + rand() * 0.15;

    const kwh = Math.round((usageKwh / 10) * weight * 100) / 100;
    const cost = Math.round(kwh * TARIFF_PER_KWH * 100) / 100;
    const isPeak = h >= 18 && h <= 21;

    hourlyReadings.push({
      hour: hourLabel,
      kwh,
      cost,
      isPeak
    });
  }

  // 7-day history relative to current date
  const historical7Days = [];
  const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(dateObj);
    d.setDate(d.getDate() - i);
    const daySeed = getISODateStr(d);
    const r = seedRandom(daySeed);
    const act = Math.round((7.5 + r() * 3.2) * 10) / 10;
    const pred = Math.round((act + (r() * 0.8 - 0.4)) * 10) / 10;
    const avg = 8.2;
    historical7Days.push({
      day: i === 0 ? 'Today' : daysOfWeek[d.getDay()],
      actual: act,
      predicted: pred,
      avg
    });
  }

  // 30-day history
  const historical30Days = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(dateObj);
    d.setDate(d.getDate() - i);
    const daySeed = getISODateStr(d);
    const r = seedRandom(daySeed);
    const act = Math.round((7.0 + r() * 4.0) * 10) / 10;
    historical30Days.push({
      date: `${d.getMonth() + 1}/${d.getDate()}`,
      actual: act,
      cost: Math.round(act * TARIFF_PER_KWH)
    });
  }

  // 12-month history
  const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const historical12Months = [];
  const currentMonthIdx = dateObj.getMonth();
  for (let i = 11; i >= 0; i--) {
    const mIdx = (currentMonthIdx - i + 12) % 12;
    const monthSeed = `month_${mIdx}_${dateObj.getFullYear()}`;
    const r = seedRandom(monthSeed);
    // Summer months (Apr-Jul) have higher usage
    const isSummer = mIdx >= 3 && mIdx <= 6;
    const act = Math.round((isSummer ? 280 + r() * 80 : 210 + r() * 50));
    historical12Months.push({
      month: monthNames[mIdx],
      actual: act,
      cost: Math.round(act * TARIFF_PER_KWH)
    });
  }

  return {
    dateStr,
    formattedDate,
    usageKwh,
    usageChangePercent: changePercent,
    costAmount,
    costCurrency: '₹',
    energyScore,
    scoreStatus,
    peakTimeRange,
    predictedMonthlyBill,
    budgetMonthly,
    tomorrowForecastKwh,
    tomorrowForecastCost,
    tomorrowTrendPercent,
    hourlyReadings,
    historical7Days,
    historical30Days,
    historical12Months
  };
}

export function getAppliancesData(dateStr: string): Appliance[] {
  const rand = seedRandom(dateStr + '_appliances');

  return [
    {
      id: 'app_ac',
      name: 'Air Conditioner (1.5 Ton)',
      iconName: 'Wind',
      todayUsageKwh: Math.round((3.2 + rand() * 1.5) * 10) / 10,
      dailyAvgKwh: 3.8,
      monthlyConsumptionKwh: 114,
      estimatedMonthlyCost: Math.round(114 * TARIFF_PER_KWH),
      status: 'high',
      operatingHoursPerDay: 5.5,
      peakOperatingTime: '1:00 PM – 4:00 PM & 10:00 PM – 1:00 AM',
      efficiencyRating: 68,
      aiRecommendation: 'Set thermostat to 24°C instead of 20°C to reduce daily consumption by 1.2 kWh (saves ~₹310/mo).',
      history7Days: [3.8, 4.2, 3.5, 4.0, 3.9, 4.5, 3.6]
    },
    {
      id: 'app_fridge',
      name: 'Double-Door Refrigerator',
      iconName: 'Refrigerator',
      todayUsageKwh: 1.8,
      dailyAvgKwh: 1.85,
      monthlyConsumptionKwh: 55,
      estimatedMonthlyCost: Math.round(55 * TARIFF_PER_KWH),
      status: 'efficient',
      operatingHoursPerDay: 24,
      peakOperatingTime: 'Continuous (Low steady load)',
      efficiencyRating: 92,
      aiRecommendation: 'Door seal and coil insulation operating at optimal efficiency. Clean back coils every 6 months.',
      history7Days: [1.8, 1.9, 1.8, 1.85, 1.8, 1.9, 1.8]
    },
    {
      id: 'app_washer',
      name: 'Washing Machine (Front Load)',
      iconName: 'Shirt',
      todayUsageKwh: Math.round((0.8 + rand() * 0.6) * 10) / 10,
      dailyAvgKwh: 0.9,
      monthlyConsumptionKwh: 27,
      estimatedMonthlyCost: Math.round(27 * TARIFF_PER_KWH),
      status: 'moderate',
      operatingHoursPerDay: 1.2,
      peakOperatingTime: '9:00 AM – 10:30 AM',
      efficiencyRating: 81,
      aiRecommendation: 'Wash full loads on 30°C Eco cycle rather than Hot 60°C cycle to shave 35% off water-heating power.',
      history7Days: [0.0, 1.2, 0.0, 1.1, 0.8, 0.0, 0.9]
    },
    {
      id: 'app_tv',
      name: '55" OLED Smart TV & Console',
      iconName: 'Tv',
      todayUsageKwh: 0.65,
      dailyAvgKwh: 0.7,
      monthlyConsumptionKwh: 21,
      estimatedMonthlyCost: Math.round(21 * TARIFF_PER_KWH),
      status: 'efficient',
      operatingHoursPerDay: 3.5,
      peakOperatingTime: '8:00 PM – 11:30 PM',
      efficiencyRating: 88,
      aiRecommendation: 'Enable auto standby power off when idle. Gaming console drawing 12W in quick-start sleep mode.',
      history7Days: [0.7, 0.6, 0.8, 0.7, 0.6, 0.9, 0.65]
    },
    {
      id: 'app_heater',
      name: 'Smart Water Heater (Geyser)',
      iconName: 'Flame',
      todayUsageKwh: 1.4,
      dailyAvgKwh: 1.5,
      monthlyConsumptionKwh: 45,
      estimatedMonthlyCost: Math.round(45 * TARIFF_PER_KWH),
      status: 'moderate',
      operatingHoursPerDay: 1.0,
      peakOperatingTime: '6:30 AM – 7:30 AM',
      efficiencyRating: 75,
      aiRecommendation: 'Schedule smart plug timer 20 minutes before morning shower instead of leaving heater on for 2 hours.',
      history7Days: [1.5, 1.4, 1.6, 1.5, 1.4, 1.5, 1.4]
    },
    {
      id: 'app_lights',
      name: 'LED Home Lighting Grid',
      iconName: 'Lightbulb',
      todayUsageKwh: 0.45,
      dailyAvgKwh: 0.5,
      monthlyConsumptionKwh: 15,
      estimatedMonthlyCost: Math.round(15 * TARIFF_PER_KWH),
      status: 'efficient',
      operatingHoursPerDay: 6.0,
      peakOperatingTime: '6:30 PM – 11:00 PM',
      efficiencyRating: 95,
      aiRecommendation: '100% LED fixture coverage verified. Excellent low energy profile.',
      history7Days: [0.5, 0.48, 0.52, 0.49, 0.51, 0.47, 0.45]
    },
    {
      id: 'app_fan',
      name: 'BLDC Ceiling Fans (3 Units)',
      iconName: 'Fan',
      todayUsageKwh: 0.75,
      dailyAvgKwh: 0.8,
      monthlyConsumptionKwh: 24,
      estimatedMonthlyCost: Math.round(24 * TARIFF_PER_KWH),
      status: 'efficient',
      operatingHoursPerDay: 10.0,
      peakOperatingTime: 'Throughout the day',
      efficiencyRating: 90,
      aiRecommendation: 'BLDC motor fans running efficiently at 28W max load.',
      history7Days: [0.8, 0.78, 0.82, 0.8, 0.76, 0.81, 0.75]
    },
    {
      id: 'app_other',
      name: 'Kitchen Appliances & Electronics',
      iconName: 'Cpu',
      todayUsageKwh: 0.55,
      dailyAvgKwh: 0.6,
      monthlyConsumptionKwh: 18,
      estimatedMonthlyCost: Math.round(18 * TARIFF_PER_KWH),
      status: 'moderate',
      operatingHoursPerDay: 4.0,
      peakOperatingTime: '7:30 AM – 9:00 AM & 8:00 PM – 9:30 PM',
      efficiencyRating: 78,
      aiRecommendation: 'Microwave and induction cooktop contribute brief peak current. Unplug microwave when away for long periods.',
      history7Days: [0.6, 0.58, 0.62, 0.59, 0.61, 0.57, 0.55]
    }
  ];
}

export function getAIRecommendations(): AIRecommendation[] {
  const savedApplied = localStorage.getItem('applied_recommendations');
  const appliedIds: string[] = savedApplied ? JSON.parse(savedApplied) : [];

  const list: AIRecommendation[] = [
    {
      id: 'rec_1',
      title: 'Optimize Air Conditioner Temperature',
      category: 'HVAC',
      reason: 'Your AC is running at 20°C during peak afternoon heat, generating 48% of your daily electricity bill.',
      expectedImpact: 'Reduces daily HVAC load by 1.25 kWh without compromising room comfort.',
      estimatedMonthlySaving: 320,
      actionText: 'Auto-set AC thermostat to eco 24°C',
      applied: appliedIds.includes('rec_1')
    },
    {
      id: 'rec_2',
      title: 'Shift Washing Machine Load Outside Peak Hours',
      category: 'Peak Hours',
      reason: 'Washing clothes during 7:00 PM - 9:00 PM coincides with local grid peak tariff rates.',
      expectedImpact: 'Lowers peak demand surcharge and improves local grid stability score.',
      estimatedMonthlySaving: 85,
      actionText: 'Schedule washing to 10:00 AM',
      applied: appliedIds.includes('rec_2')
    },
    {
      id: 'rec_3',
      title: 'Enable Smart Timer for Water Geyser',
      category: 'Appliance',
      reason: 'Water heater remains powered on for 2+ hours every morning, leading to standby heat loss.',
      expectedImpact: 'Heats water precisely 25 minutes prior to morning routine.',
      estimatedMonthlySaving: 210,
      actionText: 'Activate Geyser Smart Schedule',
      applied: appliedIds.includes('rec_3')
    },
    {
      id: 'rec_4',
      title: 'Eliminate Phantom Standby Load',
      category: 'General',
      reason: 'OLED TV, gaming console, and microwave consume 22W standby vampire load 24 hours a day.',
      expectedImpact: 'Cuts phantom power waste by ~15.8 kWh per month.',
      estimatedMonthlySaving: 135,
      actionText: 'Enable Master Standby Power Switch',
      applied: appliedIds.includes('rec_4')
    }
  ];

  return list;
}

export function getAnomalyAlerts(): AnomalyAlert[] {
  return [
    {
      id: 'anom_1',
      timestamp: 'Today at 8:45 PM',
      title: 'Unusual Evening Usage Spike',
      description: 'Your consumption between 8:00 PM and 9:30 PM is 24% higher than your 30-day baseline pattern.',
      applianceName: 'Air Conditioner + Induction Cooktop',
      percentageIncrease: 24,
      severity: 'high',
      recommendedAction: 'Stagger heavy appliance usage to avoid simultaneous high current draw.',
      read: false
    },
    {
      id: 'anom_2',
      timestamp: 'Yesterday at 2:15 AM',
      title: 'Overnight Standby Power Elevation',
      description: 'Baseload current between 2:00 AM and 4:00 AM remained elevated at 320W (normal is 140W).',
      applianceName: 'Living Room TV / Media Console',
      percentageIncrease: 128,
      severity: 'medium',
      recommendedAction: 'Check if living room TV or gaming console was left active or updating in background.',
      read: true
    }
  ];
}

export function getNotifications(): NotificationItem[] {
  const saved = localStorage.getItem('energy_notifications');
  if (saved) {
    try {
      return JSON.parse(saved);
    } catch (e) {
      // fallback
    }
  }

  const initial: NotificationItem[] = [
    {
      id: 'notif_1',
      type: 'forecast',
      title: 'AI Forecast Alert',
      message: "Tomorrow's energy consumption is forecasted to be 9.15 kWh (+4.8% higher due to warmer evening temperatures).",
      timestamp: '10 mins ago',
      read: false,
      priority: 'high'
    },
    {
      id: 'notif_2',
      type: 'anomaly',
      title: 'High Usage Detected',
      message: 'Air Conditioner usage spiked by 18% during peak hours compared to yesterday.',
      timestamp: '2 hours ago',
      read: false,
      priority: 'critical'
    },
    {
      id: 'notif_3',
      type: 'budget',
      title: 'Monthly Budget Milestone',
      message: 'You have reached 83% of your monthly energy budget (₹2,486 of ₹3,000).',
      timestamp: 'Yesterday',
      read: true,
      priority: 'normal'
    },
    {
      id: 'notif_4',
      type: 'system',
      title: 'Smart Meter Sync Completed',
      message: 'Smart Meter #EB-90421-BLR synchronized successfully with zero packet loss.',
      timestamp: '2 days ago',
      read: true,
      priority: 'normal'
    }
  ];

  localStorage.setItem('energy_notifications', JSON.stringify(initial));
  return initial;
}

export function getBillingHistory(): BillingHistoryItem[] {
  return [
    {
      id: 'bill_07_2026',
      month: 'July 2026',
      kwhUsed: 264.5,
      amount: 2274,
      dueDate: 'Aug 15, 2026',
      status: 'Paid',
      paymentDate: 'Aug 02, 2026'
    },
    {
      id: 'bill_06_2026',
      month: 'June 2026',
      kwhUsed: 298.0,
      amount: 2562,
      dueDate: 'Jul 15, 2026',
      status: 'Paid',
      paymentDate: 'Jul 04, 2026'
    },
    {
      id: 'bill_05_2026',
      month: 'May 2026',
      kwhUsed: 312.2,
      amount: 2685,
      dueDate: 'Jun 15, 2026',
      status: 'Paid',
      paymentDate: 'Jun 05, 2026'
    },
    {
      id: 'bill_04_2026',
      month: 'April 2026',
      kwhUsed: 245.0,
      amount: 2107,
      dueDate: 'May 15, 2026',
      status: 'Paid',
      paymentDate: 'May 03, 2026'
    }
  ];
}
