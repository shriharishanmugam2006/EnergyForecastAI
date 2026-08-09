import React, { useState, useEffect } from 'react';
import {
  Bell,
  CheckCircle2,
  Trash2,
  AlertTriangle,
  Sparkles,
  Zap,
  CheckCheck,
  Clock,
  TrendingUp,
  Wallet,
  AlertOctagon,
  Lightbulb,
  Info,
  Filter,
  ArrowRight
} from 'lucide-react';
import { SystemAlert, AlertSeverity, AlertType } from '../services/alertService';
import {
  getActiveAlerts,
  markAlertAsRead,
  markAllAlertsAsRead,
  deleteAlert
} from '../services/alertService';
import { NavigationPage } from '../types';
import { getApiUrl } from '../utils/apiUrl';

interface AlertsPageProps {
  onNotificationCountChange: (count: number) => void;
  onNavigate: (page: NavigationPage) => void;
}

export const AlertsPage: React.FC<AlertsPageProps> = ({
  onNotificationCountChange,
  onNavigate
}) => {
  const [alerts, setAlerts] = useState<SystemAlert[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread' | 'read' | 'critical' | 'warnings' | 'info'>('all');

  useEffect(() => {
    let isMounted = true;
    const baseList = getActiveAlerts();

    fetch(getApiUrl('/api/alerts'))
      .then((res) => res.ok ? res.json() : null)
      .then((data) => {
        if (!isMounted) return;
        if (data && data.alerts && Array.isArray(data.alerts)) {
          const apiAlerts: SystemAlert[] = data.alerts.map((a: any) => ({
            id: a.id,
            type: a.type || 'unusual_usage',
            title: a.title,
            description: a.description,
            severity: a.severity || 'info',
            timestamp: a.timestamp || 'Just now',
            read: a.read ?? false,
            actionPage: a.actionPage ? (a.actionPage.toLowerCase().replace('_', '-') as any) : undefined
          }));
          const merged = [...apiAlerts, ...baseList.filter(b => !apiAlerts.some(ap => ap.id === b.id))];
          setAlerts(merged);
          onNotificationCountChange(merged.filter((a) => !a.read).length);
        } else {
          setAlerts(baseList);
          onNotificationCountChange(baseList.filter((a) => !a.read).length);
        }
      })
      .catch(() => {
        if (isMounted) {
          setAlerts(baseList);
          onNotificationCountChange(baseList.filter((a) => !a.read).length);
        }
      });

    return () => { isMounted = false; };
  }, []);


  const handleMarkRead = (id: string) => {
    const updated = markAlertAsRead(id);
    setAlerts(updated);
    onNotificationCountChange(updated.filter((a) => !a.read).length);
  };

  const handleMarkAllRead = () => {
    const updated = markAllAlertsAsRead();
    setAlerts(updated);
    onNotificationCountChange(0);
  };

  const handleDelete = (id: string) => {
    const updated = deleteAlert(id);
    setAlerts(updated);
    onNotificationCountChange(updated.filter((a) => !a.read).length);
  };

  const filteredAlerts = alerts.filter((item) => {
    if (filter === 'unread') return !item.read;
    if (filter === 'read') return item.read;
    if (filter === 'critical') return item.severity === 'critical';
    if (filter === 'warnings') return item.severity === 'warning';
    if (filter === 'info') return item.severity === 'info' || item.severity === 'success';
    return true; // 'all'
  });

  // Helper for Severity Badge styling
  const getSeverityStyle = (severity: AlertSeverity) => {
    switch (severity) {
      case 'critical':
        return {
          bg: 'bg-red-500/10',
          border: 'border-red-500/30',
          text: 'text-red-400',
          badgeBg: 'bg-red-500/20',
          dot: 'bg-red-500'
        };
      case 'warning':
        return {
          bg: 'bg-amber-500/10',
          border: 'border-amber-500/30',
          text: 'text-amber-400',
          badgeBg: 'bg-amber-500/20',
          dot: 'bg-amber-400'
        };
      case 'success':
        return {
          bg: 'bg-emerald-500/10',
          border: 'border-emerald-500/30',
          text: 'text-emerald-400',
          badgeBg: 'bg-emerald-500/20',
          dot: 'bg-emerald-400'
        };
      case 'info':
      default:
        return {
          bg: 'bg-cyan-500/10',
          border: 'border-cyan-500/30',
          text: 'text-cyan-400',
          badgeBg: 'bg-cyan-500/20',
          dot: 'bg-cyan-400'
        };
    }
  };

  // Helper for Alert Type Icon
  const getAlertIcon = (type: AlertType) => {
    switch (type) {
      case 'high_usage':
        return <Zap className="w-5 h-5 text-amber-400" />;
      case 'forecast_high':
        return <TrendingUp className="w-5 h-5 text-amber-400" />;
      case 'budget_warning':
        return <Wallet className="w-5 h-5 text-amber-400" />;
      case 'budget_exceeded':
        return <AlertOctagon className="w-5 h-5 text-red-400" />;
      case 'unusual_usage':
        return <AlertTriangle className="w-5 h-5 text-red-400" />;
      case 'forecast_change':
        return <Sparkles className="w-5 h-5 text-cyan-400" />;
      case 'saving_recommendation':
        return <Lightbulb className="w-5 h-5 text-emerald-400" />;
      default:
        return <Info className="w-5 h-5 text-cyan-400" />;
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* HEADER & TOP ACTIONS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2.5">
            <Bell className="w-6 h-6 text-cyan-400" />
            Alerts & Notifications
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Stay informed about important changes in your energy usage.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            onClick={handleMarkAllRead}
            disabled={alerts.every((a) => a.read)}
            className="px-4 py-2 bg-[#121D30] hover:bg-[#17263F] border border-[#1E293B] rounded-xl text-xs font-semibold text-cyan-400 hover:text-cyan-300 disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2 transition-colors shadow-sm"
          >
            <CheckCheck className="w-4 h-4" />
            <span>Mark All as Read</span>
          </button>
        </div>
      </div>

      {/* FILTER TABS */}
      <div className="flex items-center gap-2 border-b border-[#1E293B] pb-3 text-xs font-semibold overflow-x-auto">
        <div className="flex items-center gap-1 text-slate-400 pr-2 shrink-0">
          <Filter className="w-3.5 h-3.5" />
          <span className="text-[11px]">Filter:</span>
        </div>

        {[
          { id: 'all', label: 'All', count: alerts.length },
          { id: 'unread', label: 'Unread', count: alerts.filter((a) => !a.read).length },
          { id: 'read', label: 'Read', count: alerts.filter((a) => a.read).length },
          { id: 'critical', label: 'Critical', count: alerts.filter((a) => a.severity === 'critical').length },
          { id: 'warnings', label: 'Warnings', count: alerts.filter((a) => a.severity === 'warning').length },
          { id: 'info', label: 'Info', count: alerts.filter((a) => a.severity === 'info' || a.severity === 'success').length }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id as any)}
            className={`px-3 py-1.5 rounded-xl transition-all shrink-0 flex items-center gap-1.5 ${
              filter === tab.id
                ? 'bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-bold shadow-md'
                : 'text-slate-400 hover:text-white bg-[#0D1728] border border-[#1E293B]'
            }`}
          >
            <span>{tab.label}</span>
            <span
              className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                filter === tab.id ? 'bg-white/20 text-white' : 'bg-[#1E293B] text-slate-400'
              }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* ALERTS LIST */}
      <div className="space-y-3">
        {filteredAlerts.length === 0 ? (
          <div className="glass-card p-12 text-center text-slate-400 space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
            <p className="text-sm font-bold text-white">No alerts found</p>
            <p className="text-xs">
              {filter === 'unread'
                ? 'You have read all pending notifications!'
                : 'There are no notifications matching the selected filter criteria.'}
            </p>
          </div>
        ) : (
          filteredAlerts.map((item) => {
            const style = getSeverityStyle(item.severity);
            return (
              <div
                key={item.id}
                className={`glass-card p-4 sm:p-5 flex flex-col sm:flex-row items-start justify-between gap-4 transition-all relative ${
                  !item.read ? 'border-l-4 border-l-cyan-400 bg-blue-500/5' : 'opacity-90'
                }`}
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  {/* Icon Box */}
                  <div className={`p-2.5 rounded-xl border ${style.bg} ${style.border} shrink-0 mt-0.5`}>
                    {getAlertIcon(item.type)}
                  </div>

                  {/* Title & Description */}
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-sm font-bold text-white leading-snug">{item.title}</h3>
                      <span
                        className={`px-2 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider ${style.badgeBg} ${style.text} border border-current/20`}
                      >
                        {item.severity}
                      </span>
                      {!item.read && (
                        <span className="px-1.5 py-0.2 bg-cyan-500 text-slate-950 font-black text-[9px] uppercase rounded">
                          NEW
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{item.description}</p>

                    <div className="flex items-center gap-3 pt-1 text-[11px] text-slate-400 font-mono">
                      <span className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {item.timestamp}
                      </span>

                      {item.actionPage && (
                        <button
                          onClick={() => onNavigate(item.actionPage!)}
                          className="text-cyan-400 hover:underline font-semibold flex items-center gap-0.5"
                        >
                          View Details <ArrowRight className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Action Buttons */}
                <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-start pt-2 sm:pt-0 border-t sm:border-0 border-[#1E293B] w-full sm:w-auto justify-end">
                  {!item.read && (
                    <button
                      onClick={() => handleMarkRead(item.id)}
                      className="px-3 py-1.5 rounded-lg bg-[#0D1728] text-slate-300 hover:text-cyan-400 border border-[#1E293B] hover:border-cyan-500/40 text-xs font-semibold flex items-center gap-1 transition-colors"
                      title="Mark as Read"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Mark Read</span>
                    </button>
                  )}

                  <button
                    onClick={() => handleDelete(item.id)}
                    className="p-1.5 rounded-lg bg-[#0D1728] text-slate-400 hover:text-red-400 border border-[#1E293B] hover:border-red-500/40 transition-colors"
                    title="Delete Alert"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
