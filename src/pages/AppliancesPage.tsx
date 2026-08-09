import React, { useState, useEffect } from 'react';
import {
  Wind,
  Refrigerator,
  Shirt,
  Tv,
  Flame,
  Lightbulb,
  Fan,
  Cpu,
  Clock,
  Zap,
  TrendingUp,
  IndianRupee,
  Award,
  Sparkles,
  X,
  ChevronRight,
  Info,
  Loader2
} from 'lucide-react';
import { formatCurrency } from '../utils/formatters';
import { Appliance } from '../types';
import { getAppliancesData } from '../services/energyDataService';
import { getApiUrl } from '../utils/apiUrl';

interface AppliancesPageProps {
  dateStr: string;
}

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  Wind,
  Refrigerator,
  Shirt,
  Tv,
  Flame,
  Lightbulb,
  Fan,
  Cpu
};

export const AppliancesPage: React.FC<AppliancesPageProps> = ({ dateStr }) => {
  const [appliances, setAppliances] = useState<Appliance[]>(getAppliancesData(dateStr));
  const [loading, setLoading] = useState<boolean>(true);
  const [isBackendSource, setIsBackendSource] = useState<boolean>(false);
  const [selectedAppliance, setSelectedAppliance] = useState<Appliance | null>(null);

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    fetch(getApiUrl('/api/appliances'))
      .then((res) => {
        if (!res.ok) throw new Error('Network error');
        return res.json();
      })
      .then((data) => {
        if (!isMounted) return;
        if (data && data.appliances && Array.isArray(data.appliances)) {
          const defaultList = getAppliancesData(dateStr);
          const mapped: Appliance[] = data.appliances.map((apiApp: any, index: number) => {
            const fallback = defaultList[index % defaultList.length];
            const daily = apiApp.dailyUsage ?? apiApp.dailyKwh ?? fallback.todayUsageKwh;
            const monthlyKwh = apiApp.monthlyUsage ?? apiApp.monthlyKwh ?? Math.round(daily * 30);
            const monthlyCost = apiApp.estimatedMonthlyCost ?? apiApp.monthlyCost ?? fallback.estimatedMonthlyCost;
            return {
              id: apiApp.id || fallback.id,
              name: apiApp.name || fallback.name,
              iconName: fallback.iconName,
              todayUsageKwh: daily,
              dailyAvgKwh: daily,
              monthlyConsumptionKwh: monthlyKwh,
              estimatedMonthlyCost: monthlyCost,
              usagePercentage: apiApp.usagePercentage ?? 20.0,
              status: (apiApp.status || (daily > 3 ? 'High' : daily > 1 ? 'Moderate' : 'Efficient')).toLowerCase(),
              operatingHoursPerDay: apiApp.dailyHours ?? fallback.operatingHoursPerDay,
              peakOperatingTime: fallback.peakOperatingTime,
              efficiencyRating: apiApp.efficiencyRating ?? fallback.efficiencyRating,
              aiRecommendation: fallback.aiRecommendation,
              history7Days: fallback.history7Days
            };
          });

          setAppliances(mapped);
          setIsBackendSource(true);
        }
        setLoading(false);
      })
      .catch(() => {
        if (isMounted) {
          setAppliances(getAppliancesData(dateStr));
          setIsBackendSource(false);
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [dateStr]);

  const getStatusBadge = (status: Appliance['status']) => {
    switch (status) {
      case 'efficient':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
            Efficient
          </span>
        );
      case 'moderate':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
            Moderate
          </span>
        );
      case 'high':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-500/20 text-red-400 border border-red-500/30 flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-red-400" />
            High Consumption
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <Tv className="w-6 h-6 text-cyan-400" />
            Smart Appliances Breakdown
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Real-time individual appliance energy load & efficiency telemetry
          </p>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-semibold">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Syncing API...
          </div>
        ) : isBackendSource ? (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            Connected to Live Backend API
          </div>
        ) : (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800 border border-slate-700 text-slate-400 text-xs font-semibold">
            Offline Deterministic Fallback
          </div>
        )}
      </div>

      {/* Grid of Appliance Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {appliances.map((app) => {
          const IconComp = ICON_MAP[app.iconName] || Zap;
          return (
            <div
              key={app.id}
              onClick={() => setSelectedAppliance(app)}
              className="glass-card glass-card-hover p-5 cursor-pointer flex flex-col justify-between space-y-4 group relative"
            >
              <div className="flex items-start justify-between">
                <div className="p-3 bg-[#0D1728] border border-[#1E293B] rounded-2xl text-cyan-400 group-hover:border-cyan-500/40 transition-colors">
                  <IconComp className="w-6 h-6" />
                </div>
                {getStatusBadge(app.status)}
              </div>

              <div>
                <h3 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors">
                  {app.name}
                </h3>
                <p className="text-[11px] text-slate-400 mt-0.5">{app.operatingHoursPerDay} hrs/day typical</p>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#1E293B] text-xs">
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold">Today</span>
                  <p className="text-sm font-black text-white">{app.todayUsageKwh} kWh</p>
                </div>
                <div>
                  <span className="text-[10px] text-slate-400 uppercase font-bold">Est. Monthly</span>
                  <p className="text-sm font-black text-emerald-400">{formatCurrency(app.estimatedMonthlyCost)}</p>
                </div>
              </div>

              <div className="pt-1 flex items-center justify-between text-[11px] text-cyan-400 font-semibold group-hover:translate-x-1 transition-transform">
                <span>View Appliance Details</span>
                <ChevronRight className="w-4 h-4" />
              </div>
            </div>
          );
        })}
      </div>

      {/* APPLIANCE DETAILS MODAL */}
      {selectedAppliance && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#121D30] border border-[#1E293B] rounded-2xl max-w-xl w-full p-6 space-y-6 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            {/* Close Button */}
            <button
              onClick={() => setSelectedAppliance(null)}
              className="absolute top-4 right-4 p-2 rounded-xl bg-[#0D1728] text-slate-400 hover:text-white border border-[#1E293B]"
            >
              <X className="w-5 h-5" />
            </button>

            {/* Modal Header */}
            <div className="flex items-center gap-3">
              <div className="p-3.5 bg-blue-500/10 border border-blue-500/30 rounded-2xl text-cyan-400">
                {React.createElement(ICON_MAP[selectedAppliance.iconName] || Zap, { className: 'w-7 h-7' })}
              </div>
              <div>
                <h2 className="text-lg font-black text-white">{selectedAppliance.name}</h2>
                <div className="flex items-center gap-2 mt-1">
                  {getStatusBadge(selectedAppliance.status)}
                  <span className="text-xs text-slate-400">• Efficiency Score: <span className="font-bold text-white">{selectedAppliance.efficiencyRating}%</span></span>
                </div>
              </div>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3 bg-[#0D1728] border border-[#1E293B] rounded-xl space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-bold">Today Usage</span>
                <p className="text-base font-black text-white">{selectedAppliance.todayUsageKwh} kWh</p>
              </div>

              <div className="p-3 bg-[#0D1728] border border-[#1E293B] rounded-xl space-y-1">
                <span className="text-[10px] text-slate-400 uppercase font-bold">Daily Avg</span>
                <p className="text-base font-black text-white">{selectedAppliance.dailyAvgKwh} kWh</p>
              </div>

              <div className="p-3 bg-[#0D1728] border border-[#1E293B] rounded-xl space-y-1 col-span-2 sm:col-span-1">
                <span className="text-[10px] text-slate-400 uppercase font-bold">Est. Monthly Cost</span>
                <p className="text-base font-black text-emerald-400">{formatCurrency(selectedAppliance.estimatedMonthlyCost)}</p>
              </div>
            </div>

            {/* Peak operating time */}
            <div className="p-3.5 bg-[#0D1728] border border-[#1E293B] rounded-xl text-xs space-y-1">
              <div className="flex items-center justify-between text-slate-400">
                <span className="font-semibold flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                  Peak Operating Window:
                </span>
                <span className="font-bold text-white">{selectedAppliance.peakOperatingTime}</span>
              </div>
            </div>

            {/* AI Recommendation */}
            <div className="p-4 bg-cyan-500/10 border border-cyan-500/30 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-xs font-bold text-cyan-400">
                <Sparkles className="w-4 h-4" />
                <span>AI Energy Recommendation</span>
              </div>
              <p className="text-xs text-slate-200 leading-relaxed font-medium">
                "{selectedAppliance.aiRecommendation}"
              </p>
            </div>

            {/* Action button */}
            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedAppliance(null)}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl text-xs"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
