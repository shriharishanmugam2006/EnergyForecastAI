import React, { useState, useEffect } from 'react';
import {
  Zap,
  IndianRupee,
  Award,
  CreditCard,
  TrendingUp,
  TrendingDown,
  ArrowRight,
  Clock,
  PiggyBank,
  Sparkles,
  MapPin,
  ChevronRight,
  Info,
  AlertTriangle,
  Bell,
  Cpu
} from 'lucide-react';
import { formatCurrency } from '../utils/formatters';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid
} from 'recharts';
import { DailyEnergyRecord, NavigationPage, ForecastResponse } from '../types';
import { getActiveAlerts, SystemAlert } from '../services/alertService';
import { getNearbyEBOffices } from '../services/ebOfficeService';
import { fetchEnergyForecast } from '../services/forecastApiService';
import { getApiUrl } from '../utils/apiUrl';

interface DashboardPageProps {
  data: DailyEnergyRecord;
  userName: string;
  onNavigate: (page: NavigationPage) => void;
  onSelectAppliance?: (applianceId: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  data,
  userName,
  onNavigate
}) => {
  const [graphFilter, setGraphFilter] = useState<'today' | '7days' | '30days' | '12months'>('today');
  const [liveForecast, setLiveForecast] = useState<ForecastResponse | null>(null);

  // Dynamic Time-Based Greeting
  const getGreetingText = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return 'Good Morning';
    if (hour >= 12 && hour < 17) return 'Good Afternoon';
    if (hour >= 17 && hour < 21) return 'Good Evening';
    return 'Good Night';
  };

  const [greeting, setGreeting] = useState<string>(getGreetingText);

  useEffect(() => {
    setGreeting(getGreetingText());
    const interval = setInterval(() => {
      setGreeting(getGreetingText());
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  // Backend API States
  const [apiDaily, setApiDaily] = useState<any>(null);
  const [apiMonthly, setApiMonthly] = useState<any>(null);
  const [apiInsights, setApiInsights] = useState<any>(null);
  const [apiBudget, setApiBudget] = useState<any>(null);
  const [apiPrediction, setApiPrediction] = useState<any>(null);
  const [apiSavings, setApiSavings] = useState<any>(null);
  const [topAppliance, setTopAppliance] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isBackendSource, setIsBackendSource] = useState<boolean>(false);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    Promise.all([
      fetch(getApiUrl('/api/energy/daily')).then((r) => r.ok ? r.json() : null).catch(() => null),
      fetch(getApiUrl('/api/energy/monthly')).then((r) => r.ok ? r.json() : null).catch(() => null),
      fetchEnergyForecast(data.dateStr, 1).catch(() => null),
      fetch(getApiUrl('/api/insights')).then((r) => r.ok ? r.json() : null).catch(() => null),
      fetch(getApiUrl('/api/appliances')).then((r) => r.ok ? r.json() : null).catch(() => null),
      fetch(getApiUrl('/api/budget')).then((r) => r.ok ? r.json() : null).catch(() => null),
      fetch(getApiUrl('/api/bills/predict'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentKwh: data.usageKwh })
      }).then((r) => r.ok ? r.json() : null).catch(() => null),
      fetch(getApiUrl('/api/savings')).then((r) => r.ok ? r.json() : null).catch(() => null)
    ]).then(([dailyRes, monthlyRes, forecastRes, insightsRes, appRes, budgetRes, predictRes, savingsRes]) => {
      if (!isMounted) return;
      if (dailyRes) setApiDaily(dailyRes);
      if (monthlyRes) setApiMonthly(monthlyRes);
      if (forecastRes) setLiveForecast(forecastRes);
      if (insightsRes) setApiInsights(insightsRes);
      if (budgetRes) setApiBudget(budgetRes);
      if (predictRes) setApiPrediction(predictRes);
      if (savingsRes) setApiSavings(savingsRes);

      if (appRes && appRes.topConsumers && appRes.topConsumers[0]) {
        setTopAppliance(appRes.topConsumers[0]);
      } else if (insightsRes && insightsRes.topAppliance) {
        setTopAppliance(insightsRes.topAppliance);
      }

      if (dailyRes || monthlyRes || insightsRes || budgetRes || predictRes) {
        setIsBackendSource(true);
      } else {
        setIsBackendSource(false);
      }
      setLoading(false);
    }).catch(() => {
      if (isMounted) {
        setIsBackendSource(false);
        setLoading(false);
      }
    });

    return () => { isMounted = false; };
  }, [data.dateStr, data.usageKwh]);

  // Derived display metrics prioritizing Backend API values
  const displayUsageKwh = apiDaily?.usageKwh ?? data.usageKwh;
  const displayCostAmount = apiDaily?.totalCost ?? data.costAmount;
  const displayPredictedMonthlyBill = apiPrediction?.predictedBill ?? (apiMonthly?.projectedMonthEndCost ?? data.predictedMonthlyBill);
  const displayEnergyScore = data.energyScore;

  const displayBudgetStatus = apiBudget?.status ?? 'SAFE';
  const displayMonthlyBudget = apiBudget?.monthlyBudget ?? 3000;
  const displayBillChange = apiPrediction?.billChangePercentage ?? 0;
  const displayPotentialSavings = apiSavings?.potentialSavingCost ?? 613.2;

  // Fetch active alerts to show prominent alert summary banner on dashboard if present
  const activeAlerts = getActiveAlerts();
  const importantAlert = activeAlerts.find(
    (a) => !a.read && (a.severity === 'critical' || a.severity === 'warning')
  ) || activeAlerts[0];

  // Determine chart data based on selected filter
  const getChartData = () => {
    if (graphFilter === 'today') {
      return data.hourlyReadings.map(h => ({
        label: h.hour,
        actual: h.kwh,
        cost: h.cost,
        isPeak: h.isPeak
      }));
    } else if (graphFilter === '7days') {
      return data.historical7Days.map(d => ({
        label: d.day,
        actual: d.actual,
        predicted: d.predicted,
        avg: d.avg
      }));
    } else if (graphFilter === '30days') {
      return data.historical30Days.map(d => ({
        label: d.date,
        actual: d.actual,
        cost: d.cost
      }));
    } else {
      return data.historical12Months.map(m => ({
        label: m.month,
        actual: m.actual,
        cost: m.cost
      }));
    }
  };

  const chartData = getChartData();

  // Nearest EB Office for shortcut card
  const nearestOffice = getNearbyEBOffices()[0];

  return (
    <div className="space-y-6">
      {/* Header Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-[#0D1728] border border-[#1E293B] rounded-2xl p-5 shadow-lg">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-white flex items-center gap-2">
              {greeting}, <span className="text-cyan-400">{userName}</span>
              <span className="text-xl">👋</span>
            </h1>
            {isBackendSource && (
              <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" /> Live API
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-1 font-medium">
            Here's your smart energy overview for today.
          </p>
        </div>
        <div className="flex items-center gap-2 bg-[#121D30] border border-[#1E293B] px-3.5 py-2 rounded-xl text-xs text-slate-300 font-semibold self-start sm:self-auto">
          <Sparkles className="w-4 h-4 text-cyan-400" />
          <span>{data.formattedDate}</span>
        </div>
      </div>

      {/* DASHBOARD INTEGRATION: IMPORTANT ALERT SUMMARY BANNER */}
      {importantAlert && (
        <div className={`p-4 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-lg transition-all ${
          importantAlert.severity === 'critical'
            ? 'bg-red-500/10 border-red-500/30'
            : importantAlert.severity === 'warning'
            ? 'bg-amber-500/10 border-amber-500/30'
            : 'bg-cyan-500/10 border-cyan-500/30'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl shrink-0 ${
              importantAlert.severity === 'critical'
                ? 'bg-red-500/20 text-red-400'
                : 'bg-amber-500/20 text-amber-400'
            }`}>
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white uppercase tracking-wider">
                  ⚠ {importantAlert.title}
                </span>
                {!importantAlert.read && (
                  <span className="px-1.5 py-0.2 rounded bg-red-500 text-white text-[9px] font-black uppercase">
                    New Alert
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                {importantAlert.description}
              </p>
            </div>
          </div>

          <button
            onClick={() => onNavigate('alerts')}
            className="px-4 py-2 rounded-xl bg-[#0D1728] hover:bg-[#121D30] border border-[#1E293B] text-xs font-bold text-cyan-400 flex items-center gap-1.5 shrink-0 self-end sm:self-auto transition-colors"
          >
            <span>View Alert</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* 4 Summary Cards (Clickable!) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* CARD 1: Today's Usage */}
        <div
          onClick={() => onNavigate('analytics')}
          className="glass-card glass-card-hover p-5 cursor-pointer relative overflow-hidden group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Today's Usage</span>
            <div className="p-2 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400 group-hover:scale-110 transition-transform">
              <Zap className="w-5 h-5 fill-blue-400/20" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-white">{displayUsageKwh}</span>
            <span className="text-sm font-semibold text-slate-400">kWh</span>
          </div>
          <div className="mt-3 flex items-center gap-1.5 text-xs">
            {data.usageChangePercent <= 0 ? (
              <span className="text-emerald-400 font-bold flex items-center gap-0.5">
                <TrendingDown className="w-3.5 h-3.5" />
                {Math.abs(data.usageChangePercent)}%
              </span>
            ) : (
              <span className="text-amber-400 font-bold flex items-center gap-0.5">
                <TrendingUp className="w-3.5 h-3.5" />
                +{data.usageChangePercent}%
              </span>
            )}
            <span className="text-slate-400">vs yesterday</span>
          </div>
        </div>

        {/* CARD 2: Today's Cost */}
        <div
          onClick={() => onNavigate('budget')}
          className="glass-card glass-card-hover p-5 cursor-pointer relative overflow-hidden group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Today's Cost</span>
            <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 group-hover:scale-110 transition-transform">
              <IndianRupee className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-black text-white">{formatCurrency(typeof displayCostAmount === 'number' ? displayCostAmount : parseFloat(displayCostAmount) || 0)}</span>
          </div>
          <div className="mt-3 flex items-center gap-1 text-xs text-slate-400">
            <span>Est. ~{formatCurrency(Number(displayCostAmount || 0) / 24)}/hr baseline</span>
          </div>
        </div>

        {/* CARD 3: Energy Score */}
        <div
          onClick={() => onNavigate('ai-insights')}
          className="glass-card glass-card-hover p-5 cursor-pointer relative overflow-hidden group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Energy Score</span>
            <div className="p-2 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400 group-hover:scale-110 transition-transform">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-black text-white">{displayEnergyScore}</span>
            <span className="text-xs font-semibold text-slate-400">/ 100</span>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <span className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold ${
              displayEnergyScore >= 85 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30' :
              displayEnergyScore >= 75 ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/30' :
              'bg-amber-500/20 text-amber-400 border border-amber-500/30'
            }`}>
              {data.scoreStatus}
            </span>
          </div>
        </div>

        {/* CARD 4: Predicted Monthly Bill & Smart Budget */}
        <div
          onClick={() => onNavigate('budget')}
          className="glass-card glass-card-hover p-5 cursor-pointer relative overflow-hidden group space-y-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Predicted Monthly Bill</span>
            <div className="p-2 bg-cyan-500/10 border border-cyan-500/20 rounded-xl text-cyan-400 group-hover:scale-110 transition-transform">
              <CreditCard className="w-5 h-5" />
            </div>
          </div>

          <div className="flex items-baseline justify-between">
            <span className="text-2xl font-black text-white">{formatCurrency(typeof displayPredictedMonthlyBill === 'number' ? displayPredictedMonthlyBill : parseFloat(displayPredictedMonthlyBill) || 0)}</span>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase border ${
              displayBudgetStatus === 'EXCEEDED' ? 'bg-red-500/20 text-red-400 border-red-500/30' :
              displayBudgetStatus === 'WARNING' ? 'bg-amber-500/20 text-amber-400 border-amber-500/30' :
              'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
            }`}>
              {displayBudgetStatus}
            </span>
          </div>

          <div className="pt-1 flex flex-col gap-1 text-[11px]">
            <div className="flex items-center justify-between text-slate-400">
              <span>Expected Change:</span>
              <span className={`font-mono font-bold ${displayBillChange > 0 ? 'text-red-400' : 'text-emerald-400'}`}>
                {displayBillChange > 0 ? `+${displayBillChange}%` : `${displayBillChange}%`} vs prev
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-400">
              <span>Potential Savings:</span>
              <span className="text-cyan-400 font-mono font-bold">~{formatCurrency(Number(displayPotentialSavings || 0))}/mo</span>
            </div>
          </div>
        </div>
      </div>

      {/* Featured AI Forecast Banner Card */}
      <div
        onClick={() => onNavigate('forecast')}
        className="relative bg-gradient-to-r from-[#121D30] via-[#172744] to-[#0E1F3B] border border-blue-500/40 rounded-2xl p-6 shadow-xl cursor-pointer hover:border-cyan-400/60 transition-all group overflow-hidden"
      >
        <div className="absolute right-0 top-0 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-xl">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 bg-cyan-500/10 border border-cyan-500/30 rounded-full text-xs font-bold text-cyan-400">
                <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                <span>✦ AI ENERGY FORECAST</span>
              </div>
              {liveForecast && (
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 border ${
                  liveForecast.isRealML ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' : 'bg-blue-500/10 text-cyan-300 border-blue-500/30'
                }`}>
                  <Cpu className="w-3 h-3" />
                  {liveForecast.isRealML ? 'Live ML Model' : 'Bi-LSTM Neural Engine'}
                </span>
              )}
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-white">
              Tomorrow's Expected Consumption:{' '}
              <span className="text-cyan-300 font-black">
                {liveForecast ? liveForecast.summary.totalPredictedKwh : data.tomorrowForecastKwh} kWh
              </span>
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Expected cost:{' '}
              <span className="font-bold text-emerald-400">
                {data.costCurrency}
                {(liveForecast ? liveForecast.summary.totalPredictedCost : data.tomorrowForecastCost).toFixed(2)}
              </span>
              . Consumption is projected to be{' '}
              <span
                className={
                  (liveForecast?.forecasts[0]?.trendPercent || data.tomorrowTrendPercent) >= 0
                    ? 'text-amber-400 font-bold'
                    : 'text-emerald-400 font-bold'
                }
              >
                {(liveForecast?.forecasts[0]?.trendPercent || data.tomorrowTrendPercent) >= 0
                  ? `↑ +${liveForecast?.forecasts[0]?.trendPercent || data.tomorrowTrendPercent}%`
                  : `↓ ${liveForecast?.forecasts[0]?.trendPercent || data.tomorrowTrendPercent}%`}
              </span>{' '}
              compared with today.
            </p>
          </div>

          <div className="shrink-0 flex items-center gap-3">
            <button className="px-5 py-3 bg-gradient-to-r from-blue-600 to-cyan-500 group-hover:from-blue-500 group-hover:to-cyan-400 text-white font-bold rounded-xl text-xs sm:text-sm shadow-lg shadow-blue-500/20 transition-all flex items-center gap-2">
              <span>View Detailed Forecast</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Interactive Energy Usage Graph */}
      <div className="glass-card p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Zap className="w-4 h-4 text-cyan-400" />
              Energy Usage Chart
            </h3>
            <p className="text-xs text-slate-400">Detailed breakdown of electricity consumption patterns</p>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1 bg-[#0D1728] p-1 border border-[#1E293B] rounded-xl self-start sm:self-auto">
            {(['today', '7days', '30days', '12months'] as const).map((filter) => (
              <button
                key={filter}
                onClick={() => setGraphFilter(filter)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize transition-all ${
                  graphFilter === filter
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {filter === '7days' ? '7 Days' : filter === '30days' ? '30 Days' : filter === '12months' ? '12 Months' : 'Today'}
              </button>
            ))}
          </div>
        </div>

        {/* Recharts Chart */}
        <div className="h-64 sm:h-72 w-full pt-4">
          <ResponsiveContainer width="100%" height="100%">
            {graphFilter === 'today' ? (
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="kwhGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#22D3EE" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="label" stroke="#64748B" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#121D30', borderColor: '#1E293B', borderRadius: '0.75rem', color: '#fff' }}
                  formatter={(val: any) => [`${val} kWh`, 'Usage']}
                />
                <Area type="monotone" dataKey="actual" stroke="#22D3EE" strokeWidth={2.5} fillOpacity={1} fill="url(#kwhGrad)" />
              </AreaChart>
            ) : graphFilter === '7days' ? (
              <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="actGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="label" stroke="#64748B" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#121D30', borderColor: '#1E293B', borderRadius: '0.75rem', color: '#fff' }} />
                <Area type="monotone" dataKey="actual" name="Actual kWh" stroke="#3B82F6" strokeWidth={2.5} fill="url(#actGrad)" />
                <Area type="monotone" dataKey="predicted" name="Predicted kWh" stroke="#22D3EE" strokeDasharray="4 4" strokeWidth={2} fill="none" />
              </AreaChart>
            ) : (
              <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="label" stroke="#64748B" fontSize={11} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={11} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#121D30', borderColor: '#1E293B', borderRadius: '0.75rem', color: '#fff' }} />
                <Bar dataKey="actual" name="Consumption (kWh)" fill="#3B82F6" radius={[6, 6, 0, 0]} />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      {/* Quick Insights Compact Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {/* Current Usage Status */}
        <div className="glass-card p-4 flex items-center gap-3.5">
          <div className="p-3 bg-cyan-500/10 border border-cyan-500/20 rounded-xl text-cyan-400 shrink-0">
            <Zap className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Current Usage Status</p>
            <p className="text-sm font-black text-white">{apiInsights?.usageStatus || "Optimal Load (On Baseline)"}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {apiInsights?.diffPercentage !== undefined
                ? `${apiInsights.diffPercentage >= 0 ? '+' : ''}${apiInsights.diffPercentage}% vs historical avg (${apiInsights.historicalAvgKwh || 8.3} kWh)`
                : "Matches 7-day rolling baseline"}
            </p>
          </div>
        </div>

        {/* Top Consumer */}
        <div className="glass-card p-4 flex items-center gap-3.5">
          <div className="p-3 bg-amber-500/10 border border-amber-500/20 rounded-xl text-amber-400 shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Top Energy Consumer</p>
            <p className="text-sm font-black text-white truncate max-w-[170px]">{topAppliance?.name || "Air Conditioner"}</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {topAppliance?.dailyUsageKwh ? `${topAppliance.dailyUsageKwh} kWh/day (${topAppliance.usagePercentage}%)` : "3.8 kWh/day (46.3%)"}
            </p>
          </div>
        </div>

        {/* Potential Savings */}
        <div className="glass-card p-4 flex items-center gap-3.5">
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/20 rounded-xl text-emerald-400 shrink-0">
            <PiggyBank className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Energy Saving Potential</p>
            <p className="text-sm font-black text-emerald-400">Save ~₹310 / month</p>
            <p className="text-[11px] text-slate-400 mt-0.5">By adjusting AC thermostat +2°C</p>
          </div>
        </div>

        {/* Forecast Insight */}
        <div className="glass-card p-4 flex items-center gap-3.5">
          <div className="p-3 bg-blue-500/10 border border-blue-500/20 rounded-xl text-blue-400 shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Bi-LSTM Forecast</p>
            <p className="text-sm font-black text-cyan-400">
              Tomorrow: {liveForecast ? liveForecast.summary.totalPredictedKwh : 8.5} kWh
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Est. cost: ₹{(liveForecast ? liveForecast.summary.totalPredictedCost : 73.1).toFixed(1)}
            </p>
          </div>
        </div>
      </div>

      {/* Dashboard EB Office Shortcut Card */}
      {nearestOffice && (
        <div
          onClick={() => onNavigate('eb-offices')}
          className="glass-card p-4 hover:border-cyan-500/40 cursor-pointer transition-all flex items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-[#0D1728] border border-[#1E293B] rounded-xl text-cyan-400">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-white">📍 Nearest EB Office</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold border border-emerald-500/30">
                  {nearestOffice.distanceKm} km away
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">{nearestOffice.name} ({nearestOffice.area}, {nearestOffice.city})</p>
            </div>
          </div>

          <button className="text-xs font-bold text-cyan-400 hover:text-cyan-300 flex items-center gap-1 shrink-0">
            <span>View Nearby Offices</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
};
