import "dotenv/config";
import express from "express";
import restaurantRoutes from "./routes/restaurantRoutes.js";
import photoRoutes from "./routes/photoRoutes.js";

const app = express();
const PORT = process.env.PORT ?? 3000;

app.use((_req, res, next) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");
  next();
});

app.use(express.json());

app.get("/", (_req, res) => {
  res.json({ message: "API is running" });
});

app.use("/api/restaurants", restaurantRoutes);
app.use("/api/photos", photoRoutes);

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});
