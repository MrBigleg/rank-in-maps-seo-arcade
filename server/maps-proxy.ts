import express, { type Request, type Response, type Router } from "express";

export interface StreetStop {
  id: string;
  name: string;
  streetNumber: string;
  address: string;
  category: string;
  verified: boolean;
  rating: number;
}

export interface StreetRoutePayload {
  city: string;
  streetName: string;
  lat: number;
  lng: number;
  source: "google-maps" | "arcade-fallback";
  stops: StreetStop[];
  cachedAt: number;
}

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const ROUTE_TTL_MS = 15 * 60 * 1000; // 15 min
const TILE_TTL_MS = 30 * 60 * 1000; // 30 min
const MAX_CACHE_ENTRIES = 200;
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQ = 30;

const routeCache = new Map<string, CacheEntry<StreetRoutePayload>>();
const tileCache = new Map<string, CacheEntry<Buffer>>();
const ipHits = new Map<string, number[]>();

function getMapsApiKey(): string {
  const raw = (process.env.GOOGLE_MAPS_API_KEY || "").trim();
  if (!raw || raw === "MY_GOOGLE_MAPS_API_KEY") return "";
  return raw;
}

function sanitizeCityQuery(raw: unknown): string {
  if (typeof raw !== "string") return "Austin, TX";
  const cleaned = raw
    .replace(/[\x00-\x1F\x7F<>"{}|\\^`]/g, "")
    .trim()
    .slice(0, 80);
  return cleaned || "Austin, TX";
}

function checkRateLimit(req: Request): boolean {
  const ip = String(req.ip || req.socket.remoteAddress || "local");
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const history = (ipHits.get(ip) || []).filter((ts) => ts > windowStart);
  if (history.length >= RATE_LIMIT_MAX_REQ) {
    ipHits.set(ip, history);
    return false;
  }
  history.push(now);
  ipHits.set(ip, history);
  return true;
}

function setBoundedCache<T>(
  map: Map<string, CacheEntry<T>>,
  key: string,
  value: T,
  ttlMs: number
): void {
  if (map.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = map.keys().next().value;
    if (oldestKey !== undefined) {
      map.delete(oldestKey);
    }
  }
  map.set(key, { value, expiresAt: Date.now() + ttlMs });
}

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h = Math.imul(h ^ input.charCodeAt(i), 16777619) >>> 0;
  }
  return h;
}

const FALLBACK_STREETS = [
  "CONGRESS AVE",
  "MAIN ST",
  "MARKET BLVD",
  "BROADWAY AVE",
  "MAP PACK WAY",
  "CITATIONS DR",
];

const FALLBACK_BIZ_TEMPLATES: ReadonlyArray<{
  suffix: string;
  category: string;
}> = [
  { suffix: "ROASTERS", category: "Coffee Shop" },
  { suffix: "DENTAL", category: "Dentist" },
  { suffix: "TACOS", category: "Restaurant" },
  { suffix: "PLUMBING", category: "Plumber" },
  { suffix: "BAKERY", category: "Bakery" },
  { suffix: "AUTO CARE", category: "Auto Repair" },
  { suffix: "LAW GROUP", category: "Attorney" },
  { suffix: "BARBERS", category: "Barber Shop" },
  { suffix: "PIZZERIA", category: "Pizza" },
  { suffix: "VET CLINIC", category: "Veterinarian" },
  { suffix: "LOCKSMITH", category: "Locksmith" },
  { suffix: "FLORIST", category: "Florist" },
];

function buildFallbackRoute(city: string): StreetRoutePayload {
  const seed = hashString(city.toLowerCase());
  const cityPrefix = city
    .split(",")[0]
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9 ]/g, "")
    .slice(0, 10) || "LOCAL";
  const streetName = FALLBACK_STREETS[seed % FALLBACK_STREETS.length];

  const stops: StreetStop[] = [];
  for (let i = 0; i < 10; i++) {
    const tpl = FALLBACK_BIZ_TEMPLATES[(seed + i) % FALLBACK_BIZ_TEMPLATES.length];
    const streetNum = String(104 + i * 22);
    // 7 of 10 are verified subscribers needing Clean NAP citations; 3 are unverified spam boxes
    const verified = ((seed + i * 3) % 10) >= 3;
    stops.push({
      id: `sim-${i + 1}`,
      name: `${cityPrefix.slice(0, 6)} ${tpl.suffix}`.slice(0, 16),
      streetNumber: streetNum,
      address: `${streetNum} ${streetName}`,
      category: tpl.category,
      verified,
      rating: verified ? Number((4.5 + ((seed + i) % 5) * 0.1).toFixed(1)) : 2.3,
    });
  }

  return {
    city,
    streetName,
    lat: 30.2672,
    lng: -97.7431,
    source: "arcade-fallback",
    stops,
    cachedAt: Date.now(),
  };
}

function extractStreetName(address: string): string {
  const firstSegment = address.split(",")[0]?.trim() || "";
  const withoutNumber = firstSegment.replace(/^\d+[A-Z]?\s+/i, "").trim();
  return (withoutNumber || "MAIN ST").toUpperCase().slice(0, 22);
}

function extractStreetNumber(address: string, fallbackIndex: number): string {
  const match = address.trim().match(/^(\d+[A-Z]?)\s+/i);
  return match ? match[1] : String(110 + fallbackIndex * 18);
}

async function fetchGoogleMapsStreetRoute(
  city: string,
  apiKey: string
): Promise<StreetRoutePayload | null> {
  try {
    // 1) Try Places API (New) Text Search first
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 6500);
    const placesRes = await fetch(
      "https://places.googleapis.com/v1/places:searchText",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask":
            "places.id,places.displayName,places.formattedAddress,places.primaryTypeDisplayName,places.rating,places.location",
        },
        body: JSON.stringify({
          textQuery: `local businesses in ${city}`,
          maxResultCount: 12,
        }),
        signal: controller.signal,
      }
    );
    clearTimeout(timeout);

    if (placesRes.ok) {
      const json = (await placesRes.json()) as {
        places?: Array<{
          id?: string;
          displayName?: { text?: string };
          formattedAddress?: string;
          primaryTypeDisplayName?: { text?: string };
          rating?: number;
          location?: { latitude?: number; longitude?: number };
        }>;
      };
      const places = Array.isArray(json.places) ? json.places : [];
      if (places.length >= 4) {
        const primary = places[0];
        const streetName = extractStreetName(primary.formattedAddress || "");
        const stops: StreetStop[] = places.slice(0, 10).map((p, idx) => {
          const addr = p.formattedAddress || `${100 + idx * 20} ${streetName}`;
          const rating = typeof p.rating === "number" ? p.rating : 4.6;
          // Higher-rated local businesses are Verified NAP subscribers; occasional low-rated/unverified boxes act as non-subscribers
          const verified = idx % 4 !== 3;
          return {
            id: p.id || `gmp-${idx}`,
            name: (p.displayName?.text || `LOCAL SHOP ${idx + 1}`)
              .toUpperCase()
              .slice(0, 16),
            streetNumber: extractStreetNumber(addr, idx),
            address: addr.split(",")[0] || addr,
            category: p.primaryTypeDisplayName?.text || "Local Business",
            verified,
            rating,
          };
        });

        return {
          city,
          streetName,
          lat: primary.location?.latitude ?? 30.2672,
          lng: primary.location?.longitude ?? -97.7431,
          source: "google-maps",
          stops,
          cachedAt: Date.now(),
        };
      }
    }

    // 2) Fallback to legacy Places TextSearch endpoint if Places API (New) isn't enabled on the key
    const legacyParams = new URLSearchParams({
      query: `local businesses in ${city}`,
      key: apiKey,
    });
    const legacyController = new AbortController();
    const legacyTimeout = setTimeout(() => legacyController.abort(), 6500);
    const legacyRes = await fetch(
      `https://maps.googleapis.com/maps/api/place/textsearch/json?${legacyParams.toString()}`,
      { signal: legacyController.signal }
    );
    clearTimeout(legacyTimeout);

    if (legacyRes.ok) {
      const legacyJson = (await legacyRes.json()) as {
        status?: string;
        results?: Array<{
          place_id?: string;
          name?: string;
          formatted_address?: string;
          types?: string[];
          rating?: number;
          geometry?: { location?: { lat?: number; lng?: number } };
        }>;
      };
      const results = Array.isArray(legacyJson.results) ? legacyJson.results : [];
      if (results.length >= 4) {
        const primary = results[0];
        const streetName = extractStreetName(primary.formatted_address || "");
        const stops: StreetStop[] = results.slice(0, 10).map((p, idx) => {
          const addr = p.formatted_address || `${100 + idx * 20} ${streetName}`;
          const verified = idx % 4 !== 3;
          return {
            id: p.place_id || `gmp-legacy-${idx}`,
            name: (p.name || `LOCAL SHOP ${idx + 1}`).toUpperCase().slice(0, 16),
            streetNumber: extractStreetNumber(addr, idx),
            address: addr.split(",")[0] || addr,
            category: (p.types?.[0] || "local_business").replace(/_/g, " "),
            verified,
            rating: typeof p.rating === "number" ? p.rating : 4.6,
          };
        });

        return {
          city,
          streetName,
          lat: primary.geometry?.location?.lat ?? 30.2672,
          lng: primary.geometry?.location?.lng ?? -97.7431,
          source: "google-maps",
          stops,
          cachedAt: Date.now(),
        };
      }
    }
  } catch (err) {
    console.warn("[maps-proxy] upstream Places lookup failed, using fallback:", (err as Error)?.message);
  }

  return null;
}

export function createMapsProxyRouter(): Router {
  const router = express.Router();

  router.get("/status", (_req: Request, res: Response) => {
    res.json({
      configured: Boolean(getMapsApiKey()),
      cachedRoutes: routeCache.size,
    });
  });

  router.get("/street-route", async (req: Request, res: Response) => {
    if (!checkRateLimit(req)) {
      res.status(429).json({ error: "Rate limit exceeded. Try again shortly." });
      return;
    }

    const city = sanitizeCityQuery(req.query.city);
    const cacheKey = city.toLowerCase();
    const cached = routeCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.json(cached.value);
      return;
    }

    const apiKey = getMapsApiKey();
    let payload: StreetRoutePayload | null = null;
    if (apiKey) {
      payload = await fetchGoogleMapsStreetRoute(city, apiKey);
    }

    if (!payload) {
      payload = buildFallbackRoute(city);
    }

    setBoundedCache(routeCache, cacheKey, payload, ROUTE_TTL_MS);
    res.json(payload);
  });

  router.get("/static-tile", async (req: Request, res: Response) => {
    if (!checkRateLimit(req)) {
      res.status(429).json({ error: "Rate limit exceeded" });
      return;
    }

    const apiKey = getMapsApiKey();
    if (!apiKey) {
      res.status(503).json({ error: "GOOGLE_MAPS_API_KEY not configured" });
      return;
    }

    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    const zoom = Math.max(12, Math.min(18, Math.round(Number(req.query.zoom) || 15)));

    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -85 || lat > 85 || lng < -180 || lng > 180) {
      res.status(400).json({ error: "Invalid coordinates" });
      return;
    }

    const tileKey = `${lat.toFixed(4)},${lng.toFixed(4)},${zoom}`;
    const cached = tileCache.get(tileKey);
    if (cached && cached.expiresAt > Date.now()) {
      res.setHeader("Content-Type", "image/png");
      res.setHeader("Cache-Control", "public, max-age=1800");
      res.send(cached.value);
      return;
    }

    try {
      const params = new URLSearchParams({
        center: `${lat.toFixed(5)},${lng.toFixed(5)}`,
        zoom: String(zoom),
        size: "480x360",
        scale: "1",
        maptype: "roadmap",
        key: apiKey,
      });
      // Classic dark-navy + teal arcade map styling
      params.append("style", "element:geometry|color:0x0a162e");
      params.append("style", "feature:road|element:geometry|color:0x14b8a6");
      params.append("style", "feature:water|element:geometry|color:0x050b18");
      params.append("style", "element:labels.text.fill|color:0xfbbf24");
      params.append("style", "element:labels.text.stroke|color:0x050b18");

      const upstream = await fetch(
        `https://maps.googleapis.com/maps/api/staticmap?${params.toString()}`
      );
      if (!upstream.ok) {
        res.status(502).json({ error: "Upstream Static Maps error" });
        return;
      }
      const arrBuf = await upstream.arrayBuffer();
      const buf = Buffer.from(arrBuf);
      setBoundedCache(tileCache, tileKey, buf, TILE_TTL_MS);
      res.setHeader("Content-Type", "image/png");
      res.setHeader("Cache-Control", "public, max-age=1800");
      res.send(buf);
    } catch {
      res.status(502).json({ error: "Failed to fetch map tile" });
    }
  });

  return router;
}
