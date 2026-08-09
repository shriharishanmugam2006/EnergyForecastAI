import { DailyEnergyRecord } from '../types';
import { calculateTangedcoCost } from './tariffService';

export interface BudgetSummary {
  monthlyBudget: number;
  amountSpent: number; // Month-to-date spent
  currentEstimatedBill: number; // MTD accrued cost
  predictedMonthlyBill: number; // AI forecasted total month bill
  remainingBudget: number; // monthlyBudget - amountSpent (min 0)
  budgetUsagePercent: number; // (amountSpent / monthlyBudget) * 100
  predictedUsagePercent: number; // (predictedMonthlyBill / monthlyBudget) * 100
  status: 'green' | 'amber' | 'red';
  statusTitle: 'Within Budget' | 'Approaching Budget' | 'Likely to Exceed Budget';
  statusMessage: string;
  aiInsight: string;
  daysElapsed: number;
  totalDaysInMonth: number;
  dailyAvgCost: number;
  dailyAvgKwh: number;
  predictedKwh: number;
  diffFromBudget: number; // positive = under budget, negative = over budget
}

export interface MonthlyBillRecord {
  id: string;
  month: string; // e.g. "August 2026"
  shortMonth: string; // e.g. "Aug"
  kwhUsed: number;
  cost: number;
  predictedCost: number;
  budget: number;
  prevPeriodComparisonPercent: number; // MoM change %
  status: 'Paid' | 'Pending' | 'Current';
  dueDate: string;
  isCurrentMonth: boolean;
  isPreviousMonth: boolean;
}

const DEFAULT_BUDGET = 3000;
const TARIFF_PER_KWH = 8.6;

/**
 * Get monthly budget from localStorage
 */
export function getMonthlyBudget(): number {
  const saved = localStorage.getItem('energy_monthly_budget');
  if (saved) {
    const parsed = parseFloat(saved);
    if (!isNaN(parsed) && parsed > 0) {
      return parsed;
    }
  }
  return DEFAULT_BUDGET;
}

/**
 * Save monthly budget to localStorage
 */
export function saveMonthlyBudget(amount: number): number {
  const validAmount = Math.max(100, Math.round(amount));
  localStorage.setItem('energy_monthly_budget', validAmount.toString());
  return validAmount;
}

/**
 * Get number of days in a given month
 */
function getDaysInMonth(year: number, monthZeroIndexed: number): number {
  return new Date(year, monthZeroIndexed + 1, 0).getDate();
}

/**
 * Calculate comprehensive budget summary from daily energy record
 */
export function calculateBudgetSummary(record: DailyEnergyRecord): BudgetSummary {
  const monthlyBudget = getMonthlyBudget();
  
  // Parse date string (YYYY-MM-DD)
  const dateParts = record.dateStr.split('-');
  const year = parseInt(dateParts[0], 10) || 2026;
  const monthIdx = (parseInt(dateParts[1], 10) || 8) - 1; // 0-indexed
  const daysElapsed = Math.min(Math.max(parseInt(dateParts[2], 10) || 8, 1), 31);
  const totalDaysInMonth = getDaysInMonth(year, monthIdx);

  // Daily average cost based on daily record
  const dailyAvgCost = record.costAmount > 0 ? record.costAmount : 88.5;
  const dailyAvgKwh = record.usageKwh > 0 ? record.usageKwh : 10.3;

  // Amount spent month-to-date
  const amountSpent = Math.round(dailyAvgCost * daysElapsed);
  const currentEstimatedBill = amountSpent;

  // Predicted monthly bill
  // Use record.predictedMonthlyBill if available, adjusted for current custom budget ratio if necessary
  const remainingDays = totalDaysInMonth - daysElapsed;
  const projectedRemainingCost = remainingDays * dailyAvgCost;
  const predictedMonthlyBill = Math.round(amountSpent + projectedRemainingCost);

  const predictedKwh = Math.round((daysElapsed > 0 ? (dailyAvgKwh / daysElapsed) : 8.4) * totalDaysInMonth);
  const remainingBudget = Math.max(0, Math.round(monthlyBudget - amountSpent));
  
  const budgetUsagePercent = Math.min(999, Math.round((amountSpent / monthlyBudget) * 100));
  const predictedUsagePercent = Math.min(999, Math.round((predictedMonthlyBill / monthlyBudget) * 100));

  const diffFromBudget = monthlyBudget - predictedMonthlyBill;

  // Determine Warning Level & Status
  let status: 'green' | 'amber' | 'red';
  let statusTitle: 'Within Budget' | 'Approaching Budget' | 'Likely to Exceed Budget';
  let statusMessage: string;
  let aiInsight: string;

  if (predictedMonthlyBill > monthlyBudget || budgetUsagePercent >= 100) {
    status = 'red';
    statusTitle = 'Likely to Exceed Budget';
    const excess = Math.abs(diffFromBudget);
    statusMessage = `Critical Warning: Your current consumption velocity will exceed your ₹${monthlyBudget.toLocaleString()} monthly budget by ₹${excess.toLocaleString()}.`;
    aiInsight = `Your predicted bill may exceed your budget by ₹${excess.toLocaleString()}.`;
  } else if (predictedUsagePercent >= 80 || budgetUsagePercent >= 75) {
    status = 'amber';
    statusTitle = 'Approaching Budget';
    statusMessage = `Caution: You have used ${budgetUsagePercent}% of your ₹${monthlyBudget.toLocaleString()} budget with ${totalDaysInMonth - daysElapsed} days remaining.`;
    aiInsight = `Your predicted bill is ₹${predictedMonthlyBill.toLocaleString()}, which is close to your ₹${monthlyBudget.toLocaleString()} limit (${predictedUsagePercent}% budget usage).`;
  } else {
    status = 'green';
    statusTitle = 'Within Budget';
    const underAmount = Math.abs(diffFromBudget);
    statusMessage = `Great job! Your current power consumption is well controlled and on track to stay within budget.`;
    aiInsight = `Your predicted bill is ₹${predictedMonthlyBill.toLocaleString()}, which is ₹${underAmount.toLocaleString()} below your ₹${monthlyBudget.toLocaleString()} budget.`;
  }

  return {
    monthlyBudget,
    amountSpent,
    currentEstimatedBill,
    predictedMonthlyBill,
    remainingBudget,
    budgetUsagePercent,
    predictedUsagePercent,
    status,
    statusTitle,
    statusMessage,
    aiInsight,
    daysElapsed,
    totalDaysInMonth,
    dailyAvgCost,
    dailyAvgKwh,
    predictedKwh,
    diffFromBudget
  };
}

/**
 * Generate 6-month billing history records for the chart and history table
 */
export function getSixMonthBillHistory(record: DailyEnergyRecord): MonthlyBillRecord[] {
  const budget = getMonthlyBudget();
  const monthNames = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December'
  ];
  const shortMonths = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const dateParts = record.dateStr.split('-');
  const currentYear = parseInt(dateParts[0], 10) || 2026;
  const currentMonthIdx = (parseInt(dateParts[1], 10) || 8) - 1; // 0-indexed (August = 7)

  const records: MonthlyBillRecord[] = [];

  // Generate for current month + previous 5 months (total 6 months)
  for (let i = 5; i >= 0; i--) {
    let mIdx = currentMonthIdx - i;
    let year = currentYear;
    if (mIdx < 0) {
      mIdx += 12;
      year -= 1;
    }

    const isCurrent = i === 0;
    const isPrev = i === 1;

    let kwhUsed: number;
    let cost: number;
    let predictedCost: number;
    let statusVal: 'Paid' | 'Pending' | 'Current';
    let dueDate: string;

    if (isCurrent) {
      const summary = calculateBudgetSummary(record);
      kwhUsed = Math.round((summary.amountSpent / TARIFF_PER_KWH));
      cost = summary.amountSpent;
      predictedCost = summary.predictedMonthlyBill;
      statusVal = 'Current';
      dueDate = `${monthNames[mIdx]} 31, ${year}`;
    } else {
      // Historical months from deterministic pattern
      // Summer months (Apr-Jul) slightly higher usage
      const isSummer = mIdx >= 3 && mIdx <= 6;
      const baseKwh = isSummer ? 285 + (mIdx * 8) % 40 : 230 + (mIdx * 6) % 35;
      kwhUsed = baseKwh;
      cost = Math.round(kwhUsed * TARIFF_PER_KWH);
      predictedCost = cost;
      statusVal = 'Paid';
      dueDate = `${monthNames[(mIdx + 1) % 12]} 15, ${mIdx === 11 ? year + 1 : year}`;
    }

    records.push({
      id: `bill_${mIdx}_${year}`,
      month: `${monthNames[mIdx]} ${year}`,
      shortMonth: shortMonths[mIdx],
      kwhUsed,
      cost,
      predictedCost,
      budget,
      prevPeriodComparisonPercent: 0, // Will be computed in second pass
      status: statusVal,
      dueDate,
      isCurrentMonth: isCurrent,
      isPreviousMonth: isPrev
    });
  }

  // Second pass: compute previous-period comparison (% change vs previous month)
  for (let i = 0; i < records.length; i++) {
    if (i === 0) {
      // Benchmark month (-4.2% assumed)
      records[i].prevPeriodComparisonPercent = -4.2;
    } else {
      const prevCost = records[i - 1].cost;
      const currCost = records[i].isCurrentMonth ? records[i].predictedCost : records[i].cost;
      const change = Math.round(((currCost - prevCost) / prevCost) * 1000) / 10;
      records[i].prevPeriodComparisonPercent = change;
    }
  }

  return records;
}

/**
 * Filter history based on period selection ('current' | 'previous' | 'last6')
 */
export function filterBillingDataByPeriod(
  records: MonthlyBillRecord[],
  period: 'current' | 'previous' | 'last6'
): MonthlyBillRecord[] {
  if (period === 'current') {
    return records.filter((r) => r.isCurrentMonth);
  }
  if (period === 'previous') {
    return records.filter((r) => r.isPreviousMonth);
  }
  return records; // last6
}
