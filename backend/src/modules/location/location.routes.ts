import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { validate } from "../../middleware/index.js";
import { ok } from "../../utils/response.js";
import { listCountries } from "./countries.js";
import * as s from "./location.service.js";

// Geocoding is proxied to third parties, so keep per-client volume modest.
const lookupLimiter = rateLimit({ windowMs: 60_000, limit: 40, standardHeaders: "draft-7", legacyHeaders: false, message: { success: false, error: { code: "RATE_LIMITED", message: "Too many searches, slow down" } } });

export const locationRoutes = Router();
locationRoutes.get("/", async (req, res) => ok(res, await s.getLocation(req.userId!)));
locationRoutes.put("/", validate(s.saveLocationBody), async (req, res) => ok(res, await s.saveLocation(req.userId!, req.body, s.countriesQuery.parse(req.query).lang)));
locationRoutes.get("/countries", (req, res) => ok(res, listCountries(s.countriesQuery.parse(req.query).lang)));
locationRoutes.get("/search", lookupLimiter, async (req, res) => {
  const q = s.searchQuery.parse(req.query);
  ok(res, await s.searchPlaces(q.q, q.countryCode, q.lang));
});
locationRoutes.get("/reverse", lookupLimiter, async (req, res) => {
  const q = s.reverseQuery.parse(req.query);
  ok(res, await s.reverseGeocode(q.lat, q.lon, q.lang));
});
