import { Router, type Request, type Response } from "express";

const router = Router();

router.get("/", async (req: Request, res: Response) => {
  try {
    const name = String(req.query.name ?? "");
    const maxWidthPx = Number(req.query.maxWidthPx ?? 800);

    if (!name.startsWith("places/")) {
      return res.status(400).json({ error: "Ogiltigt foto-namn" });
    }

    const apiKey = process.env.GOOGLE_MAPS_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "API-nyckel saknas" });
    }

    const photoUrl =
      `https://places.googleapis.com/v1/${name}/media` +
      `?maxWidthPx=${maxWidthPx}&key=${apiKey}`;

    const response = await fetch(photoUrl);

    if (!response.ok) {
      const error = await response.text();
      console.error("Google Places photo error:", error);
      return res.status(502).json({ error: "Kunde inte hämta foto" });
    }

    const contentType = response.headers.get("content-type") ?? "image/jpeg";
    const buffer = Buffer.from(await response.arrayBuffer());

    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "public, max-age=86400");
    return res.send(buffer);
  } catch (error) {
    console.error(error);
    return res.status(500).json({ error: "Kunde inte hämta foto" });
  }
});

export default router;
