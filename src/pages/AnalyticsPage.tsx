import React, { useState } from 'react';
import {
  BarChart2,
  TrendingUp,
  PieChart as PieIcon,
  IndianRupee,
  Zap,
  Calendar,
  Filter
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend
} from 'recharts';
import { DailyEnergyRecord } from '../types';
import { getAppliancesData } from '../services/energyDataService';

interface AnalyticsPageProps {
  data: DailyEnergyRecord;
}

const APPLIANCE_COLORS = [
  '#3B82F6', // Blue
  '#22D3EE', // Cyan
  '#22C55E', // Green
  '#F59E0B', // Amber
  '#A855F7', // Purple
  '#EC4899', // Pink
  '#6366F1', // Indigo
  '#64748B'  // Slate
];

export const AnalyticsPage: React.FC<AnalyticsPageProps> = ({ data }) => {
  const [period, setPeriod] = useState<'7d' | '30d' | '6m' | '1y'>('30d');

  const appliances = getAppliancesData(data.dateStr);

  const pieData = appliances.map((a) => ({
    name: a.name.split(' (')[0],
    value: a.monthlyConsumptionKwh
  }));

  const trendData = data.historical30Days;
  const monthlyData = data.historical12Months;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <BarChart2 className="w-6 h-6 text-cyan-400" />
            Energy Analytics & Intelligence
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Comprehensive power consumption metrics, cost breakdown, and efficiency trajectories
          </p>
        </div>

        {/* Period Filter */}
        <div className="flex items-center gap-1 bg-[#0D1728] p-1 border border-[#1E293B] rounded-xl self-start sm:self-auto">
          {(['7d', '30d', '6m', '1y'] as const).map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase transition-all ${
                period === p ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
              }`}
            >
              {p === '7d' ? '7 Days' : p === '30d' ? '30 Days' : p === '6m' ? '6 Months' : '1 Year'}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of 4 Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* CHART 1: Consumption Trend */}
        <div className="glass-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-cyan-400" />
              Daily Consumption Trend (kWh)
            </h3>
            <span className="text-[11px] text-slate-400 font-mono">Past 30 Days</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="date" stroke="#64748B" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={10} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#121D30', borderColor: '#1E293B', borderRadius: '0.75rem', color: '#fff' }} />
                <Line type="monotone" dataKey="actual" name="Usage (kWh)" stroke="#22D3EE" strokeWidth={2.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CHART 2: Monthly Comparison */}
        <div className="glass-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <BarChart2 className="w-4 h-4 text-blue-400" />
              Monthly Comparison (12 Months)
            </h3>
            <span className="text-[11px] text-slate-400 font-mono">Seasonal Load</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="month" stroke="#64748B" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={10} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#121D30', borderColor: '#1E293B', borderRadius: '0.75rem', color: '#fff' }} />
                <Bar dataKey="actual" name="Monthly kWh" fill="#3B82F6" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CHART 3: Appliance Distribution (Donut) */}
        <div className="glass-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <PieIcon className="w-4 h-4 text-emerald-400" />
              Appliance Load Share (%)
            </h3>
            <span className="text-[11px] text-slate-400 font-mono">By Monthly kWh</span>
          </div>

          <div className="h-64 w-full flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={pieData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={90}
                  paddingAngle={4}
                  dataKey="value"
                >
                  {pieData.map((_, index) => (
                    <Cell key={`cell-${index}`} fill={APPLIANCE_COLORS[index % APPLIANCE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#121D30', borderColor: '#1E293B', borderRadius: '0.75rem', color: '#fff' }} />
                <Legend layout="horizontal" verticalAlign="bottom" align="center" wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* CHART 4: Monthly Cost Analysis */}
        <div className="glass-card p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <IndianRupee className="w-4 h-4 text-emerald-400" />
              Monthly Electricity Cost (₹)
            </h3>
            <span className="text-[11px] text-slate-400 font-mono">Bill Trajectory</span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" vertical={false} />
                <XAxis dataKey="month" stroke="#64748B" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748B" fontSize={10} tickLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#121D30', borderColor: '#1E293B', borderRadius: '0.75rem', color: '#fff' }} />
                <Bar dataKey="cost" name="Est. Cost (₹)" fill="#22C55E" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
