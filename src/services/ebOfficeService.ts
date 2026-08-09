import { EBOffice } from '../types';

// Default center: Pallavaram, Chennai, Tamil Nadu
const DEFAULT_LAT = 12.9675;
const DEFAULT_LNG = 80.1491;

// Regional TANGEDCO / TNEB Electricity Board Service Offices in Pallavaram & Chennai
const RAW_EB_OFFICES = [
  {
    id: 'eb_off_pal_1',
    name: 'TANGEDCO Pallavaram Section & Revenue Office',
    address: '42 Grand Southern Trunk (GST) Road, Opposite Pallavaram Railway Station, Pallavaram',
    area: 'Pallavaram',
    city: 'Chennai',
    pincode: '600043',
    latitude: 12.9675,
    longitude: 80.1491,
    phone: '+91 44 2264 0122',
    openHours: '09:00 AM - 05:30 PM (Mon-Sat)',
    officerInCharge: 'Er. K. Murugan, Executive Engineer',
    email: 'helpdesk.pallavaram@tangedco.tn.gov.in',
    services: [
      'New Smart Meter Connection',
      'Instant Bill Payment Counter',
      'Domestic & Commercial Name Transfer',
      'Smart Meter Fault Rectification',
      'Emergency Power Line Breakdown Support'
    ]
  },
  {
    id: 'eb_off_pal_2',
    name: 'TNEB Chromepet Divisional & Executive Office',
    address: '15 Station Road, Near Chromepet Bus Stand, Chromepet',
    area: 'Chromepet',
    city: 'Chennai',
    pincode: '600044',
    latitude: 12.9516,
    longitude: 80.1408,
    phone: '+91 44 2238 5432',
    openHours: '09:30 AM - 05:00 PM (Mon-Sat)',
    officerInCharge: 'Er. S. Rajeswari, Assistant Executive Engineer',
    email: 'chromepet.div@tangedco.tn.gov.in',
    services: [
      'Tariff Slab & Load Enhancement',
      'Billing Dispute Resolution',
      'Rooftop Solar Net-Metering Sync',
      'High Voltage Line Testing Lab'
    ]
  },
  {
    id: 'eb_off_pal_3',
    name: 'TANGEDCO Airport & Meenambakkam Service Station',
    address: '88 GST Road, Adjacent to Airport Metro Station, Meenambakkam',
    area: 'Meenambakkam',
    city: 'Chennai',
    pincode: '600027',
    latitude: 12.9812,
    longitude: 80.1634,
    phone: '+91 44 2256 1890',
    openHours: '24/7 Emergency Line / Counter: 09:00 AM - 05:00 PM',
    officerInCharge: 'Er. V. Selvam, Senior Station Officer',
    email: 'airport.substation@tangedco.tn.gov.in',
    services: [
      '24x7 Airport Zone Grid Monitoring',
      'Smart Meter Gateway Pairing',
      'Rapid Outage Control',
      'Commercial HT Tariff Service'
    ]
  },
  {
    id: 'eb_off_pal_4',
    name: 'TNEB Tambaram Sub-Station & Distribution Center',
    address: '108 GST Road, Tambaram West, Near Tambaram Sanatorium',
    area: 'Tambaram',
    city: 'Chennai',
    pincode: '600045',
    latitude: 12.9249,
    longitude: 80.1000,
    phone: '+91 44 2226 7654',
    openHours: '09:00 AM - 05:30 PM (Mon-Sat)',
    officerInCharge: 'Er. M. Venkatesh, Divisional Engineer',
    email: 'tambaram.dist@tangedco.tn.gov.in',
    services: [
      'New High Tension Connection',
      'Agriculture & Subsidy Verification',
      'Senior Citizen Priority Billing',
      'Transformer Maintenance Wing'
    ]
  },
  {
    id: 'eb_off_4',
    name: 'TNEB Guindy Industrial Estate Section Office',
    address: '88 SIDCO Industrial Estate, Near Guindy Metro Station',
    area: 'Guindy',
    city: 'Chennai',
    pincode: '600032',
    latitude: 13.0067,
    longitude: 80.2020,
    phone: '+91 44 2250 9876',
    openHours: '24/7 Emergency Line / Counter: 09:00 AM - 05:00 PM',
    officerInCharge: 'Er. M. Vikram, CTO / Executive Officer',
    email: 'guindy.smartgrid@tangedco.tn.gov.in',
    services: [
      '24x7 Power Line Outage Control',
      'Smart Meter Gateway Pairing',
      'Industrial Power Load Inspection',
      'Transformer Maintenance'
    ]
  },
  {
    id: 'eb_off_3',
    name: 'TANGEDCO Velachery Smart Meter & Distribution Office',
    address: '45 Bypass Road, Opposite Vijaya Nagar Bus Stand, Velachery',
    area: 'Velachery',
    city: 'Chennai',
    pincode: '600042',
    latitude: 12.9759,
    longitude: 80.2206,
    phone: '+91 44 2243 8765',
    openHours: '09:00 AM - 06:00 PM (Mon-Sat)',
    officerInCharge: 'Er. K. Ananth, Divisional Officer',
    email: 'velachery.consumer@tangedco.tn.gov.in',
    services: [
      'Fast-track Commercial Connection',
      'Senior Citizen Priority Billing',
      'EV Charging Point Tariff Approval',
      'High Tension (HT) Line Clearance'
    ]
  },
  {
    id: 'eb_off_1',
    name: 'TANGEDCO Anna Nagar Division & Section Office',
    address: '2nd Avenue, Block AB, Anna Nagar West, Near Roundtana',
    area: 'Anna Nagar',
    city: 'Chennai',
    pincode: '600040',
    latitude: 13.0850,
    longitude: 80.2101,
    phone: '+91 44 2621 1234',
    openHours: '09:00 AM - 05:30 PM (Mon-Sat)',
    officerInCharge: 'Er. R. Shanmugam, Executive Engineer',
    email: 'helpdesk.annanagar@tangedco.tn.gov.in',
    services: [
      'New Smart Meter Connection',
      'Bill Payment Counter',
      'Name Transfer & Load Enhancement',
      'Smart Meter Fault Rectification',
      'Emergency Breakdown Support'
    ]
  }
];

// Haversine formula to calculate distance in km
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

// Check if office is open right now
function checkIfOpenNow(): boolean {
  const now = new Date();
  const day = now.getDay(); // 0 = Sun
  if (day === 0) return false; // Closed Sunday
  const hour = now.getHours();
  return hour >= 9 && hour < 17;
}

export function getNearbyEBOffices(
  userLat: number = DEFAULT_LAT,
  userLng: number = DEFAULT_LNG,
  searchQuery: string = '',
  maxDistanceKm: number = 0 // 0 = all
): EBOffice[] {
  const isOpen = checkIfOpenNow();

  const offices: EBOffice[] = RAW_EB_OFFICES.map((off) => {
    const dist = calculateDistanceKm(userLat, userLng, off.latitude, off.longitude);
    const gMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${off.latitude},${off.longitude}&destination_place_id=${encodeURIComponent(off.name)}`;

    return {
      ...off,
      distanceKm: dist,
      isOpenNow: isOpen,
      googleMapsUrl: gMapsUrl
    };
  });

  // Filter by distance if specified
  let filtered = offices;
  if (maxDistanceKm > 0) {
    filtered = filtered.filter((o) => o.distanceKm <= maxDistanceKm);
  }

  // Filter by search query
  if (searchQuery.trim()) {
    const query = searchQuery.toLowerCase().trim();
    filtered = filtered.filter(
      (o) =>
        o.name.toLowerCase().includes(query) ||
        o.area.toLowerCase().includes(query) ||
        o.address.toLowerCase().includes(query) ||
        o.city.toLowerCase().includes(query) ||
        o.pincode.includes(query)
    );
  }

  // Sort by distance ascending
  filtered.sort((a, b) => a.distanceKm - b.distanceKm);

  return filtered;
}
