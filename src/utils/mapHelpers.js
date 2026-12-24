import { calcPolygonAreaKm2 } from "./canvasDrawing";
import { OWNERSHIP_TYPES, RESTAURANT_TYPES } from "../configs/constants";

// openstreetmap and esri tiles

export const TILE_SIZE = 256;
export const DEFAULT_CENTER = { lat: 39.8283, lng: -98.5795 };
export const PREVIEW_ZOOM = 4;
export const FULLSCREEN_ZOOM = 5;
export const MIN_ZOOM = 3;
export const MAX_ZOOM = 19;
export const DRAG_THRESHOLD = 5;

export const LAYER_STREET = "street";
export const LAYER_SATELLITE = "satellite";

export const AREA_COLORS = [
  { name: "Orange", stroke: "#f2b233", fill: "rgba(242, 178, 51, 0.2)", badgeBg: "#fefaec", badgeText: "#c2410c" },
  { name: "Blue", stroke: "#2563eb", fill: "rgba(37, 99, 235, 0.2)", badgeBg: "#eff6ff", badgeText: "#1d4ed8" },
  { name: "Emerald", stroke: "#16a34a", fill: "rgba(22, 163, 74, 0.2)", badgeBg: "#f0fdf4", badgeText: "#15803d" },
  { name: "Purple", stroke: "#9333ea", fill: "rgba(147, 51, 234, 0.2)", badgeBg: "#faf5ff", badgeText: "#7e22ce" },
  { name: "Red", stroke: "#dc2626", fill: "rgba(220, 38, 38, 0.2)", badgeBg: "#fef2f2", badgeText: "#b91c1c" },
];

export const getTileUrl = (layer, z, x, y) => {
  if (layer === LAYER_SATELLITE) {
    return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
  }
  return `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
};

// ── Tile Math ────────────────────────────────────────────────────────────────

export const lngToPixel = (lng, zoom) =>
  ((lng + 180) / 360) * (TILE_SIZE * Math.pow(2, zoom));

export const latToPixel = (lat, zoom) => {
  const sinLat = Math.sin((lat * Math.PI) / 180);
  return (
    (0.5 - Math.log((1 + sinLat) / (1 - sinLat)) / (4 * Math.PI)) *
    (TILE_SIZE * Math.pow(2, zoom))
  );
};

export const pixelToLng = (px, zoom) =>
  (px / (TILE_SIZE * Math.pow(2, zoom))) * 360 - 180;

export const pixelToLat = (py, zoom) => {
  const n = Math.PI - (2 * Math.PI * py) / (TILE_SIZE * Math.pow(2, zoom));
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
};

export const OWNERSHIP_OPTIONS = [
  { value: OWNERSHIP_TYPES.CORPORATE, label: "Corporate" },
  { value: OWNERSHIP_TYPES.FRANCHISE, label: "Franchise" },
];

export const RESTAURANT_TYPE_OPTIONS = [
  { value: RESTAURANT_TYPES.TRADITIONAL, label: "Traditional" },
  { value: RESTAURANT_TYPES.NON_TRADITIONAL, label: "Non Traditional" },
];

// corporate black, franchise purple
export const OWNERSHIP_PIN_COLORS = {
  [OWNERSHIP_TYPES.CORPORATE]: "#1e293b",
  [OWNERSHIP_TYPES.FRANCHISE]: "#7c3aed",
};

// a pin breaking the spacing rule
export const BREACH_PIN_COLOR = "#dc2626";

// old locations count as franchise
export const pinColorOf = (franchise) =>
  OWNERSHIP_PIN_COLORS[franchise?.ownershipType] ?? OWNERSHIP_PIN_COLORS[OWNERSHIP_TYPES.FRANCHISE];

// old locations count as traditional
export const isTraditional = (franchise) => franchise?.restaurantType !== RESTAURANT_TYPES.NON_TRADITIONAL;

// what a save would actually store
export const serializeMapData = (franchises = [], areas = []) =>
  JSON.stringify({
    franchises: franchises.map((item) => ({
      id: item?._id ?? item?.id,
      name: item?.name,
      country: item?.country,
      state: item?.state,
      city: item?.city,
      ownershipType: item?.ownershipType,
      restaurantType: item?.restaurantType,
      lat: item?.lat,
      lng: item?.lng,
    })),
    areas: areas.map((item) => ({
      id: item?._id ?? item?.id,
      name: item?.name,
      distanceKm: item?.distanceKm,
      radiusKm: item?.radiusKm,
      points: item?.points,
      lat: item?.lat,
      lng: item?.lng,
    })),
  });

// the map keys records by id
export const withMapId = (records = []) => records.map((record) => ({ ...record, id: record._id }));

const EARTH_RADIUS_KM = 6371;

// distance in km between points
export const getDistanceKm = (lat1, lng1, lat2, lng2) => {
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// smooth enough to read as a circle
const CIRCLE_STEPS = 64;

// the ring a radius draws, never stored
export const circleRing = (area) => {
  if (area?.lat == null || area?.lng == null || !(area?.radiusKm > 0)) return [];

  // longitude degrees shrink towards the poles
  const latSpan = (area.radiusKm / EARTH_RADIUS_KM) * (180 / Math.PI);
  const lngSpan = latSpan / Math.max(Math.cos((area.lat * Math.PI) / 180), 0.01);

  return Array.from({ length: CIRCLE_STEPS }, (_, step) => {
    const angle = (step / CIRCLE_STEPS) * 2 * Math.PI;
    return { lat: area.lat + latSpan * Math.sin(angle), lng: area.lng + lngSpan * Math.cos(angle) };
  });
};

export const MIN_AREA_POINTS = 3;

export const isDrawnArea = (area) => area?.points?.length >= MIN_AREA_POINTS;

// drawn corners or the circle
export const getAreaOutline = (area) => (isDrawnArea(area) ? area.points : circleRing(area));

export const getAreaSizeKm2 = (area) =>
  isDrawnArea(area) ? calcPolygonAreaKm2(area.points) : circleAreaKm2(area?.radiusKm);

// which side of a line
const getTurn = (from, to, point) =>
  Math.sign((to.lng - from.lng) * (point.lat - from.lat) - (to.lat - from.lat) * (point.lng - from.lng));

const isCrossing = ([a, b], [c, d]) =>
  getTurn(a, b, c) * getTurn(a, b, d) < 0 && getTurn(c, d, a) * getTurn(c, d, b) < 0;

// a crossed shape has no inside
export const hasCrossingLines = (points, { isClosed = false } = {}) => {
  const lines = points.slice(1).map((point, index) => [points[index], point]);
  if (isClosed) lines.push([points.at(-1), points[0]]);
  return lines.some((line, index) => lines.slice(index + 1).some((other) => isCrossing(line, other)));
};

// counts the edges a ray crosses
const isPointInPolygon = (point, points) =>
  points.reduce((isInside, from, index) => {
    const to = points[(index + 1) % points.length];
    if (from.lat > point.lat === to.lat > point.lat) return isInside;

    const crossingLng = from.lng + ((point.lat - from.lat) / (to.lat - from.lat)) * (to.lng - from.lng);
    return point.lng < crossingLng ? !isInside : isInside;
  }, false);

// true distance, not the drawn ring
export const isPointInArea = (point, area) => {
  if (point?.lat != null && isDrawnArea(area)) return isPointInPolygon(point, area.points);
  if (point?.lat == null || area?.lat == null || !(area?.radiusKm > 0)) return false;
  return getDistanceKm(point.lat, point.lng, area.lat, area.lng) <= area.radiusKm;
};

// any edge of one crosses the other
const hasCrossingEdges = (outline, other) => {
  const edgesOf = (points) => points.map((point, index) => [point, points[(index + 1) % points.length]]);
  const otherEdges = edgesOf(other);
  return edgesOf(outline).some((edge) => otherEdges.some((otherEdge) => isCrossing(edge, otherEdge)));
};

// two areas share some ground
export const areAreasOverlapping = (area, other) => {
  if (!isDrawnArea(area) && !isDrawnArea(other))
    return getDistanceKm(area.lat, area.lng, other.lat, other.lng) < area.radiusKm + other.radiusKm;

  const outline = getAreaOutline(area);
  const otherOutline = getAreaOutline(other);
  return (
    outline.some((point) => isPointInArea(point, other)) ||
    otherOutline.some((point) => isPointInArea(point, area)) ||
    hasCrossingEdges(outline, otherOutline)
  );
};

// own pin is green, others red
export const LOCK_COLORS = { own: "#16a34a", taken: "#dc2626" };

// two pins this close are one place
const SAME_PLACE_KM = 0.03;

export const isSamePlace = (place, other) =>
  getDistanceKm(place.lat, place.lng, other.lat, other.lng) <= SAME_PLACE_KM;

// the ground a circle covers
export const circleAreaKm2 = (radiusKm = 0) => Math.PI * radiusKm * radiusKm;

// metres per pixel at the equator, zoom 0
const EQUATOR_METERS_PER_PIXEL = 156543.03392;

// how much room to leave around the circle
const RADIUS_VIEW_PADDING = 1.5;

// the zoom that frames a circle of this size
export const zoomForRadius = (radiusKm, lat, width, height) => {
  const pixels = Math.min(width, height);
  if (!(radiusKm > 0) || !pixels) return FULLSCREEN_ZOOM;

  // the view spans the circle plus its padding
  const spanMeters = radiusKm * 1000 * 2 * RADIUS_VIEW_PADDING;
  const metersPerPixel = spanMeters / pixels;
  const zoom = Math.log2((EQUATOR_METERS_PER_PIXEL * Math.cos((lat * Math.PI) / 180)) / metersPerPixel);

  return Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom));
};

// street level, buildings still readable
export const PLACE_MAX_ZOOM = 17;
const BOUNDS_VIEW_PADDING = 1.2;

// an address sits closer than a city
export const zoomForBounds = (bounds, width, height) => {
  if (!bounds || !width || !height) return PLACE_MAX_ZOOM;

  const spanX = Math.abs(lngToPixel(bounds.east, 0) - lngToPixel(bounds.west, 0)) * BOUNDS_VIEW_PADDING;
  const spanY = Math.abs(latToPixel(bounds.south, 0) - latToPixel(bounds.north, 0)) * BOUNDS_VIEW_PADDING;
  const zoom = Math.floor(Math.log2(Math.min(width / spanX, height / spanY)));

  return Math.max(MIN_ZOOM, Math.min(PLACE_MAX_ZOOM, zoom));
};

// the area rule this pin breaks
export const findSpacingViolation = (franchise, franchises = [], areas = []) => {
  if (!franchise || franchise.lat == null || franchise.lng == null) return null;
  // mall or airport spots are exempt
  if (!isTraditional(franchise)) return null;

  const area = areas.find((item) => item.distanceKm > 0 && isPointInArea(franchise, item));
  if (!area) return null;

  let nearest = null;

  franchises.forEach((item) => {
    if (item.id === franchise.id) return;
    if (!isTraditional(item) || !isPointInArea(item, area)) return;

    const km = getDistanceKm(franchise.lat, franchise.lng, item.lat, item.lng);
    if (!nearest || km < nearest.km) nearest = { km, item };
  });

  if (!nearest || nearest.km >= area.distanceKm) return null;

  return { area, nearest: nearest.item, distanceKm: nearest.km, requiredKm: area.distanceKm };
};

// blurred parents cover loading tiles
const MAX_PARENT_LEVELS = 8;

// every tile the view touches
const getVisibleTiles = (width, height, center, zoom) => {
  const z = Math.min(Math.round(zoom), MAX_ZOOM);
  // tiles stretch between whole zooms
  const size = TILE_SIZE * Math.pow(2, zoom - z);
  const offsetX = width / 2 - lngToPixel(center.lng, zoom);
  const offsetY = height / 2 - latToPixel(center.lat, zoom);
  const maxTile = Math.pow(2, z);
  const tiles = [];

  for (let tx = Math.floor(-offsetX / size); tx < Math.ceil((width - offsetX) / size); tx++) {
    for (let ty = Math.floor(-offsetY / size); ty < Math.ceil((height - offsetY) / size); ty++) {
      if (ty < 0 || ty >= maxTile) continue;

      // whole pixels leave no seams
      const left = Math.round(tx * size + offsetX);
      const top = Math.round(ty * size + offsetY);
      tiles.push({
        z,
        x: ((tx % maxTile) + maxTile) % maxTile,
        y: ty,
        left,
        top,
        width: Math.round((tx + 1) * size + offsetX) - left,
        height: Math.round((ty + 1) * size + offsetY) - top,
      });
    }
  }

  return tiles;
};

const getLoadedTile = (tileCache, layer, z, x, y) => {
  const image = tileCache.current.get(`${layer}/${z}/${x}/${y}`);
  return image?.complete && image.naturalWidth > 0 ? image : null;
};

const requestTile = (tileCache, layer, { z, x, y }) => {
  const key = `${layer}/${z}/${x}/${y}`;
  if (tileCache.current.has(key)) return;

  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = getTileUrl(layer, z, x, y);
  tileCache.current.set(key, img);
  img.onerror = () => tileCache.current.delete(key);
};

// warms the cache before arriving
export const preloadTiles = (width, height, center, zoom, tileCache, layer = LAYER_STREET) =>
  getVisibleTiles(width, height, center, zoom).forEach((tile) => requestTile(tileCache, layer, tile));

const drawParentTile = (ctx, tile, tileCache, layer) => {
  for (let level = 1; level <= Math.min(MAX_PARENT_LEVELS, tile.z); level++) {
    const span = Math.pow(2, level);
    const parent = getLoadedTile(
      tileCache,
      layer,
      tile.z - level,
      Math.floor(tile.x / span),
      Math.floor(tile.y / span),
    );
    if (!parent) continue;

    const crop = TILE_SIZE / span;
    const cropX = (tile.x % span) * crop;
    const cropY = (tile.y % span) * crop;
    ctx.drawImage(parent, cropX, cropY, crop, crop, tile.left, tile.top, tile.width, tile.height);
    return;
  }
};

export const drawTiles = (
  ctx,
  width,
  height,
  center,
  zoom,
  tileCache,
  layer = LAYER_STREET,
  { canRequest = true } = {},
) => {
  ctx.fillStyle = layer === LAYER_SATELLITE ? "#1a1a2e" : "#e8ecf1";
  ctx.fillRect(0, 0, width, height);

  getVisibleTiles(width, height, center, zoom).forEach((tile) => {
    const image = getLoadedTile(tileCache, layer, tile.z, tile.x, tile.y);
    if (image) {
      ctx.drawImage(image, tile.left, tile.top, tile.width, tile.height);
      return;
    }

    drawParentTile(ctx, tile, tileCache, layer);
    if (canRequest) requestTile(tileCache, layer, tile);
  });
};

// the ring a breach must clear
export const drawSpacingRing = (ctx, point, radius) => {
  ctx.save();
  ctx.beginPath();
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = "rgba(220, 38, 38, 0.12)";
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.setLineDash([7, 5]);
  ctx.strokeStyle = "#dc2626";
  ctx.stroke();
  ctx.restore();
};

const PIN_LABEL_HEIGHT = 20;

const getPinLabelWidth = (ctx, label) => {
  ctx.save();
  ctx.font = "bold 11px Inter, system-ui, sans-serif";
  const width = ctx.measureText(label).width + 16;
  ctx.restore();
  return width;
};

// the white name tag under pins
const drawPinLabel = (ctx, x, top, label) => {
  const boxWidth = getPinLabelWidth(ctx, label);
  const boxHeight = PIN_LABEL_HEIGHT;

  ctx.save();
  ctx.font = "bold 11px Inter, system-ui, sans-serif";

  ctx.shadowColor = "rgba(0,0,0,0.15)";
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.roundRect(x - boxWidth / 2, top, boxWidth, boxHeight, 5);
  ctx.fill();
  ctx.lineWidth = 1;
  ctx.strokeStyle = "#cbd5e1";
  ctx.stroke();

  ctx.fillStyle = "#0f172a";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x, top + boxHeight / 2);
  ctx.restore();
};

const PLACE_PIN = { color: "#2563eb", radius: 14, height: 38, dropHeight: 70, labelGap: 8 };

// the searched address, tip on point
export const drawPlacePin = (ctx, point, label, dropProgress = 1, color = PLACE_PIN.color) => {
  const { radius, height, dropHeight } = PLACE_PIN;
  // overshoots slightly, then settles
  const rest = dropProgress - 1;
  const eased = 1 + 2.7 * rest ** 3 + 1.7 * rest ** 2;
  const tipY = point.y - dropHeight * (1 - eased);
  const headY = tipY - height + radius;

  ctx.save();
  ctx.globalAlpha = Math.min(dropProgress * 3, 1);

  // the shadow on the ground
  ctx.fillStyle = "rgba(15, 23, 42, 0.28)";
  ctx.beginPath();
  ctx.ellipse(point.x, point.y, 8 * dropProgress, 3 * dropProgress, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(point.x, headY, radius, Math.PI * 0.85, Math.PI * 0.15);
  ctx.quadraticCurveTo(point.x + radius * 0.55, headY + radius, point.x, tipY);
  ctx.quadraticCurveTo(point.x - radius * 0.55, headY + radius, point.x - radius * 0.891, headY + radius * 0.454);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(point.x, headY, 5, 0, Math.PI * 2);
  ctx.fillStyle = "#ffffff";
  ctx.fill();
  ctx.restore();

  if (label && dropProgress === 1) drawPinLabel(ctx, point.x, point.y + PLACE_PIN.labelGap, label);
};

// the pin or its label
export const isOnPlacePin = (ctx, point, pin, label = "") => {
  const offsetX = Math.abs(point.x - pin.x);
  const offsetY = point.y - pin.y;
  const { radius, height, labelGap } = PLACE_PIN;

  if (offsetY >= -height && offsetY < labelGap) return offsetX <= radius;
  return offsetY >= labelGap && offsetY <= labelGap + PIN_LABEL_HEIGHT && offsetX <= getPinLabelWidth(ctx, label) / 2;
};

const FRANCHISE_PIN = { radius: 14, labelGap: 5 };

// the round pin or its label
export const isOnFranchisePin = (ctx, point, pin, label = "") => {
  const { radius, labelGap } = FRANCHISE_PIN;
  if (Math.hypot(point.x - pin.x, point.y - pin.y) <= radius) return true;

  const belowLabelTop = point.y - pin.y - radius - labelGap;
  const isInLabelRow = belowLabelTop >= 0 && belowLabelTop <= PIN_LABEL_HEIGHT;
  return Boolean(label) && isInLabelRow && Math.abs(point.x - pin.x) <= getPinLabelWidth(ctx, label) / 2;
};

// a franchise pin with its label
export const drawFranchisePin = (ctx, point, label, { color = "#1e293b", radius = FRANCHISE_PIN.radius } = {}) => {
  ctx.save();
  ctx.shadowColor = "rgba(0,0,0,0.25)";
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;

  ctx.beginPath();
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = "#ffffff";
  ctx.stroke();

  // the storefront inside the pin
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(point.x - 6, point.y - 1);
  ctx.lineTo(point.x, point.y - 7);
  ctx.lineTo(point.x + 6, point.y - 1);
  ctx.fill();
  ctx.fillRect(point.x - 5, point.y - 1, 10, 7);
  ctx.fillStyle = color;
  ctx.fillRect(point.x - 1.5, point.y + 2, 3, 4);
  ctx.restore();

  if (label) drawPinLabel(ctx, point.x, point.y + radius + FRANCHISE_PIN.labelGap, label);
};

export const sizeCanvas = (container, ...canvases) => {
  if (!container) return;
  const { width, height } = container.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvases.forEach((c) => {
    if (!c) return;
    c.width = width * dpr;
    c.height = height * dpr;
    c.style.width = `${width}px`;
    c.style.height = `${height}px`;
    c.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
  });
};
