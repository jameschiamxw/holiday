const express = require("express");
const cors = require("cors");
const axios = require("axios");

const app = express();
app.use(cors());
app.use(express.json());

const API_KEY = process.env.GOOGLE_MAPS_API_KEY;

// KL city center coordinates and radius
const KL_CENTER = { lat: 3.1478, lng: 101.6953 };
const KL_RADIUS_METERS = 15000; // 15km covers central KL well

// GET /sync — fetches saved places near Kuala Lumpur
app.get("/sync", async (req, res) => {
  if (!API_KEY) {
    return res.status(500).json({ error: "GOOGLE_MAPS_API_KEY not set" });
  }

  try {
    const url = "https://maps.googleapis.com/maps/api/place/nearbysearch/json";
    const params = {
      location: `${KL_CENTER.lat},${KL_CENTER.lng}`,
      radius: KL_RADIUS_METERS,
      key: API_KEY,
    };

    const response = await axios.get(url, { params });
    const raw = response.data.results || [];

    // Normalize and tag each place with a category
    const places = raw.map((p) => ({
      id: p.place_id,
      name: p.name,
      addr: p.vicinity || "",
      lat: p.geometry.location.lat,
      lng: p.geometry.location.lng,
      cat: resolveCategory(p.types || []),
      rating: p.rating || null,
      day: null,
    }));

    res.json({ places, count: places.length });
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Failed to fetch from Google Maps API" });
  }
});

// Maps Google place types to your 4 categories
function resolveCategory(types) {
  if (types.some((t) => ["restaurant", "food", "cafe", "bakery", "meal_takeaway"].includes(t))) return "dining";
  if (types.some((t) => ["bar", "night_club", "liquor_store"].includes(t))) return "drinks";
  if (types.some((t) => ["shopping_mall", "store", "clothing_store", "department_store", "supermarket"].includes(t))) return "shopping";
  if (types.some((t) => ["tourist_attraction", "museum", "amusement_park", "zoo", "park", "stadium"].includes(t))) return "entertainment";
  return "entertainment"; // default fallback
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`KL Planner backend running on port ${PORT}`));
