export const SEARCH_STATUSES = { IDLE: "idle", LOADING: "loading", DONE: "done", FAILED: "failed" };

const MAX_RESULTS = 5;
// extra room for dropped duplicates
const PHOTON_LIMIT = 15;
const US_BOUNDS = "-179.2,18.8,-66.9,71.4";

const fetchJson = async (url) => {
  const res = await fetch(url, { headers: { "Accept-Language": "en" } });
  if (!res.ok) throw new Error(`Location request failed: ${res.status}`);
  return res.json();
};

// e.g. 1022 in "1022 US 31 S"
const getHouseNumber = (query) => query.match(/^\s*(\d+[a-z]?)\s+\S/i)?.[1]?.toLowerCase() ?? "";

const fromPhoton = ({ properties: place, geometry }) => {
  const address = [place.housenumber, place.street].filter(Boolean).join(" ");
  const region = [place.state, place.postcode].filter(Boolean).join(" ");
  const [west, north, east, south] = place.extent ?? [];
  const [lng, lat] = geometry.coordinates;

  return {
    name: [...new Set([place.name, address, place.city, region].filter(Boolean))].join(", "),
    label: place.name || address || place.city || region,
    houseNumber: place.housenumber?.toLowerCase() ?? "",
    bounds: place.extent ? { south, north, west, east } : null,
    lat,
    lng,
  };
};

const fromNominatim = ({ display_name: name, type, boundingbox, lat, lon }) => {
  const parts = name.split(", ");
  const numberIndex = type === "postcode" ? -1 : parts.slice(0, 2).findIndex((part) => /^\d+[a-z]?$/i.test(part));
  const [south, north, west, east] = (boundingbox ?? []).map(Number);

  return {
    name,
    // a house number needs its street
    label: numberIndex === 0 ? parts.slice(0, 2).join(" ") : parts[0],
    houseNumber: parts[numberIndex]?.toLowerCase() ?? "",
    bounds: boundingbox ? { south, north, west, east } : null,
    lat: parseFloat(lat),
    lng: parseFloat(lon),
  };
};

// reads addresses as people write them
const searchPhoton = async (query) => {
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=${PHOTON_LIMIT}&lang=en&bbox=${US_BOUNDS}`;
  const { features } = await fetchJson(url);
  return features.filter((item) => item.properties.countrycode === "US").map(fromPhoton);
};

const searchNominatim = async (query) => {
  const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(query)}&format=json&limit=5&countrycodes=us`;
  return (await fetchJson(url)).map(fromNominatim);
};

// throws when both searches fail
export const searchLocation = async (query) => {
  if (!query.trim()) return [];

  const houseNumber = getHouseNumber(query);
  const isExact = (place) => !houseNumber || place.houseNumber === houseNumber;

  const main = await searchPhoton(query).catch(() => null);
  const needsBackup = !main?.some(isExact);
  const backup = needsBackup ? await searchNominatim(query).catch(() => null) : [];
  if (!main && !backup) throw new Error("Location search failed");

  const places = [...(main ?? []), ...(backup ?? [])];
  const exact = places.filter(isExact);

  // long roads repeat per segment
  const unique = new Map();
  (exact.length ? exact : places).forEach((place) => {
    if (!unique.has(place.name)) unique.set(place.name, { ...place, isApproximate: !exact.length });
  });
  return [...unique.values()].slice(0, MAX_RESULTS);
};

// the city and state here
export const findCityAndState = async ({ lat, lng }) => {
  const { address } = await fetchJson(
    `https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lng}&format=json&zoom=18`,
  );
  if (address?.country_code !== "us") return { state: "", city: "" };

  const city = address.city ?? address.town ?? address.village ?? "";
  return { state: address.state ?? "", city: city.replace(/^City of /, "") };
};
