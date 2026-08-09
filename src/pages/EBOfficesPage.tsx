import React, { useState, useEffect } from 'react';
import {
  MapPin,
  Search,
  Phone,
  Navigation,
  Clock,
  Compass,
  CheckCircle,
  XCircle,
  X,
  ExternalLink,
  Building2,
  List,
  Map as MapIcon,
  Filter
} from 'lucide-react';
import { EBOffice } from '../types';
import { getNearbyEBOffices } from '../services/ebOfficeService';

export const EBOfficesPage: React.FC = () => {
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [locationStatus, setLocationStatus] = useState<'idle' | 'locating' | 'granted' | 'denied'>('idle');
  
  const [searchQuery, setSearchQuery] = useState('');
  const [maxDistance, setMaxDistance] = useState<number>(0); // 0 = all
  const [selectedOffice, setSelectedOffice] = useState<EBOffice | null>(null);

  // Load offices
  const offices = getNearbyEBOffices(
    userCoords?.lat,
    userCoords?.lng,
    searchQuery,
    maxDistance
  );

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus('denied');
      return;
    }
    setLocationStatus('locating');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude
        });
        setLocationStatus('granted');
      },
      () => {
        setLocationStatus('denied');
      },
      { timeout: 8000 }
    );
  };

  useEffect(() => {
    // Auto request location on load if available
    requestLocation();
  }, []);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-white flex items-center gap-2">
            <MapPin className="w-6 h-6 text-cyan-400" />
            Nearby EB / Electricity Service Offices
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Find electricity service offices near you for billing, meter connections, & grid support
          </p>
        </div>

        {/* View Toggle */}
        <div className="flex items-center gap-1 bg-[#0D1728] p-1 border border-[#1E293B] rounded-xl self-start sm:self-auto">
          <button
            onClick={() => setViewMode('list')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              viewMode === 'list' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            <List className="w-3.5 h-3.5" />
            <span>List View</span>
          </button>
          <button
            onClick={() => setViewMode('map')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
              viewMode === 'map' ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            <MapIcon className="w-3.5 h-3.5" />
            <span>Map View</span>
          </button>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="glass-card p-4 space-y-3">
        <div className="flex flex-col md:flex-row gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by Area, City, Pincode, or Office Name..."
              className="w-full pl-10 pr-4 py-2 bg-[#0D1728] border border-[#1E293B] rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Location status / detect button */}
          <button
            onClick={requestLocation}
            disabled={locationStatus === 'locating'}
            className="px-4 py-2 bg-[#0D1728] hover:bg-[#17263F] border border-[#1E293B] rounded-xl text-xs font-semibold text-cyan-400 flex items-center justify-center gap-2 transition-colors shrink-0"
          >
            <Compass className={`w-4 h-4 ${locationStatus === 'locating' ? 'animate-spin' : ''}`} />
            <span>
              {locationStatus === 'locating'
                ? 'Detecting Location...'
                : locationStatus === 'granted'
                ? 'Location Active'
                : 'Detect My Location'}
            </span>
          </button>
        </div>

        {/* Distance Filter Pills & Quick Area Chips */}
        <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
          <span className="text-slate-400 font-medium shrink-0 flex items-center gap-1">
            <Filter className="w-3 h-3 text-slate-500" />
            Distance:
          </span>
          {[
            { label: 'All', val: 0 },
            { label: '1 km', val: 1 },
            { label: '5 km', val: 5 },
            { label: '10 km', val: 10 },
            { label: '25 km', val: 25 }
          ].map((d) => (
            <button
              key={d.val}
              onClick={() => setMaxDistance(d.val)}
              className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all shrink-0 ${
                maxDistance === d.val
                  ? 'bg-cyan-500/20 text-cyan-400 border border-cyan-500/40'
                  : 'bg-[#0D1728] text-slate-400 border border-[#1E293B] hover:text-white'
              }`}
            >
              {d.label}
            </button>
          ))}

          <span className="text-slate-500 mx-1">|</span>

          <span className="text-slate-400 font-medium shrink-0">Popular Areas:</span>
          {['Pallavaram', 'Chromepet', 'Tambaram', 'Meenambakkam', 'Guindy', 'Velachery'].map((area) => (
            <button
              key={area}
              onClick={() => setSearchQuery(searchQuery === area ? '' : area)}
              className={`px-3 py-1 rounded-full text-[11px] font-bold transition-all shrink-0 ${
                searchQuery.toLowerCase() === area.toLowerCase()
                  ? 'bg-blue-600 text-white border border-blue-400'
                  : 'bg-[#0D1728] text-slate-300 border border-[#1E293B] hover:text-white hover:border-slate-500'
              }`}
            >
              📍 {area}
            </button>
          ))}
        </div>
      </div>

      {/* MAP VIEW MODE */}
      {viewMode === 'map' && (
        <div className="glass-card p-4 space-y-4">
          <div className="relative w-full h-96 bg-[#0B1526] rounded-xl border border-[#1E293B] overflow-hidden flex items-center justify-center">
            {/* Custom Interactive Dark Map Vector Canvas */}
            <div className="absolute inset-0 bg-[radial-gradient(#1E293B_1px,transparent_1px)] [background-size:16px_16px] opacity-40" />

            {/* Simulated Road Lines */}
            <svg className="absolute inset-0 w-full h-full opacity-20 stroke-cyan-500" strokeWidth="2">
              <line x1="10%" y1="20%" x2="90%" y2="80%" strokeDasharray="6 4" />
              <line x1="20%" y1="80%" x2="80%" y2="10%" strokeDasharray="6 4" />
              <circle cx="50%" cy="50%" r="120" fill="none" stroke="#3B82F6" strokeDasharray="4 4" />
            </svg>

            {/* User Center Pin */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-20 flex flex-col items-center">
              <div className="w-5 h-5 rounded-full bg-blue-500 border-2 border-white shadow-lg animate-ping absolute" />
              <div className="w-5 h-5 rounded-full bg-blue-500 border-2 border-white shadow-lg relative flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-white" />
              </div>
              <span className="text-[10px] font-extrabold text-blue-300 bg-[#0D1728]/90 px-2 py-0.5 rounded border border-[#1E293B] mt-1 shadow">
                Your Location
              </span>
            </div>

            {/* Office Pins */}
            {offices.map((off, idx) => {
              // Scatter pins deterministically around map
              const offsets = [
                { top: '25%', left: '30%' },
                { top: '35%', left: '72%' },
                { top: '68%', left: '28%' },
                { top: '75%', left: '68%' },
                { top: '20%', left: '60%' }
              ];
              const pos = offsets[idx % offsets.length];

              return (
                <div
                  key={off.id}
                  style={pos}
                  onClick={() => setSelectedOffice(off)}
                  className="absolute z-30 transform -translate-x-1/2 -translate-y-1/2 cursor-pointer group"
                >
                  <div className="p-2 bg-[#121D30] border border-cyan-500/60 rounded-xl shadow-xl text-cyan-400 group-hover:scale-125 transition-transform flex items-center gap-1">
                    <Building2 className="w-4 h-4" />
                    <span className="text-[10px] font-bold text-white max-w-[80px] truncate hidden sm:inline">
                      {off.name.split(' ')[0]}
                    </span>
                  </div>
                </div>
              );
            })}

            <div className="absolute bottom-3 right-3 bg-[#0D1728]/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-[#1E293B] text-[10px] text-slate-300">
              Chennai TANGEDCO Map • Click any pin to inspect details
            </div>
          </div>
        </div>
      )}

      {/* LIST VIEW MODE */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {offices.length === 0 ? (
          <div className="col-span-full glass-card p-12 text-center text-slate-400">
            <Building2 className="w-10 h-10 text-slate-500 mx-auto mb-2" />
            <p className="text-sm font-bold text-white">No EB offices found</p>
            <p className="text-xs">Try broadening your distance filter or search query.</p>
          </div>
        ) : (
          offices.map((off) => (
            <div
              key={off.id}
              className="glass-card p-5 flex flex-col justify-between space-y-4 hover:border-cyan-500/40 transition-all group"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-sm font-bold text-white group-hover:text-cyan-300 transition-colors">
                    {off.name}
                  </h3>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-500/20 text-cyan-300 border border-blue-500/30 shrink-0">
                    {off.distanceKm} km
                  </span>
                </div>

                <p className="text-xs text-slate-300">{off.address}</p>

                <div className="flex items-center gap-2 text-[11px] pt-1">
                  {off.isOpenNow ? (
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <CheckCircle className="w-3.5 h-3.5" /> Open Now
                    </span>
                  ) : (
                    <span className="text-amber-400 font-bold flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5" /> Closed
                    </span>
                  )}
                  <span className="text-slate-500">• {off.openHours}</span>
                </div>
              </div>

              <div className="pt-3 border-t border-[#1E293B] flex items-center justify-between gap-2 text-xs">
                <a
                  href={off.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-[#0D1728] hover:bg-[#17263F] border border-[#1E293B] rounded-lg text-cyan-400 font-semibold flex items-center gap-1.5"
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Directions</span>
                </a>

                <a
                  href={`tel:${off.phone}`}
                  className="px-3 py-1.5 bg-[#0D1728] hover:bg-[#17263F] border border-[#1E293B] rounded-lg text-emerald-400 font-semibold flex items-center gap-1.5"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call</span>
                </a>

                <button
                  onClick={() => setSelectedOffice(off)}
                  className="px-3 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg font-bold"
                >
                  Details
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {/* OFFICE DETAILS MODAL */}
      {selectedOffice && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-[#121D30] border border-[#1E293B] rounded-2xl max-w-xl w-full p-6 space-y-5 shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setSelectedOffice(null)}
              className="absolute top-4 right-4 p-2 rounded-xl bg-[#0D1728] text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-start gap-3">
              <div className="p-3 bg-blue-500/20 border border-blue-500/30 rounded-2xl text-cyan-400">
                <Building2 className="w-7 h-7" />
              </div>
              <div>
                <h2 className="text-lg font-black text-white">{selectedOffice.name}</h2>
                <p className="text-xs text-slate-400 mt-0.5">{selectedOffice.address}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 bg-[#0D1728] border border-[#1E293B] rounded-xl space-y-1">
                <span className="text-slate-400 font-medium">Distance:</span>
                <p className="font-bold text-white text-sm">{selectedOffice.distanceKm} km away</p>
              </div>
              <div className="p-3 bg-[#0D1728] border border-[#1E293B] rounded-xl space-y-1">
                <span className="text-slate-400 font-medium">Operating Hours:</span>
                <p className="font-bold text-white text-xs">{selectedOffice.openHours}</p>
              </div>
            </div>

            {selectedOffice.officerInCharge && (
              <div className="p-3 bg-[#0D1728] border border-[#1E293B] rounded-xl text-xs space-y-1">
                <span className="text-slate-400 font-medium">Nodal Officer in Charge:</span>
                <p className="font-bold text-cyan-300">{selectedOffice.officerInCharge}</p>
                {selectedOffice.email && (
                  <p className="text-slate-400 text-[11px]">{selectedOffice.email}</p>
                )}
              </div>
            )}

            <div className="space-y-2">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Available On-site Services</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {selectedOffice.services.map((srv, idx) => (
                  <div key={idx} className="p-2.5 bg-[#0D1728] border border-[#1E293B] rounded-xl text-xs text-slate-200 flex items-center gap-2">
                    <CheckCircle className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{srv}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 flex items-center justify-between gap-3">
              <a
                href={`tel:${selectedOffice.phone}`}
                className="flex-1 py-2.5 bg-[#0D1728] hover:bg-[#17263F] border border-[#1E293B] rounded-xl text-xs font-bold text-emerald-400 flex items-center justify-center gap-2"
              >
                <Phone className="w-4 h-4" />
                <span>Call {selectedOffice.phone}</span>
              </a>

              <a
                href={selectedOffice.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-2.5 bg-gradient-to-r from-blue-600 to-cyan-500 hover:from-blue-500 hover:to-cyan-400 text-white font-bold rounded-xl text-xs flex items-center justify-center gap-2"
              >
                <Navigation className="w-4 h-4" />
                <span>Get Directions</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
