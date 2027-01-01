// Pincode coordinate lookup for Bhayandar, Mira Road & nearby areas
const PINCODE_COORDS: Record<string, { lat: number; lng: number; area: string }> = {
  '401107': { lat: 19.2813, lng: 72.8685, area: 'Mira Road East' },
  '401101': { lat: 19.3012, lng: 72.8511, area: 'Bhayandar West' },
  '401105': { lat: 19.3105, lng: 72.8602, area: 'Bhayandar East' },
  '401104': { lat: 19.2775, lng: 72.8562, area: 'Mira Road West / Kashimira' },
  '400068': { lat: 19.2575, lng: 72.8594, area: 'Dahisar East' },
  '401208': { lat: 19.3519, lng: 72.8468, area: 'Naigaon East' },
};

export function getCoordsForPincode(pincode: string): { lat: number; lng: number; area: string } {
  const clean = (pincode || '').trim();
  if (PINCODE_COORDS[clean]) {
    return PINCODE_COORDS[clean];
  }
  const num = parseInt(clean.slice(-3), 10) || 107;
  const latOffset = ((num % 20) - 10) * 0.002;
  const lngOffset = (((num * 3) % 20) - 10) * 0.002;
  return {
    lat: 19.291 + latOffset,
    lng: 72.860 + lngOffset,
    area: `Zone ${clean}`,
  };
}

export function calculateDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const dist = R * c;
  return Math.max(0.5, Math.round(dist * 10) / 10);
}

export const SERVICEABLE_PINCODES = Object.entries(PINCODE_COORDS).map(([pincode, info]) => ({
  pincode,
  area: info.area,
  lat: info.lat,
  lng: info.lng,
}));
