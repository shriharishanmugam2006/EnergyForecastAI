import React, { useState, useMemo, useEffect } from 'react';
import {
  Wallet,
  CreditCard,
  AlertTriangle,
  CheckCircle2,
  AlertOctagon,
  TrendingUp,
  TrendingDown,
  Download,
  Calendar,
  IndianRupee,
  Edit3,
  X,
  Sparkles,
  Zap,
  Info,
  ArrowUpRight,
  ArrowDownRight,
  ShieldCheck,
  Check,
  Loader2
} from 'lucide-react';
import { formatCurrency } from '../utils/formatters';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
  ReferenceLine,
  Cell
} from 'recharts';
import { getApiUrl } from '../utils/apiUrl';
import { DailyEnergyRecord } from '../types';
import {
  calculateBudgetSummary,
  getSixMonthBillHistory,
  filterBillingDataByPeriod,
  saveMonthlyBudget,
  MonthlyBillRecord
} from '../services/budgetBillingService';

interface BudgetBillsPageProps {
  data: DailyEnergyRecord;
}

export const BudgetBillsPage: React.FC<BudgetBillsPageProps> = ({ data }) => {
  // Period filter state: 'current' | 'previous' | 'last6'
  const [selectedPeriod, setSelectedPeriod] = useState<'current' | 'previous' | 'last6'>('last6');

  // Budget Modal state
  const [editingBudget, setEditingBudget] = useState(false);
  const [budgetInput, setBudgetInput] = useState<string>('');

  // Re-calculate budget summary whenever data or localStorage changes
  const [refreshKey, setRefreshKey] = useState(0);

  // API Backend states
  const [apiBills, setApiBills] = useState<any>(null);
  const [apiBudget, setApiBudget] = useState<any>(null);
  const [apiPrediction, setApiPrediction] = useState<any>(null);
  const [apiSavings, setApiSavings] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isBackendSource, setIsBackendSource] = useState(false);

  const fetchBackendData = () => {
    setLoading(true);
    Promise.all([
      fetch(getApiUrl('/api/bills')).then((r) => r.ok ? r.json() : null).catch(() => null),
      fetch(getApiUrl('/api/budget')).then((r) => r.ok ? r.json() : null).catch(() => null),
      fetch(getApiUrl('/api/bills/predict'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentKwh: data.usageKwh })
      }).then((r) => r.ok ? r.json() : null).catch(() => null),
      fetch(getApiUrl('/api/savings')).then((r) => r.ok ? r.json() : null).catch(() => null)
    ]).then(([billsData, budgetData, predictData, savingsData]) => {
      if (billsData) setApiBills(billsData);
      if (budgetData) setApiBudget(budgetData);
      if (predictData) setApiPrediction(predictData);
      if (savingsData) setApiSavings(savingsData);

      if (billsData || budgetData || predictData) {
        setIsBackendSource(true);
      } else {
        setIsBackendSource(false);
      }
      setLoading(false);
    }).catch(() => {
      setIsBackendSource(false);
      setLoading(false);
    });
  };

  useEffect(() => {
    fetchBackendData();
  }, [refreshKey, data.usageKwh]);

  const budgetSummary = useMemo(() => {
    const baseSummary = calculateBudgetSummary(data);

    const monthlyBudget = apiBudget?.monthlyBudget ?? baseSummary.monthlyBudget;
    const currentEstimatedBill = apiPrediction?.currentConsumption
      ? Math.round(apiPrediction.currentConsumption * 8.6)
      : (apiBudget?.currentSpend ?? baseSummary.currentEstimatedBill);
    const amountSpent = apiBudget?.currentSpend ?? baseSummary.amountSpent;
    const predictedMonthlyBill = apiPrediction?.predictedBill ?? (apiBudget?.predictedSpend ?? baseSummary.predictedMonthlyBill);
    const remainingBudget = apiBudget?.remainingBudget ?? Math.max(0, monthlyBudget - amountSpent);
    const budgetUsagePercent = apiBudget?.budgetUsagePercentage ?? Math.round((amountSpent / monthlyBudget) * 100);
    const predictedUsagePercent = apiBudget?.predictedUsagePercentage ?? Math.round((predictedMonthlyBill / monthlyBudget) * 100);

    const statusKey = apiBudget?.status
      ? (apiBudget.status === 'EXCEEDED' ? 'red' : apiBudget.status === 'WARNING' ? 'amber' : 'green')
      : baseSummary.status;

    return {
      ...baseSummary,
      monthlyBudget,
      currentEstimatedBill,
      amountSpent,
      predictedMonthlyBill,
      remainingBudget,
      budgetUsagePercent,
      predictedUsagePercent,
      status: statusKey,
      statusTitle: apiBudget?.status ? `${apiBudget.status} STATUS` : baseSummary.statusTitle,
      statusMessage: apiBudget?.message || baseSummary.statusMessage,
      aiInsight: apiBudget?.message || baseSummary.aiInsight,
      dailyAvgCost: apiPrediction?.dailyCost ?? baseSummary.dailyAvgCost,
      predictedKwh: apiPrediction?.predictedConsumption ?? baseSummary.predictedKwh,
      billChangePercentage: apiPrediction?.billChangePercentage ?? 0,
      potentialSavingCost: apiSavings?.potentialSavingCost ?? 613.2
    };
  }, [data, refreshKey, apiBudget, apiPrediction, apiSavings]);

  const allBillHistory = useMemo(() => {
    const baseHistory = getSixMonthBillHistory(data);
    if (apiBills && apiBills.recentBills && Array.isArray(apiBills.recentBills)) {
      // Merge recent bills into base history
      return baseHistory.map((item) => {
        const matchingApi = apiBills.recentBills.find((b: any) => b.month.toLowerCase() === item.month.toLowerCase());
        if (matchingApi) {
          return {
            ...item,
            kwhUsed: matchingApi.unitsKwh,
            cost: matchingApi.amount,
            status: matchingApi.status as any
          };
        }
        return item;
      });
    }
    return baseHistory;
  }, [data, refreshKey, apiBills]);

  const filteredBills = useMemo(() => {
    return filterBillingDataByPeriod(allBillHistory, selectedPeriod);
  }, [allBillHistory, selectedPeriod]);

  // Open Edit Modal
  const handleOpenEditModal = () => {
    setBudgetInput(budgetSummary.monthlyBudget.toString());
    setEditingBudget(true);
  };

  // Save Budget Handler
  const handleSaveBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseFloat(budgetInput);
    if (!isNaN(parsed) && parsed > 0) {
      fetch(getApiUrl('/api/budget'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ monthlyBudget: parsed })
      }).then(() => {
        saveMonthlyBudget(parsed);
        setRefreshKey((prev) => prev + 1);
      }).catch(() => {
        saveMonthlyBudget(parsed);
        setRefreshKey((prev) => prev + 1);
      });
    }
    setEditingBudget(false);
  };

  // Set preset budget
  const handleSelectPreset = (amount: number) => {
    setBudgetInput(amount.toString());
  };

  // Status Styling Helpers
  const statusColors = {
    green: {
      bg: 'bg-emerald-500/10',
      border: 'border-emerald-500/30',
      text: 'text-emerald-400',
      badgeBg: 'bg-emerald-500/20',
      progressFrom: 'from-emerald-500',
      progressTo: 'to-cyan-400',
      icon: CheckCircle2
    },
    amber: {
      bg: 'bg-amber-500/10',
      border: 'border-amber-500/30',
      text: 'text-amber-400',
      badgeBg: 'bg-amber-500/20',
      progressFrom: 'from-amber-500',
      progressTo: 'to-amber-300',
      icon: AlertTriangle
    },
    red: {
      bg: 'bg-red-500/10',
      border: 'border-red-500/30',
      text: 'text-red-400',
      badgeBg: 'bg-red-500/20',
      progressFrom: 'from-amber-500',
      progressTo: 'to-red-500',
      icon: AlertOctagon
    }
  }[budgetSummary.status];

  const StatusIcon = statusColors.icon;

  return (
    <div className="space-y-6 pb-12">
      {/* HEADER & PERIOD FILTER */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <Wallet className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-black text-white tracking-tight">
                  Budget & Bills Management
                </h1>
                {loading ? (
                  <span className="px-2 py-0.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-[10px] font-semibold flex items-center gap-1">
                    <Loader2 className="w-3 h-3 animate-spin" /> Syncing...
                  </span>
                ) : isBackendSource ? (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-semibold flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" /> Live API
                  </span>
                ) : null}
              </div>
              <p className="text-xs text-slate-400">
                Monitor monthly spending targets, AI billing projections, and historic billing statements
              </p>
            </div>
          </div>
        </div>

        {/* Controls: Edit Budget Button + Period View Tabs */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Period View Filter Tabs */}
          <div className="p-1 bg-[#0D1728] border border-[#1E293B] rounded-xl flex items-center text-xs font-semibold">
            <button
              onClick={() => setSelectedPeriod('current')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                selectedPeriod === 'current'
                  ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-bold shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Current Month
            </button>
            <button
              onClick={() => setSelectedPeriod('previous')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                selectedPeriod === 'previous'
                  ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-bold shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Previous Month
            </button>
            <button
              onClick={() => setSelectedPeriod('last6')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                selectedPeriod === 'last6'
                  ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-bold shadow-md'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Last 6 Months
            </button>
          </div>

          <button
            onClick={handleOpenEditModal}
            className="px-4 py-2 bg-[#121D30] hover:bg-[#17263F] border border-[#1E293B] hover:border-cyan-500/50 text-cyan-400 font-bold rounded-xl text-xs transition-colors flex items-center gap-2 shadow-sm"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Edit Monthly Budget</span>
          </button>
        </div>
      </div>

      {/* INTELLIGENT WARNING BANNER & AI INSIGHT INTEGRATION */}
      <div className={`p-5 rounded-2xl border ${statusColors.bg} ${statusColors.border} space-y-3 relative overflow-hidden`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <StatusIcon className={`w-6 h-6 ${statusColors.text} shrink-0`} />
            <div>
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider ${statusColors.badgeBg} ${statusColors.text} border border-current/20`}>
                  {budgetSummary.statusTitle}
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  {budgetSummary.daysElapsed} of {budgetSummary.totalDaysInMonth} Days Elapsed
                </span>
              </div>
              <p className="text-sm font-semibold text-white mt-1">
                {budgetSummary.statusMessage}
              </p>
            </div>
          </div>

          <div className="shrink-0 flex items-center gap-2">
            <button
              onClick={handleOpenEditModal}
              className="px-3.5 py-1.5 rounded-lg bg-[#0D1728]/80 hover:bg-[#0D1728] border border-[#1E293B] text-xs font-semibold text-slate-200 hover:text-white transition-colors"
            >
              Adjust Target
            </button>
          </div>
        </div>

        {/* AI INSIGHT HIGHLIGHT BOX */}
        <div className="p-3.5 bg-[#0D1728]/90 border border-[#1E293B] rounded-xl flex items-start gap-3">
          <div className="p-1.5 rounded-lg bg-cyan-500/20 text-cyan-400 shrink-0 mt-0.5">
            <Sparkles className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-extrabold text-cyan-400 uppercase tracking-wider">
                AI Budget Insight
              </span>
            </div>
            <p className="text-xs font-medium text-slate-200 leading-relaxed">
              "{budgetSummary.aiInsight}"
            </p>
            <p className="text-[11px] text-slate-400">
              Based on your daily power curve ({budgetSummary.dailyAvgKwh} kWh/day avg @ ₹8.60/kWh tariff).
            </p>
          </div>
        </div>
      </div>

      {/* CORE 6 METRICS GRID */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 sm:gap-4">
        {/* 1. Monthly Energy Budget */}
        <div className="glass-card p-4 space-y-1.5 relative group">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Monthly Budget</span>
            <Wallet className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-white font-mono">
            ₹{budgetSummary.monthlyBudget.toLocaleString()}
          </p>
          <p className="text-[10px] text-slate-400 font-medium">Configured Limit</p>
        </div>

        {/* 2. Current Estimated Bill */}
        <div className="glass-card p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Current Bill</span>
            <IndianRupee className="w-4 h-4 text-cyan-400" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-cyan-400 font-mono">
            ₹{budgetSummary.currentEstimatedBill.toLocaleString()}
          </p>
          <p className="text-[10px] text-slate-400 font-medium">Month-to-Date Accrued</p>
        </div>

        {/* 3. Predicted Monthly Bill */}
        <div className="glass-card p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Predicted Bill</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <p className={`text-xl sm:text-2xl font-black font-mono ${
            budgetSummary.predictedMonthlyBill > budgetSummary.monthlyBudget ? 'text-red-400' : 'text-emerald-400'
          }`}>
            ₹{budgetSummary.predictedMonthlyBill.toLocaleString()}
          </p>
          <p className="text-[10px] text-slate-400 font-medium">AI Forecasted End Total</p>
        </div>

        {/* 4. Amount Spent */}
        <div className="glass-card p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Amount Spent</span>
            <Zap className="w-4 h-4 text-amber-400" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-amber-400 font-mono">
            ₹{budgetSummary.amountSpent.toLocaleString()}
          </p>
          <p className="text-[10px] text-slate-400 font-medium">
            {budgetSummary.daysElapsed} Days Incurred
          </p>
        </div>

        {/* 5. Remaining Budget */}
        <div className="glass-card p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Remaining</span>
            <ShieldCheck className="w-4 h-4 text-blue-400" />
          </div>
          <p className="text-xl sm:text-2xl font-black text-white font-mono">
            ₹{budgetSummary.remainingBudget.toLocaleString()}
          </p>
          <p className="text-[10px] text-slate-400 font-medium">Available Allowance</p>
        </div>

        {/* 6. Budget Usage Percentage */}
        <div className="glass-card p-4 space-y-1.5">
          <div className="flex items-center justify-between text-slate-400">
            <span className="text-[11px] font-bold uppercase tracking-wider">Budget Usage</span>
            <span className={`text-xs font-bold ${
              budgetSummary.budgetUsagePercent > 90 ? 'text-red-400' : 'text-cyan-400'
            }`}>
              {budgetSummary.budgetUsagePercent}%
            </span>
          </div>
          <p className={`text-xl sm:text-2xl font-black font-mono ${
            budgetSummary.budgetUsagePercent >= 100 ? 'text-red-400' : budgetSummary.budgetUsagePercent >= 75 ? 'text-amber-400' : 'text-emerald-400'
          }`}>
            {budgetSummary.budgetUsagePercent}%
          </p>
          <p className="text-[10px] text-slate-400 font-medium">
            {budgetSummary.predictedUsagePercent}% Forecast
          </p>
        </div>
      </div>

      {/* PROFESSIONAL BUDGET PROGRESS INDICATOR */}
      <div className="glass-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold text-white flex items-center gap-2">
              <span>Budget Consumption & Forecast Indicator</span>
            </h2>
            <p className="text-xs text-slate-400">
              Visual gauge comparing MTD Spent (₹{budgetSummary.amountSpent.toLocaleString()}) and Predicted Total (₹{budgetSummary.predictedMonthlyBill.toLocaleString()}) against Target Limit (₹{budgetSummary.monthlyBudget.toLocaleString()})
            </p>
          </div>

          <div className="flex items-center gap-3 text-xs font-mono font-semibold">
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400"></span>
              <span className="text-slate-300">Spent: ₹{budgetSummary.amountSpent.toLocaleString()}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-slate-500"></span>
              <span className="text-slate-300">Limit: ₹{budgetSummary.monthlyBudget.toLocaleString()}</span>
            </div>
          </div>
        </div>

        {/* Multi-layered Progress Track */}
        <div className="space-y-2">
          <div className="relative w-full h-5 bg-[#0D1728] border border-[#1E293B] rounded-full overflow-hidden p-1">
            {/* Predicted projection ghost bar */}
            <div
              className="absolute top-1 bottom-1 left-1 bg-slate-700/50 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(budgetSummary.predictedUsagePercent, 100)}%` }}
              title={`Predicted Month End: ${budgetSummary.predictedUsagePercent}%`}
            />

            {/* Spent MTD Bar */}
            <div
              className={`h-full rounded-full transition-all duration-700 bg-gradient-to-r ${statusColors.progressFrom} ${statusColors.progressTo} shadow-lg`}
              style={{ width: `${Math.min(budgetSummary.budgetUsagePercent, 100)}%` }}
            />
          </div>

          {/* Threshold markers */}
          <div className="flex justify-between text-[10px] text-slate-400 font-mono px-1">
            <span>₹0 (0%)</span>
            <span>₹{Math.round(budgetSummary.monthlyBudget * 0.5).toLocaleString()} (50%)</span>
            <span className="text-amber-400">₹{Math.round(budgetSummary.monthlyBudget * 0.75).toLocaleString()} (75% Threshold)</span>
            <span className="text-white font-bold">Target: ₹{budgetSummary.monthlyBudget.toLocaleString()} (100%)</span>
          </div>
        </div>

        {/* Summary breakdown row */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div className="p-3 bg-[#0D1728]/80 border border-[#1E293B] rounded-xl flex items-center justify-between">
            <span className="text-xs text-slate-400">Days Elapsed</span>
            <span className="text-xs font-bold text-white font-mono">
              {budgetSummary.daysElapsed} / {budgetSummary.totalDaysInMonth} Days
            </span>
          </div>

          <div className="p-3 bg-[#0D1728]/80 border border-[#1E293B] rounded-xl flex items-center justify-between">
            <span className="text-xs text-slate-400">Daily Average Spend</span>
            <span className="text-xs font-bold text-cyan-400 font-mono">
              ₹{budgetSummary.dailyAvgCost.toFixed(1)} / day
            </span>
          </div>

          <div className="p-3 bg-[#0D1728]/80 border border-[#1E293B] rounded-xl flex items-center justify-between">
            <span className="text-xs text-slate-400">Projected Consumption</span>
            <span className="text-xs font-bold text-emerald-400 font-mono">
              ~{budgetSummary.predictedKwh} kWh
            </span>
          </div>
        </div>
      </div>

      {/* BILL HISTORY CHART */}
      <div className="glass-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-cyan-400" />
              6-Month Bill History & Forecast Chart
            </h2>
            <p className="text-xs text-slate-400">
              Monthly electricity consumption (kWh), actual cost (₹), predicted cost (₹), and period-over-period comparison
            </p>
          </div>

          <div className="flex items-center gap-4 text-xs font-semibold">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-cyan-500"></span>
              <span className="text-slate-300">Actual Cost (₹)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-emerald-400"></span>
              <span className="text-slate-300">Predicted Cost (₹)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded bg-amber-400"></span>
              <span className="text-slate-300">Budget Limit (₹)</span>
            </div>
          </div>
        </div>

        {/* Recharts Bar Chart Container */}
        <div className="h-72 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={allBillHistory} margin={{ top: 10, right: 10, left: -15, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
              <XAxis dataKey="shortMonth" stroke="#64748B" tick={{ fill: '#94A3B8', fontSize: 11 }} />
              <YAxis stroke="#64748B" tick={{ fill: '#94A3B8', fontSize: 11 }} unit="₹" />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#121D30',
                  borderColor: '#1E293B',
                  borderRadius: '12px',
                  color: '#fff',
                  fontSize: '12px'
                }}
                formatter={(value: any, name: any) => {
                  if (name === 'cost') return [`₹${value.toLocaleString()}`, 'Actual Cost'];
                  if (name === 'predictedCost') return [`₹${value.toLocaleString()}`, 'Predicted Cost'];
                  if (name === 'kwhUsed') return [`${value} kWh`, 'Consumption'];
                  return [value, name];
                }}
                labelFormatter={(label) => `Month: ${label}`}
              />
              <ReferenceLine y={budgetSummary.monthlyBudget} stroke="#F59E0B" strokeDasharray="5 5" label={{ value: 'Target Budget', fill: '#F59E0B', fontSize: 10, position: 'insideTopRight' }} />
              <Bar dataKey="cost" name="cost" fill="#06B6D4" radius={[6, 6, 0, 0]} barSize={28}>
                {allBillHistory.map((entry, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={entry.isCurrentMonth ? '#3B82F6' : '#06B6D4'}
                  />
                ))}
              </Bar>
              <Bar dataKey="predictedCost" name="predictedCost" fill="#10B981" radius={[6, 6, 0, 0]} barSize={20} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Period Comparison Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-2">
          {allBillHistory.map((item) => (
            <div
              key={item.id}
              className={`p-3 rounded-xl border text-center space-y-1 transition-all ${
                item.isCurrentMonth
                  ? 'bg-cyan-500/10 border-cyan-500/40 shadow-md'
                  : 'bg-[#0D1728]/80 border-[#1E293B]'
              }`}
            >
              <div className="flex items-center justify-between text-[11px] text-slate-400 font-bold">
                <span>{item.shortMonth}</span>
                {item.isCurrentMonth && (
                  <span className="text-[9px] px-1.5 py-0.2 rounded bg-cyan-500/20 text-cyan-400 font-mono">
                    NOW
                  </span>
                )}
              </div>
              <p className="text-base font-black text-white font-mono">
                ₹{item.isCurrentMonth ? item.predictedCost : item.cost}
              </p>
              <div className="flex items-center justify-center gap-1 text-[10px] font-mono">
                {item.prevPeriodComparisonPercent > 0 ? (
                  <span className="text-red-400 flex items-center">
                    <ArrowUpRight className="w-3 h-3" /> +{item.prevPeriodComparisonPercent}%
                  </span>
                ) : (
                  <span className="text-emerald-400 flex items-center">
                    <ArrowDownRight className="w-3 h-3" /> {item.prevPeriodComparisonPercent}%
                  </span>
                )}
                <span className="text-slate-500">vs prev</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* DETAILED INVOICE & BILLING HISTORY TABLE */}
      <div className="glass-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <CreditCard className="w-5 h-5 text-cyan-400" />
            Billing Cycle Statements & Invoices ({filteredBills.length})
          </h2>

          <div className="text-xs text-slate-400 font-mono">
            Showing: <span className="text-cyan-400 font-bold uppercase">{selectedPeriod}</span> view
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-300">
            <thead className="bg-[#0D1728] border-b border-[#1E293B] text-slate-400 uppercase text-[10px] tracking-wider">
              <tr>
                <th className="p-3">Billing Cycle</th>
                <th className="p-3">Monthly Consumption</th>
                <th className="p-3">Monthly Cost</th>
                <th className="p-3">Predicted Cost</th>
                <th className="p-3">MoM Change</th>
                <th className="p-3">Due Date</th>
                <th className="p-3">Status</th>
                <th className="p-3 text-right">Invoice</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E293B]/60">
              {filteredBills.map((bill) => (
                <tr key={bill.id} className="hover:bg-[#17263F]/50 transition-colors">
                  <td className="p-3 font-bold text-white flex items-center gap-2">
                    <Calendar className="w-3.5 h-3.5 text-cyan-400" />
                    {bill.month}
                  </td>
                  <td className="p-3 font-mono text-slate-200">{bill.kwhUsed} kWh</td>
                  <td className="p-3 font-bold text-cyan-400 font-mono">₹{bill.cost.toLocaleString()}</td>
                  <td className="p-3 font-bold text-emerald-400 font-mono">₹{bill.predictedCost.toLocaleString()}</td>
                  <td className="p-3 font-mono">
                    {bill.prevPeriodComparisonPercent > 0 ? (
                      <span className="text-red-400 flex items-center gap-0.5">
                        <ArrowUpRight className="w-3 h-3" /> +{bill.prevPeriodComparisonPercent}%
                      </span>
                    ) : (
                      <span className="text-emerald-400 flex items-center gap-0.5">
                        <ArrowDownRight className="w-3 h-3" /> {bill.prevPeriodComparisonPercent}%
                      </span>
                    )}
                  </td>
                  <td className="p-3 text-slate-400">{bill.dueDate}</td>
                  <td className="p-3">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                        bill.status === 'Paid'
                          ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                          : bill.status === 'Current'
                          ? 'bg-cyan-500/20 text-cyan-400 border-cyan-500/30'
                          : 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                      }`}
                    >
                      {bill.status}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <button
                      onClick={() => alert(`Downloading PDF Invoice Statement for ${bill.month}`)}
                      className="p-1.5 rounded-lg bg-[#0D1728] border border-[#1E293B] text-slate-300 hover:text-white hover:border-cyan-400 transition-colors inline-flex items-center gap-1"
                      title="Download Invoice PDF"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline text-[10px]">PDF</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* EDIT BUDGET MODAL */}
      {editingBudget && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-[#121D30] border border-[#1E293B] rounded-2xl max-w-md w-full p-6 space-y-5 shadow-2xl relative">
            <button
              onClick={() => setEditingBudget(false)}
              className="absolute top-4 right-4 p-2 rounded-xl bg-[#0D1728] text-slate-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-cyan-500/20 text-cyan-400">
                <Wallet className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Set Monthly Energy Budget</h3>
                <p className="text-xs text-slate-400">
                  Configure monthly spending limit for AI threshold warnings
                </p>
              </div>
            </div>

            <form onSubmit={handleSaveBudget} className="space-y-4 pt-1">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Monthly Budget Limit (₹)
                </label>
                <div className="relative">
                  <span className="absolute left-3.5 top-2.5 text-slate-400 font-bold">₹</span>
                  <input
                    type="number"
                    value={budgetInput}
                    onChange={(e) => setBudgetInput(e.target.value)}
                    placeholder="3000"
                    className="w-full bg-[#0D1728] border border-[#1E293B] rounded-xl pl-8 pr-4 py-2.5 text-sm font-bold text-white focus:outline-none focus:border-cyan-500 font-mono"
                    min="100"
                    max="100000"
                    required
                  />
                </div>
              </div>

              {/* Quick Preset Buttons */}
              <div className="space-y-1.5">
                <label className="block text-[11px] text-slate-400">Quick Target Presets:</label>
                <div className="grid grid-cols-4 gap-2">
                  {[2000, 2500, 3000, 4000].map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => handleSelectPreset(amt)}
                      className={`py-1.5 rounded-lg border text-xs font-mono font-bold transition-all ${
                        budgetInput === amt.toString()
                          ? 'bg-cyan-500/20 border-cyan-500 text-cyan-300'
                          : 'bg-[#0D1728] border-[#1E293B] text-slate-400 hover:text-white'
                      }`}
                    >
                      ₹{amt.toLocaleString()}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-[#1E293B]">
                <button
                  type="button"
                  onClick={() => setEditingBudget(false)}
                  className="px-4 py-2 rounded-xl bg-[#0D1728] text-xs font-semibold text-slate-400 hover:text-white transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold rounded-xl text-xs shadow-lg shadow-blue-500/20 transition-all flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" />
                  <span>Save Budget</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
