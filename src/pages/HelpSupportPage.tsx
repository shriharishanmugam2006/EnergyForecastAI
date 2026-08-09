import React, { useState } from 'react';
import {
  HelpCircle,
  ChevronDown,
  ChevronUp,
  MessageSquare,
  Send,
  CheckCircle2,
  LifeBuoy,
  Zap,
  ShieldCheck,
  AlertOctagon,
  Star,
  Paperclip,
  Info,
  Cpu,
  Flame
} from 'lucide-react';

import { UserProfile } from '../types';

interface HelpSupportPageProps {
  user?: UserProfile | null;
}

export const HelpSupportPage: React.FC<HelpSupportPageProps> = ({ user }) => {
  // Navigation active tab inside Help Center
  const [activeTab, setActiveTab] = useState<'faq' | 'contact' | 'report' | 'feedback' | 'about'>('faq');

  // FAQ Accordion state
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  // Contact Support Form State
  const [contactName, setContactName] = useState(user?.name || '');
  const [contactEmail, setContactEmail] = useState(user?.email || '');

  React.useEffect(() => {
    if (user?.name && !contactName) setContactName(user.name);
    if (user?.email && !contactEmail) setContactEmail(user.email);
  }, [user]);
  const [contactSubject, setContactSubject] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSubmitted, setContactSubmitted] = useState(false);

  // Report Problem Form State
  const [problemType, setProblemType] = useState('Smart Meter Sync Issue');
  const [problemDesc, setProblemDesc] = useState('');
  const [problemAttachmentName, setProblemAttachmentName] = useState<string | null>(null);
  const [reportSubmitted, setReportSubmitted] = useState(false);

  // Feedback Form State
  const [starRating, setStarRating] = useState<number>(5);
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  // FAQ List
  const faqs = [
    {
      q: 'What is ENERGYFORECAST AI?',
      a: 'ENERGYFORECAST AI is an intelligent smart energy management platform powered by Google Gemini AI. It monitors real-time smart meter readings, predicts future hourly consumption curves, detects appliance energy anomalies, and helps households optimize electricity bills.'
    },
    {
      q: 'How is my energy consumption calculated?',
      a: 'Energy consumption is retrieved directly from your connected smart meter optical gateway in kilowatt-hours (kWh). Hourly readings track active loads, voltage fluctuations, and peak tariff time windows.'
    },
    {
      q: 'How does the energy forecast work?',
      a: 'Our deep neural model analyzes historic consumption load curves, weather forecasts, day-of-week occupancy patterns, and individual appliance power signatures to project tomorrow\'s hourly kWh load with high accuracy.'
    },
    {
      q: 'How is my electricity bill estimated?',
      a: 'Bill estimation combines your month-to-date actual usage with forecasted remaining daily usage using tier-based electricity board tariffs and slab rates, giving you an exact projected monthly total.'
    },
    {
      q: 'How does anomaly detection work?',
      a: 'Anomaly detection continuously scans your live load profile against baseline appliance signatures. If an unexpected power surge occurs (such as a malfunctioning HVAC or running water pump), an alert is triggered instantly.'
    },
    {
      q: 'How can I reduce my energy consumption?',
      a: 'Navigate to the "AI Energy Insights" tab for personalized efficiency tips. Common high-impact actions include setting thermostats to 24°C, shifting laundry to off-peak hours (10:00 PM - 6:00 AM), and replacing old appliances.'
    },
    {
      q: 'How do I find a nearby EB office?',
      a: 'Click on "Nearby EB Offices" in the navigation menu. Enable device location or search by city or pincode to view nearby electricity board stations, opening hours, contact numbers, and turn-by-turn map directions.'
    }
  ];

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim() || !contactSubject.trim() || !contactMessage.trim()) return;
    setContactSubmitted(true);
    setTimeout(() => {
      setContactSubmitted(false);
      setContactSubject('');
      setContactMessage('');
    }, 4000);
  };

  const handleReportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!problemDesc.trim()) return;
    setReportSubmitted(true);
    setTimeout(() => {
      setReportSubmitted(false);
      setProblemDesc('');
      setProblemAttachmentName(null);
    }, 4000);
  };

  const handleFeedbackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feedbackText.trim()) return;
    setFeedbackSubmitted(true);
    setTimeout(() => {
      setFeedbackSubmitted(false);
      setFeedbackText('');
    }, 4000);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setProblemAttachmentName(e.target.files[0].name);
    }
  };

  return (
    <div className="space-y-6 pb-12">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-black text-white flex items-center gap-2">
          <HelpCircle className="w-6 h-6 text-cyan-400" />
          Help & Support Center
        </h1>
        <p className="text-xs text-slate-400 mt-0.5">
          We're here to help you manage your energy better.
        </p>
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="flex flex-wrap items-center gap-2 bg-[#0D1728] p-1.5 rounded-2xl border border-[#1E293B]">
        {[
          { id: 'faq', label: 'Frequently Asked Questions', icon: LifeBuoy },
          { id: 'contact', label: 'Contact Support', icon: MessageSquare },
          { id: 'report', label: 'Report a Problem', icon: AlertOctagon },
          { id: 'feedback', label: 'Send Feedback', icon: Star },
          { id: 'about', label: 'About App', icon: Info }
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              activeTab === tab.id
                ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/30'
                : 'text-slate-400 hover:text-white hover:bg-[#121D30]'
            }`}
          >
            <tab.icon className="w-3.5 h-3.5" />
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* SECTION 1: FREQUENTLY ASKED QUESTIONS */}
      {activeTab === 'faq' && (
        <div className="glass-card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-white flex items-center gap-2">
              <LifeBuoy className="w-5 h-5 text-cyan-400" />
              Frequently Asked Questions
            </h2>
            <span className="text-xs text-slate-400 font-mono">
              {faqs.length} Answers Available
            </span>
          </div>

          <div className="space-y-3">
            {faqs.map((faq, idx) => (
              <div
                key={idx}
                className="bg-[#0D1728] border border-[#1E293B] rounded-xl overflow-hidden transition-colors"
              >
                <button
                  onClick={() => setOpenFaq(openFaq === idx ? null : idx)}
                  className="w-full p-4 text-left font-bold text-xs text-white flex items-center justify-between gap-4 hover:bg-[#121D30] transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-cyan-500/10 text-cyan-400 flex items-center justify-center text-[10px] shrink-0 font-mono">
                      Q{idx + 1}
                    </span>
                    <span>{faq.q}</span>
                  </span>
                  {openFaq === idx ? (
                    <ChevronUp className="w-4 h-4 text-cyan-400 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                  )}
                </button>

                {openFaq === idx && (
                  <div className="px-4 pb-4 text-xs text-slate-300 leading-relaxed border-t border-[#1E293B] pt-3 bg-[#0a1220]">
                    {faq.a}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SECTION 2: CONTACT SUPPORT */}
      {activeTab === 'contact' && (
        <div className="glass-card p-6 space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <MessageSquare className="w-5 h-5 text-cyan-400" />
            Contact Customer Support
          </h2>
          <p className="text-xs text-slate-400">
            Send a direct query to our energy support engineers. Response guaranteed within 2 hours.
          </p>

          {contactSubmitted ? (
            <div className="p-8 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
              <h3 className="text-base font-bold text-emerald-300">Support Request Received!</h3>
              <p className="text-xs text-slate-300 max-w-md mx-auto">
                Ticket ID <strong className="text-cyan-400 font-mono">#EB-TICKET-{Math.floor(10000 + Math.random() * 90000)}</strong>. A confirmation email has been dispatched to <strong>{contactEmail}</strong>.
              </p>
            </div>
          ) : (
            <form onSubmit={handleContactSubmit} className="space-y-4 text-xs pt-2">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Your Full Name</label>
                  <input
                    type="text"
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    required
                    className="w-full bg-[#0D1728] border border-[#1E293B] rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-300 mb-1">Your Email Address</label>
                  <input
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    required
                    className="w-full bg-[#0D1728] border border-[#1E293B] rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Subject</label>
                <input
                  type="text"
                  value={contactSubject}
                  onChange={(e) => setContactSubject(e.target.value)}
                  placeholder="e.g. High tariff bill query or Smart Meter sync assistance"
                  required
                  className="w-full bg-[#0D1728] border border-[#1E293B] rounded-xl px-4 py-2.5 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Detailed Message</label>
                <textarea
                  rows={4}
                  value={contactMessage}
                  onChange={(e) => setContactMessage(e.target.value)}
                  placeholder="Explain your inquiry or issue in detail..."
                  required
                  className="w-full bg-[#0D1728] border border-[#1E293B] rounded-xl p-3 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <button
                type="submit"
                className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold rounded-xl shadow-lg shadow-blue-500/20 flex items-center gap-2"
              >
                <span>Send Message</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          )}
        </div>
      )}

      {/* SECTION 3: REPORT A PROBLEM */}
      {activeTab === 'report' && (
        <div className="glass-card p-6 space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <AlertOctagon className="w-5 h-5 text-amber-400" />
            Report a Technical Problem or Bug
          </h2>
          <p className="text-xs text-slate-400">
            Encountered an issue? Submit a diagnostic report directly to our technical team.
          </p>

          {reportSubmitted ? (
            <div className="p-8 bg-amber-500/10 border border-amber-500/30 rounded-2xl text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-amber-400 mx-auto" />
              <h3 className="text-base font-bold text-amber-300">Problem Report Logged!</h3>
              <p className="text-xs text-slate-300 max-w-md mx-auto">
                Diagnostic ID <strong className="text-amber-400 font-mono">#BUG-{Math.floor(1000 + Math.random() * 9000)}</strong>. Our engineering team has received your telemetry log.
              </p>
            </div>
          ) : (
            <form onSubmit={handleReportSubmit} className="space-y-4 text-xs pt-2">
              <div>
                <label className="block font-semibold text-slate-300 mb-1">Problem Category</label>
                <select
                  value={problemType}
                  onChange={(e) => setProblemType(e.target.value)}
                  className="w-full bg-[#0D1728] border border-[#1E293B] rounded-xl px-4 py-2.5 text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="Smart Meter Sync Issue">Smart Meter Optical Gateway Disconnection</option>
                  <option value="Forecast Discrepancy">AI Forecast Consumption Variance</option>
                  <option value="Billing Calculation Error">Budget & Billing Tariff Mismatch</option>
                  <option value="App UI/Bug">User Interface or Navigation Bug</option>
                  <option value="Other">Other System Issue</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Problem Description</label>
                <textarea
                  rows={4}
                  value={problemDesc}
                  onChange={(e) => setProblemDesc(e.target.value)}
                  placeholder="Describe what happened, step to reproduce, or unexpected behavior..."
                  required
                  className="w-full bg-[#0D1728] border border-[#1E293B] rounded-xl p-3 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Optional Screenshot or Log File</label>
                <div className="flex items-center gap-3">
                  <label className="px-4 py-2 bg-[#0D1728] hover:bg-[#121D30] border border-[#1E293B] rounded-xl cursor-pointer text-cyan-400 font-bold flex items-center gap-2">
                    <Paperclip className="w-3.5 h-3.5" />
                    <span>Attach Screenshot / File</span>
                    <input type="file" accept="image/*,.log,.pdf" onChange={handleFileChange} className="hidden" />
                  </label>
                  {problemAttachmentName && (
                    <span className="text-slate-300 font-mono text-[11px] truncate max-w-xs">
                      Attached: {problemAttachmentName}
                    </span>
                  )}
                </div>
              </div>

              <button
                type="submit"
                className="px-6 py-2.5 bg-gradient-to-r from-amber-600 to-orange-500 hover:from-amber-500 hover:to-orange-400 text-white font-bold rounded-xl shadow-lg shadow-amber-500/20 flex items-center gap-2"
              >
                <span>Submit Technical Report</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          )}
        </div>
      )}

      {/* SECTION 4: SEND FEEDBACK */}
      {activeTab === 'feedback' && (
        <div className="glass-card p-6 space-y-4">
          <h2 className="text-base font-bold text-white flex items-center gap-2">
            <Star className="w-5 h-5 text-yellow-400" />
            Send App Feedback & Rating
          </h2>
          <p className="text-xs text-slate-400">
            How is your experience with ENERGYFORECAST AI? Your feedback helps us improve prediction algorithms.
          </p>

          {feedbackSubmitted ? (
            <div className="p-8 bg-cyan-500/10 border border-cyan-500/30 rounded-2xl text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-cyan-400 mx-auto" />
              <h3 className="text-base font-bold text-cyan-300">Thank You for Your Feedback!</h3>
              <p className="text-xs text-slate-300 max-w-md mx-auto">
                We appreciate your rating of <strong>{starRating} Stars</strong>. Your insights guide our product roadmap.
              </p>
            </div>
          ) : (
            <form onSubmit={handleFeedbackSubmit} className="space-y-4 text-xs pt-2">
              <div>
                <label className="block font-semibold text-slate-300 mb-2">Overall Rating</label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setStarRating(star)}
                      className={`p-2 rounded-xl transition-all ${
                        star <= starRating ? 'text-yellow-400 scale-110' : 'text-slate-600 hover:text-slate-400'
                      }`}
                    >
                      <Star className={`w-6 h-6 ${star <= starRating ? 'fill-yellow-400' : ''}`} />
                    </button>
                  ))}
                  <span className="text-xs font-extrabold text-cyan-400 ml-2">
                    {starRating} of 5 Stars
                  </span>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-300 mb-1">Your Feedback & Suggestions</label>
                <textarea
                  rows={4}
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Share what features you love or how we can improve your energy forecasting experience..."
                  required
                  className="w-full bg-[#0D1728] border border-[#1E293B] rounded-xl p-3 text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <button
                type="submit"
                className="px-6 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-500 text-white font-bold rounded-xl shadow-lg shadow-blue-500/20 flex items-center gap-2"
              >
                <span>Submit Feedback</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          )}
        </div>
      )}

      {/* SECTION 5: ABOUT APPLICATION */}
      {activeTab === 'about' && (
        <div className="glass-card p-6 space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-[#1E293B]">
            <div className="p-3 bg-[#121D30] border border-[#1E293B] rounded-2xl text-cyan-400">
              <Zap className="w-7 h-7 text-yellow-400 fill-yellow-400/20" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white flex items-center gap-2">
                <span>ENERGYFORECAST</span>
                <span className="text-cyan-400">AI</span>
              </h2>
              <p className="text-xs text-slate-400">
                AI-Powered Smart Energy Management Platform
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 bg-[#0D1728] border border-[#1E293B] rounded-xl space-y-1">
              <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center gap-1">
                <Cpu className="w-3.5 h-3.5 text-cyan-400" />
                Software Version
              </span>
              <p className="text-sm font-bold text-white">v2.4.0 Commercial</p>
            </div>

            <div className="p-4 bg-[#0D1728] border border-[#1E293B] rounded-xl space-y-1">
              <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                AI Intelligence Engine
              </span>
              <p className="text-sm font-bold text-emerald-400">Google Gemini AI</p>
            </div>

            <div className="p-4 bg-[#0D1728] border border-[#1E293B] rounded-xl space-y-1">
              <span className="text-[10px] text-slate-400 uppercase font-bold flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-yellow-400" />
                Build Release
              </span>
              <p className="text-sm font-bold text-white">August 2026 Production</p>
            </div>
          </div>

          <div className="space-y-3 text-xs text-slate-300 leading-relaxed bg-[#0D1728] p-5 rounded-2xl border border-[#1E293B]">
            <h3 className="font-bold text-white text-sm">Purpose & Vision</h3>
            <p>
              ENERGYFORECAST AI empowers modern residential consumers and businesses with AI-driven energy intelligence. By combining real-time optical smart meter data, predictive load forecasting, and automated tariff optimization, ENERGYFORECAST AI enables users to eliminate energy waste, prevent unexpected bill spikes, and support grid sustainability.
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
