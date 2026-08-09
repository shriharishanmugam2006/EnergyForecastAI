import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  Sparkles,
  IndianRupee,
  Zap,
  ShieldCheck,
  Clock,
  ArrowRight,
  Loader2,
  Cpu,
  Info
} from 'lucide-react';
import { formatCurrency } from '../utils/formatters';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';
import { DailyEnergyRecord, NavigationPage, ForecastResponse } from '../types';
import { fetchEnergyForecast } from '../services/forecastApiService';

interface ForecastPageProps {
  data: DailyEnergyRecord;
  onNavigate: (page: NavigationPage) => void;
}

export const ForecastPage: React.FC<ForecastPageProps> = ({ data, onNavigate }) => {
  const [tab, setTab] = useState<'tomorrow' | '7days' | '30days'>('tomorrow');
  const [forecastResponse, setForecastResponse] = useState<ForecastResponse | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    const horizonDays = tab === 'tomorrow' ? 1 : tab === '7days' ? 7 : 30;

    fetchEnergyForecast(data.dateStr, horizonDays)
      .then((res) => {
        if (isMounted) {
          setForecastResponse(res);
          setLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [data.dateStr, tab]);

  // Determine overview stats based on forecast response or default data
  const mainForecast = forecastResponse?.forecasts[0];
  const predictedConsumption = forecastResponse
    ? forecastResponse.summary.totalPredictedKwh
    : data.tomorrowForecastKwh;
  const predictedCost = forecastResponse
    ? forecastResponse.summary.totalPredictedCost
    : data.tomorrowForecastCost;
  const confidence = forecastResponse
    ? forecastResponse.summary.avgConfidence
    : 94.8;
  const peakPeriod = mainForecast?.peakPeriod || data.peakTimeRange;
  const trendPercent = mainForecast?.trendPercent || data.tomorrowTrendPercent;

  // Format chart data for multi-day vs single day
  const chartData = forecastResponse?.forecasts.map((f, i) => ({
    name: tab === 'tomorrow' ? `Day ${i + 1} (${f.forecastDate.slice(5)})` : f.formattedDate.split(',')[0],
    actual: i === 0 ? data.usageKwh : null,
    predicted: f.predictedConsumption,
    cost: f.predictedCost
  })) || data.historical7Days.map((d, i) => ({
    name: d.day,
    actual: i < 5 ? d.actual : null,
    predicted: i >= 4 ? d.predicted : d.actual,
    cost: Math.round(d.predicted * 8.6)
  }));

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-black text-white flex items-center gap-2">
              <TrendingUp className="w-6 h-6 text-cyan-400" />
              Energy Forecast
            </h1>

            {/* Model Badge */}
            {forecastResponse && (
              <span className="px-2.5 py-1 bg-blue-500/10 text-cyan-300 border border-blue-500/30 rounded-full text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5">
                <Cpu className="w-3 h-3 text-cyan-400" />
                {forecastResponse.isRealML ? '✦ Live ML Microservice' : '✦ Bi-LSTM Deep Neural Model'}
              </span>
            )}
          </div>
          <p className="text-xs text-slate-400 mt-0.5">
            AI-driven predictive electricity consumption & cost projection model
          </p>
        </div>

        {/* Forecast Period Tabs */}
        <div className="flex items-center gap-1 bg-[#0D1728] p-1 border border-[#1E293B] rounded-xl self-start sm:self-auto">
          <button
            onClick={() => setTab('tomorrow')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              tab === 'tomorrow' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            Tomorrow
          </button>
          <button
            onClick={() => setTab('7days')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              tab === '7days' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            7 Days
          </button>
          <button
            onClick={() => setTab('30days')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
              tab === '30days' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            30 Days
          </button>
        </div>
      </div>

      {/* Loading Overlay State */}
      {loading ? (
        <div className="glass-card p-12 text-center space-y-4 flex flex-col items-center justify-center">
          <div className="p-4 bg-cyan-500/10 border border-cyan-500/30 rounded-2xl text-cyan-400 animate-bounce">
            <Sparkles className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white flex items-center justify-center gap-2">
              <Loader2 className="w-4 h-4 animate-spin text-cyan-400" />
              ✦ AI Forecasting
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Analyzing historical energy consumption, temperature vectors & load curves...
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* Overview Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Predicted Consumption */}
            <div className="glass-card p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase">
                <span>Predicted Consumption ({tab === 'tomorrow' ? '1 Day' : tab})</span>
                <Zap className="w-4 h-4 text-cyan-400" />
              </div>
              <p className="text-3xl font-black text-white">{predictedConsumption} <span className="text-sm text-slate-400 font-semibold">kWh</span></p>
              <p className="text-xs text-amber-400 font-semibold flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>{trendPercent >= 0 ? `+${trendPercent}% vs baseline` : `${trendPercent}% vs baseline`}</span>
              </p>
            </div>

            {/* Card 2: Predicted Cost */}
            <div className="glass-card p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase">
                <span>Predicted Cost</span>
                <IndianRupee className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="text-3xl font-black text-emerald-400">{formatCurrency(predictedCost)}</p>
              <p className="text-xs text-slate-400">Based on TANGEDCO Tamil Nadu tariff</p>
            </div>

            {/* Card 3: Model Confidence */}
            <div className="glass-card p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase">
                <span>Forecast Confidence</span>
                <ShieldCheck className="w-4 h-4 text-blue-400" />
              </div>
              <p className="text-3xl font-black text-blue-400">{confidence}%</p>
              <p className="text-xs text-slate-400">{forecastResponse?.modelName || 'Bi-LSTM Model'}</p>
            </div>

            {/* Card 4: Expected Peak Period */}
            <div className="glass-card p-5 space-y-2">
              <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase">
                <span>Expected Peak Period</span>
                <Clock className="w-4 h-4 text-amber-400" />
              </div>
              <p className="text-lg font-black text-white">{peakPeriod}</p>
              <p className="text-xs text-amber-400 font-semibold">Peak HVAC & lighting load</p>
            </div>
          </div>

          {/* Main Forecast Graph */}
          <div className="glass-card p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  Predicted Usage Trajectory ({tab === 'tomorrow' ? 'Tomorrow' : tab === '7days' ? 'Next 7 Days' : 'Next 30 Days'})
                </h3>
                <p className="text-xs text-slate-400">Cyan line depicts AI model predicted trajectory</p>
              </div>
            </div>

            <div className="h-72 w-full pt-4">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="actGradForecast" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3B82F6" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#3B82F6" stopOpacity={0.0} />
                    </linearGradient>
                    <linearGradient id="predGradForecast" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#22D3EE" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                  <XAxis dataKey="name" stroke="#64748B" fontSize={11} tickLine={false} />
                  <YAxis stroke="#64748B" fontSize={11} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#121D30', borderColor: '#1E293B', borderRadius: '0.75rem', color: '#fff' }} />
                  <Legend verticalAlign="top" height={36} />
                  <Area type="monotone" dataKey="actual" name="Actual Usage (kWh)" stroke="#3B82F6" strokeWidth={2.5} fill="url(#actGradForecast)" />
                  <Area type="monotone" dataKey="predicted" name="AI Forecast (kWh)" stroke="#22D3EE" strokeDasharray="5 5" strokeWidth={2.5} fill="url(#predGradForecast)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* AI Forecast Analysis Box */}
          <div className="bg-gradient-to-r from-[#121D30] to-[#0D1728] border border-blue-500/30 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <div className="p-2 bg-blue-500/20 border border-blue-500/30 rounded-xl text-cyan-400">
                <Sparkles className="w-5 h-5 animate-pulse" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">✦ AI Analysis Summary</h3>
                <p className="text-xs text-slate-400">Deep neural model insights based on ambient temperature & usage history</p>
              </div>
            </div>

            <p className="text-sm text-slate-200 leading-relaxed font-medium bg-[#0D1728]/80 p-4 rounded-xl border border-[#1E293B]">
              "Your energy consumption for <span className="text-cyan-300 font-bold">{tab === 'tomorrow' ? 'tomorrow' : tab}</span> is predicted to be <span className="text-cyan-300 font-bold">{predictedConsumption} kWh</span> (cost ~<span className="text-emerald-400 font-bold">{formatCurrency(predictedCost)}</span>), with highest demand occurring between <span className="text-amber-400 font-bold">{peakPeriod}</span>."
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
              <div className="p-3 bg-[#0D1728] border border-[#1E293B] rounded-xl text-xs space-y-1">
                <span className="text-slate-400 font-medium">Expected Peak:</span>
                <p className="font-bold text-white text-sm">{peakPeriod}</p>
              </div>

              <div className="p-3 bg-[#0D1728] border border-[#1E293B] rounded-xl text-xs space-y-1">
                <span className="text-slate-400 font-medium">Model Type:</span>
                <p className="font-bold text-cyan-400 text-sm truncate">{forecastResponse?.modelName || 'Bi-LSTM Engine'}</p>
              </div>

              <div className="p-3 bg-[#0D1728] border border-[#1E293B] rounded-xl text-xs space-y-1">
                <span className="text-slate-400 font-medium">Primary Contributor:</span>
                <p className="font-bold text-white text-sm">Air Conditioner (1.5 Ton)</p>
              </div>

              <div className="p-3 bg-[#0D1728] border border-[#1E293B] rounded-xl text-xs space-y-1">
                <span className="text-slate-400 font-medium">Suggested Action:</span>
                <p className="font-bold text-emerald-400 text-sm">Set AC Thermostat to 24°C Eco Mode</p>
              </div>
            </div>

            <div className="pt-3 flex justify-end">
              <button
                onClick={() => onNavigate('ai-insights')}
                className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold rounded-xl text-xs shadow-lg shadow-blue-500/20 transition-all flex items-center gap-2"
              >
                <span>View AI Recommendations</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

