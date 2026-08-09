import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Zap,
  AlertTriangle,
  CheckCircle,
  ArrowRight,
  TrendingDown,
  ShieldAlert,
  Send,
  Bot,
  User as UserIcon,
  Clock,
  Check,
  Loader2
} from 'lucide-react';
import { AIRecommendation, AnomalyAlert, DailyEnergyRecord } from '../types';
import { getAIRecommendations, getAnomalyAlerts } from '../services/energyDataService';
import { askAIEnergyAdvisor } from '../services/geminiService';
import { getApiUrl } from '../utils/apiUrl';

interface AIInsightsPageProps {
  data: DailyEnergyRecord;
}

export const AIInsightsPage: React.FC<AIInsightsPageProps> = ({ data }) => {
  const [recommendations, setRecommendations] = useState<AIRecommendation[]>(getAIRecommendations());
  const [anomalies, setAnomalies] = useState<AnomalyAlert[]>(getAnomalyAlerts());
  const [anomalyLoading, setAnomalyLoading] = useState(true);
  const [isBackendSource, setIsBackendSource] = useState(false);

  // AI Assistant Chat state
  const [userQuery, setUserQuery] = useState('');
  const [chatMessages, setChatMessages] = useState<
    { sender: 'user' | 'ai'; text: string; isFallback?: boolean }[]
  >([
    {
      sender: 'ai',
      text: `Hello! I am your ENERGYFORECAST AI Assistant. Based on today's usage (${data.usageKwh} kWh), I can help you analyze peak usage spikes, optimize your HVAC cooling schedule, or calculate potential tariff savings. How can I assist you today?`
    }
  ]);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    let isMounted = true;
    setAnomalyLoading(true);

    Promise.all([
      fetch(getApiUrl('/api/anomaly'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentKwh: data.usageKwh,
          historicalKwh: [8.2, 8.5, 7.9, 9.1, 8.4, 8.8, 8.4],
          thresholdMultiplier: 1.2
        })
      }).then((r) => r.ok ? r.json() : null).catch(() => null),
      fetch(getApiUrl('/api/recommendations')).then((r) => r.ok ? r.json() : null).catch(() => null),
      fetch(getApiUrl('/api/insights')).then((r) => r.ok ? r.json() : null).catch(() => null)
    ]).then(([result, recRes, insightsRes]) => {
      if (!isMounted) return;

      if (recRes && recRes.recommendations && Array.isArray(recRes.recommendations)) {
        const mappedRecs: AIRecommendation[] = recRes.recommendations.map((r: any) => ({
          id: r.id,
          title: r.title,
          category: r.category || 'Efficiency',
          reason: r.message,
          expectedImpact: `Save ${r.estimatedSavingKwh || 28} kWh/month (₹${r.estimatedSavingCost || 240}/mo)`,
          estimatedMonthlySaving: r.estimatedMonthlySaving || r.estimatedSavingCost || 240,
          actionText: r.actionText || 'Apply Recommendation',
          applied: false
        }));
        setRecommendations(mappedRecs);
      }

      if (result) {
        setIsBackendSource(true);
        const baseAlerts = getAnomalyAlerts();
        const apiAlert: AnomalyAlert = {
          id: 'anom_live_api',
          timestamp: 'Just now (Live Backend Telemetry)',
          title: result.isAnomaly ? 'Real-Time Load Deviation Spike' : 'System Load Normal & Optimal',
          description: result.message || `Current usage ${result.currentKwh} kWh evaluated against rolling baseline ${result.expectedBaselineKwh} kWh (${result.deviationPercentage}% deviation).`,
          applianceName: 'HVAC Air Conditioner & Primary Circuit',
          percentageIncrease: Math.abs(result.deviationPercentage || 18),
          severity: (result.severity === 'critical' || result.isAnomaly) ? 'high' : 'medium',
          recommendedAction: result.recommendedAction || 'Monitor high-current appliances during peak evening window.',
          read: false
        };
        setAnomalies([apiAlert, ...baseAlerts]);
      }
      setAnomalyLoading(false);
    }).catch(() => {
      if (isMounted) {
        setAnomalies(getAnomalyAlerts());
        setIsBackendSource(false);
        setAnomalyLoading(false);
      }
    });

    return () => {
      isMounted = false;
    };
  }, [data.usageKwh]);


  const handleApplyRecommendation = (id: string) => {
    const updated = recommendations.map((rec) => {
      if (rec.id === id) {
        return { ...rec, applied: !rec.applied };
      }
      return rec;
    });
    setRecommendations(updated);

    const appliedIds = updated.filter((r) => r.applied).map((r) => r.id);
    localStorage.setItem('applied_recommendations', JSON.stringify(appliedIds));
  };

  const handleSendQuery = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!userQuery.trim() || aiLoading) return;

    const queryText = userQuery.trim();
    setUserQuery('');
    setChatMessages((prev) => [...prev, { sender: 'user', text: queryText }]);
    setAiLoading(true);

    const res = await askAIEnergyAdvisor(queryText, {
      usageKwh: data.usageKwh,
      costAmount: data.costAmount,
      energyScore: data.energyScore,
      peakTimeRange: data.peakTimeRange
    });

    setAiLoading(false);
    setChatMessages((prev) => [
      ...prev,
      { sender: 'ai', text: res.answer, isFallback: res.isFallback }
    ]);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-cyan-400" />
            ✦ AI Energy Advisor & Anomaly Detection
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Autonomous machine-learning recommendations and real-time load anomaly telemetry
          </p>
        </div>

        {anomalyLoading ? (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-cyan-400 text-xs font-semibold">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Evaluating Telemetry...
          </div>
        ) : isBackendSource ? (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            Connected to Anomaly API
          </div>
        ) : (
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-800 border border-slate-700 text-slate-400 text-xs font-semibold">
            Offline Deterministic Baseline
          </div>
        )}
      </div>

      {/* ANOMALY DETECTION PANEL */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 text-amber-400" />
          Detected Anomalies ({anomalies.length})
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {anomalies.map((anom) => (
            <div
              key={anom.id}
              className={`p-5 rounded-2xl border transition-all ${
                anom.severity === 'high'
                  ? 'bg-amber-500/10 border-amber-500/30'
                  : 'bg-[#121D30] border-[#1E293B]'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <AlertTriangle
                    className={`w-5 h-5 shrink-0 ${
                      anom.severity === 'high' ? 'text-amber-400' : 'text-blue-400'
                    }`}
                  />
                  <h3 className="text-sm font-bold text-white">{anom.title}</h3>
                </div>
                <span className="text-[10px] text-slate-400 font-mono flex items-center gap-1 shrink-0">
                  <Clock className="w-3 h-3" />
                  {anom.timestamp}
                </span>
              </div>

              <p className="text-xs text-slate-300 mt-2 leading-relaxed">
                {anom.description}
              </p>

              {anom.applianceName && (
                <div className="mt-2 text-[11px] text-slate-400">
                  Suspected Source: <span className="text-cyan-300 font-semibold">{anom.applianceName}</span>
                </div>
              )}

              <div className="mt-3 pt-3 border-t border-[#1E293B] text-xs text-cyan-400 font-semibold flex items-center gap-1.5">
                <span>Action:</span>
                <span className="text-slate-200 font-normal">{anom.recommendedAction}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* AI RECOMMENDATIONS SECTION */}
      <div className="space-y-4">
        <h2 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
          <Zap className="w-4 h-4 text-cyan-400" />
          Quantifiable Optimization Recommendations
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {recommendations.map((rec) => (
            <div
              key={rec.id}
              className={`glass-card p-5 space-y-3 relative overflow-hidden transition-all ${
                rec.applied ? 'border-emerald-500/40 bg-emerald-500/5' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-cyan-300 border border-blue-500/30">
                    {rec.category}
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-400 font-medium">Est. Saving</span>
                  <p className="text-sm font-black text-emerald-400">₹{rec.estimatedMonthlySaving}/mo</p>
                </div>
              </div>

              <h3 className="text-sm font-bold text-white">{rec.title}</h3>
              <p className="text-xs text-slate-300 leading-relaxed">{rec.reason}</p>

              <div className="p-3 bg-[#0D1728] border border-[#1E293B] rounded-xl text-xs space-y-1">
                <span className="text-slate-400 font-semibold">Expected Impact:</span>
                <p className="text-slate-200">{rec.expectedImpact}</p>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  onClick={() => handleApplyRecommendation(rec.id)}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-2 ${
                    rec.applied
                      ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                      : 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-lg shadow-blue-500/20 hover:from-blue-500 hover:to-cyan-400'
                  }`}
                >
                  {rec.applied ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Optimization Applied</span>
                    </>
                  ) : (
                    <>
                      <span>{rec.actionText}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </>
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* INTERACTIVE AI ASSISTANT CHAT */}
      <div className="glass-card p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-blue-500/20 border border-blue-500/30 rounded-xl text-cyan-400">
            <Bot className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-white">Ask ENERGYFORECAST AI Assistant</h3>
            <p className="text-xs text-slate-400">Inquire about custom electricity saving strategies, tariffs, or appliance loads</p>
          </div>
        </div>

        {/* Message Thread */}
        <div className="bg-[#0D1728] border border-[#1E293B] rounded-2xl p-4 max-h-80 overflow-y-auto space-y-3 text-xs">
          {chatMessages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              {msg.sender === 'ai' && (
                <div className="w-7 h-7 rounded-lg bg-cyan-500/20 border border-cyan-500/30 text-cyan-400 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
              )}
              <div
                className={`max-w-[85%] sm:max-w-[75%] p-3.5 rounded-2xl leading-relaxed whitespace-pre-wrap ${
                  msg.sender === 'user'
                    ? 'bg-blue-600 text-white rounded-br-none font-medium'
                    : 'bg-[#121D30] border border-[#1E293B] text-slate-200 rounded-bl-none'
                }`}
              >
                {msg.text}
              </div>
              {msg.sender === 'user' && (
                <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 font-bold">
                  U
                </div>
              )}
            </div>
          ))}

          {aiLoading && (
            <div className="flex items-center gap-2 text-cyan-400 text-xs font-semibold p-2">
              <Sparkles className="w-4 h-4 animate-spin" />
              <span>Analyzing energy data...</span>
            </div>
          )}
        </div>

        {/* Query Input Form */}
        <form onSubmit={handleSendQuery} className="flex gap-2">
          <input
            type="text"
            value={userQuery}
            onChange={(e) => setUserQuery(e.target.value)}
            placeholder="Ask AI: 'How can I save ₹200 on my next bill?'"
            className="flex-1 bg-[#0D1728] border border-[#1E293B] rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
          <button
            type="submit"
            disabled={aiLoading || !userQuery.trim()}
            className="px-5 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold rounded-xl text-xs disabled:opacity-50 transition-all flex items-center gap-1.5"
          >
            <span>Ask AI</span>
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
      </div>
    </div>
  );
};
