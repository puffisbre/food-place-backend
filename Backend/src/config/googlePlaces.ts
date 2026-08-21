const GOOGLE_NEARBY_URL =
  "https://places.googleapis.com/v1/places:searchNearby";
const GOOGLE_TEXT_URL =
  "https://places.googleapis.com/v1/places:searchText";

const FIELD_MASK = [
  "places.id",
  "places.displayName",
  "places.location",
  "places.formattedAddress",
  "places.rating",
  "places.userRatingCount",
  "places.websiteUri",
  "places.photos",
].join(",");

type NearbyRestaurantsParams = {
  lat: number;
  lng: number;
  radius: number;
};

type TextSearchParams = {
  query: string;
  lat: number;
  lng: number;
  radius: number;
};

type PlaceLocation = {
  latitude?: number;
  longitude?: number;
};

type PlaceResult = {
  location?: PlaceLocation;
  [key: string]: unknown;
};

function getApiKey() {
  const apiKey = process.env.GOOGLE_MAPS_API_KEY;
  if (!apiKey) {
    throw new Error("GOOGLE_MAPS_API_KEY saknas i environment variables");
  }
  return apiKey;
}

function toRadians(degrees: number) {
  return (degrees * Math.PI) / 180;
}

/** Avstånd i meter mellan två koordinater */
function distanceMeters(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
) {
  const earthRadius = 6371000;
  const dLat = toRadians(lat2 - lat1);
  const dLng = toRadians(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLng / 2) ** 2;

  return 2 * earthRadius * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function filterByRadius(
  places: PlaceResult[],
  lat: number,
  lng: number,
  radius: number,
) {
  return places.filter((place) => {
    const placeLat = place.location?.latitude;
    const placeLng = place.location?.longitude;
    if (placeLat == null || placeLng == null) return false;

    return distanceMeters(lat, lng, placeLat, placeLng) <= radius;
  });
}

/** Text Search locationRestriction stödjer rektangel, inte cirkel */
function radiusToRectangle(lat: number, lng: number, radiusMeters: number) {
  const latDelta = radiusMeters / 111_320;
  const lngDelta =
    radiusMeters / (111_320 * Math.cos(toRadians(lat)) || 1);

  return {
    low: {
      latitude: lat - latDelta,
      longitude: lng - lngDelta,
    },
    high: {
      latitude: lat + latDelta,
      longitude: lng + lngDelta,
    },
  };
}

async function parsePlacesResponse(response: Response) {
  if (!response.ok) {
    const error = await response.text();
    console.error("Google Places API error:", error);
    throw new Error("Google Places API request failed");
  }

  const data = await response.json();
  return (data.places || []) as PlaceResult[];
}

async function findNearbyRestaurants({
  lat,
  lng,
  radius,
}: NearbyRestaurantsParams) {
  const response = await fetch(GOOGLE_NEARBY_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": getApiKey(),
      "X-Goog-FieldMask": FIELD_MASK,
    },
    body: JSON.stringify({
      includedTypes: ["restaurant"],
      maxResultCount: 20,
      rankPreference: "DISTANCE",
      locationRestriction: {
        circle: {
          center: {
            latitude: lat,
            longitude: lng,
          },
          radius,
        },
      },
    }),
  });

  const places = await parsePlacesResponse(response);
  return filterByRadius(places, lat, lng, radius);
}

async function findRestaurantsByText({
  query,
  lat,
  lng,
  radius,
}: TextSearchParams) {
  const response = await fetch(GOOGLE_TEXT_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": getApiKey(),
      "X-Goog-FieldMask": FIELD_MASK,
    },
    body: JSON.stringify({
      textQuery: query,
      includedType: "restaurant",
      maxResultCount: 20,
      // Hård gräns (rektangel) — filtreras sedan till cirkel
      locationRestriction: {
        rectangle: radiusToRectangle(lat, lng, radius),
      },
    }),
  });

  const places = await parsePlacesResponse(response);
  return filterByRadius(places, lat, lng, radius);
}

export { findNearbyRestaurants, findRestaurantsByText };
