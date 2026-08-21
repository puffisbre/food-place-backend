import { Router, type Request, type Response } from "express";
import {
  findNearbyRestaurants,
  findRestaurantsByText,
} from "../config/googlePlaces.js";
import {
  assertWithinMonthlyLimit,
  incrementMonthlyUsage,
} from "../config/usageLimiter.js";

const router = Router();

function parseLocationQuery(req: Request) {
  const lat = Number(req.query.lat);
  const lng = Number(req.query.lng);
  const radius = Number(req.query.radius || 3000);

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return { error: "Ogiltiga koordinater" as const };
  }

  if (radius < 100 || radius > 20000) {
    return { error: "Radius måste vara mellan 100 och 20000 meter" as const };
  }

  return { lat, lng, radius };
}

router.get("/", async (req: Request, res: Response) => {
  try {
    const parsed = parseLocationQuery(req);
    if ("error" in parsed) {
      return res.status(400).json({ error: parsed.error });
    }

    await assertWithinMonthlyLimit();

    const restaurants = await findNearbyRestaurants(parsed);
    const usage = await incrementMonthlyUsage();

    res.json({ restaurants, usage });
  } catch (error) {
    if ((error as { status?: number }).status === 429) {
      return res.status(429).json({
        error: "Månadsgräns nådd. Försök igen nästa månad.",
      });
    }
    console.error(error);
    res.status(500).json({
      error: "Kunde inte hämta restauranger",
    });
  }
});

router.get("/search", async (req: Request, res: Response) => {
  try {
    const query = String(req.query.q ?? "").trim();
    if (!query) {
      return res.status(400).json({ error: "Sökord saknas" });
    }

    const parsed = parseLocationQuery(req);
    if ("error" in parsed) {
      return res.status(400).json({ error: parsed.error });
    }

    await assertWithinMonthlyLimit();

    const restaurants = await findRestaurantsByText({
      query,
      ...parsed,
    });
    const usage = await incrementMonthlyUsage();

    res.json({ restaurants, usage });
  } catch (error) {
    if ((error as { status?: number }).status === 429) {
      return res.status(429).json({
        error: "Månadsgräns nådd. Försök igen nästa månad.",
      });
    }
    console.error(error);
    res.status(500).json({
      error: "Kunde inte söka restauranger",
    });
  }
});

export default router;
