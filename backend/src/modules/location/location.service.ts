import tzlookup from "tz-lookup";
import { z } from "zod";
import { prisma } from "../../config/prisma.js";
import type { UserLocation } from "../../generated/prisma/client.js";
import { AppError, badRequest } from "../../utils/errors.js";

export const isTimezone = (tz: string) => {
  try {
    new Intl.DateTimeFormat("en", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

const lat = z.number().min(-90).max(90);
const lon = z.number().min(-180).max(180);
const text = (max: number) => z.string().trim().max(max).nullable().optional();

export const saveLocationBody = z.discriminatedUnion("mode", [
  // Automatic: only coordinates come from the device; city and time zone are resolved here.
  z.object({ mode: z.literal("AUTO"), latitude: lat, longitude: lon }),
  z.object({
    mode: z.literal("MANUAL"),
    latitude: lat,
    longitude: lon,
    city: z.string().trim().min(1).max(120),
    region: text(120),
    country: text(120),
    countryCode: z.string().trim().length(2).toUpperCase().nullable().optional(),
    timezone: z.string().max(64).refine(isTimezone, "Invalid timezone").optional(),
  }),
]);
export const searchQuery = z.object({
  q: z.string().trim().min(2).max(80),
  countryCode: z.string().trim().length(2).toUpperCase().optional(),
  lang: z.string().trim().min(2).max(5).default("en"),
});
export const reverseQuery = z.object({ lat: z.coerce.number().pipe(lat), lon: z.coerce.number().pipe(lon), lang: z.string().trim().min(2).max(5).default("en") });
export const countriesQuery = z.object({ lang: z.string().trim().min(2).max(5).default("en") });

export const publicLocation = (l: UserLocation) => ({
  mode: l.mode,
  latitude: Number(l.latitude),
  longitude: Number(l.longitude),
  city: l.city,
  region: l.region,
  country: l.country,
  countryCode: l.countryCode,
  timezone: l.timezone,
  updatedAt: l.updatedAt.toISOString(),
});

export interface Place {
  name: string;
  region: string | null;
  country: string | null;
  countryCode: string | null;
  latitude: number;
  longitude: number;
  timezone: string;
}

/** Time zone for coordinates, resolved offline from a bundled boundary dataset. */
export function timezoneFor(latitude: number, longitude: number): string {
  try {
    return tzlookup(latitude, longitude);
  } catch {
    throw badRequest("LOCATION_INVALID", "Could not determine a time zone for these coordinates");
  }
}

const UA = "DeenTrackerBackend/1.0";
async function getJson(url: string, headers: Record<string, string> = {}): Promise<unknown> {
  try {
    const res = await fetch(url, { headers: { "User-Agent": UA, Accept: "application/json", ...headers }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(String(res.status));
    return await res.json();
  } catch {
    throw new AppError(502, "GEOCODER_UNAVAILABLE", "Location lookup is temporarily unavailable");
  }
}

interface MeteoResult {
  name: string;
  latitude: number;
  longitude: number;
  timezone?: string;
  country?: string;
  country_code?: string;
  admin1?: string;
}

/** City search through Open-Meteo's geocoder (keyless, global). Results already include the IANA time zone. */
export async function searchPlaces(q: string, countryCode: string | undefined, lang: string): Promise<Place[]> {
  const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
  url.searchParams.set("name", q);
  url.searchParams.set("count", "15");
  url.searchParams.set("language", lang);
  url.searchParams.set("format", "json");
  if (countryCode) url.searchParams.set("countryCode", countryCode);
  const data = (await getJson(url.toString())) as { results?: MeteoResult[] };
  return (data.results ?? []).map((r) => ({
    name: r.name,
    region: r.admin1 ?? null,
    country: r.country ?? null,
    countryCode: r.country_code ?? null,
    latitude: r.latitude,
    longitude: r.longitude,
    timezone: r.timezone && isTimezone(r.timezone) ? r.timezone : timezoneFor(r.latitude, r.longitude),
  }));
}

/** Reverse geocoding through OpenStreetMap Nominatim. Never fails the save: without a name we keep coordinates + time zone. */
export async function reverseGeocode(latitude: number, longitude: number, lang: string): Promise<Place> {
  const timezone = timezoneFor(latitude, longitude);
  let name: string | null = null;
  let region: string | null = null;
  let country: string | null = null;
  let countryCode: string | null = null;
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=10&lat=${latitude}&lon=${longitude}&accept-language=${encodeURIComponent(lang)}`;
    const data = (await getJson(url)) as { address?: Record<string, string> };
    const a = data.address ?? {};
    name = a.city ?? a.town ?? a.village ?? a.municipality ?? a.suburb ?? a.county ?? a.state_district ?? null;
    region = a.state ?? a.region ?? null;
    country = a.country ?? null;
    countryCode = a.country_code?.toUpperCase() ?? null;
  } catch {
    /* geocoder down: fall through with coordinates only */
  }
  return { name: name ?? "", region, country, countryCode, latitude, longitude, timezone };
}

export const getLocation = async (userId: string) => {
  const l = await prisma.userLocation.findUnique({ where: { userId } });
  return l ? publicLocation(l) : null;
};

export async function saveLocation(userId: string, body: z.infer<typeof saveLocationBody>, lang: string) {
  const data =
    body.mode === "AUTO"
      ? await (async () => {
          const p = await reverseGeocode(body.latitude, body.longitude, lang);
          return { mode: "AUTO" as const, latitude: body.latitude, longitude: body.longitude, city: p.name || null, region: p.region, country: p.country, countryCode: p.countryCode, timezone: p.timezone };
        })()
      : {
          mode: "MANUAL" as const,
          latitude: body.latitude,
          longitude: body.longitude,
          city: body.city,
          region: body.region ?? null,
          country: body.country ?? null,
          countryCode: body.countryCode ?? null,
          timezone: body.timezone ?? timezoneFor(body.latitude, body.longitude),
        };
  const saved = await prisma.userLocation.upsert({ where: { userId }, update: data, create: { userId, ...data } });
  return publicLocation(saved);
}
