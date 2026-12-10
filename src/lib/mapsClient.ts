export interface StreetStop {
  id: string;
  name: string;
  streetNumber: string;
  address: string;
  category: string;
  verified: boolean;
  rating: number;
}

export interface StreetRouteData {
  city: string;
  streetName: string;
  lat: number;
  lng: number;
  source: "google-maps" | "arcade-fallback";
  stops: StreetStop[];
  cachedAt: number;
}

export async function fetchMapsStatus(): Promise<{ configured: boolean }> {
  try {
    const res = await fetch("/api/maps/status");
    if (!res.ok) return { configured: false };
    const data = (await res.json()) as { configured?: boolean };
    return { configured: Boolean(data.configured) };
  } catch {
    return { configured: false };
  }
}

export async function fetchStreetRoute(city: string): Promise<StreetRouteData> {
  const cleanCity = city.trim() || "Austin, TX";
  try {
    const res = await fetch(
      `/api/maps/street-route?city=${encodeURIComponent(cleanCity)}`
    );
    if (res.ok) {
      return (await res.json()) as StreetRouteData;
    }
  } catch {
    // Offline fallback below
  }

  // Pure client offline fallback if Express server is unreachable
  const cityTag = cleanCity.split(",")[0].trim().toUpperCase().slice(0, 8) || "LOCAL";
  const names = [
    "COFFEE CO",
    "DENTAL",
    "TACOS",
    "PLUMBING",
    "BAKERY",
    "AUTO CARE",
    "LAW FIRM",
    "BARBERS",
    "PIZZERIA",
    "VET CARE",
  ];
  return {
    city: cleanCity,
    streetName: "MAIN ST",
    lat: 30.2672,
    lng: -97.7431,
    source: "arcade-fallback",
    cachedAt: Date.now(),
    stops: names.map((suffix, idx) => ({
      id: `offline-${idx}`,
      name: `${cityTag} ${suffix}`.slice(0, 16),
      streetNumber: String(102 + idx * 20),
      address: `${102 + idx * 20} MAIN ST`,
      category: "Local Business",
      verified: idx % 4 !== 3,
      rating: idx % 4 !== 3 ? 4.8 : 2.5,
    })),
  };
}
