import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import {
  calcBoundingBox,
  calcCentroid,
  clearCanvas,
  drawAreaLabel,
  drawDot,
  fillPolygon,
  getCanvasPoint,
  isNearPoint,
  redrawPolygon,
  strokePolygon,
} from "../../../utils/canvasDrawing";
import {
  AREA_COLORS,
  DEFAULT_CENTER,
  zoomForRadius,
  DRAG_THRESHOLD,
  FULLSCREEN_ZOOM,
  LAYER_SATELLITE,
  LAYER_STREET,
  LOCK_COLORS,
  MAX_ZOOM,
  MIN_ZOOM,
  PLACE_MAX_ZOOM,
  TILE_SIZE,
  drawFranchisePin,
  drawPlacePin,
  drawSpacingRing,
  drawTiles,
  findSpacingViolation,
  getAreaOutline,
  getAreaSizeKm2,
  areAreasOverlapping,
  BREACH_PIN_COLOR,
  isDrawnArea,
  pinColorOf,
  isOnFranchisePin,
  isOnPlacePin,
  isSamePlace,
  latToPixel,
  lngToPixel,
  pixelToLat,
  pixelToLng,
  preloadTiles,
  serializeMapData,
  sizeCanvas,
  zoomForBounds,
} from "../../../utils/mapHelpers";
import { ArrowLeft, Check, Layers, MapPin, PenTool, Search, Store, X } from "lucide-react";
import DeleteModal from "../../modals/DeleteModal";
import MapFranchiseFormModal from "./MapFranchiseFormModal";
import MapAddAreaMenu from "./MapAddAreaMenu";
import MapAreaFormModal from "./MapAreaFormModal";
import MapDataModal from "./MapDataModal";
import MapLockFormModal from "./MapLockFormModal";
import MapDrawingStatus from "./MapDrawingStatus";
import MapSearchResults from "./MapSearchResults";
import MapPinLegend from "./MapPinLegend";
import useAreaDrawing from "./useAreaDrawing";
import useMapFlight from "./useMapFlight";
import { animate } from "../../../utils/mapFlight";
import { SEARCH_STATUSES, findCityAndState, searchLocation } from "../../../utils/placeSearch";
import { formatMiles, kmToMiles, milesToKm } from "../../../utils/distance";
import { formatDate } from "../../../utils/formatTime";
import { OWNERSHIP_TYPES, RESTAURANT_TYPES } from "../../../configs/constants";

const FRANCHISE_PIN_RADIUS = 14;
const BREACH_RING_RADIUS = FRANCHISE_PIN_RADIUS + 10;

const MODE_IDLE = "idle";
const MODE_AREA = "area";
const MODE_DRAW = "draw";
const MODE_LOCATION = "location";
const MIN_AREA_DISTANCE_MILES = 0.1;
const MIN_AREA_RADIUS_MILES = 0.1;

const PIN_DROP_MS = 450;
const AUTO_OPEN_MS = 2000;

// load every third zoom while flying
const FLIGHT_TILE_STEP = 3;

// a double click adds one corner
const SAME_POINT_PX = 4;

const EMPTY_AREA = { name: "", distance: "5", radius: "25" };

const toMilesText = (km) => (km > 0 ? String(Number(kmToMiles(km).toFixed(2))) : "");

// a circle holds at least one branch gap
const getRadiusError = (form, isDrawn) => {
  if (isDrawn) return "";
  const radius = parseFloat(form.radius);
  const distance = parseFloat(form.distance);
  if (!(radius >= MIN_AREA_RADIUS_MILES)) return `Radius must be at least ${MIN_AREA_RADIUS_MILES} mi`;
  if (radius < distance) return `Radius cannot be smaller than the distance between branches (${distance} mi)`;
  return "";
};

const getAreaErrors = (form, isDrawn) => ({
  radius: getRadiusError(form, isDrawn),
  distance:
    parseFloat(form.distance) >= MIN_AREA_DISTANCE_MILES
      ? ""
      : `Distance must be at least ${MIN_AREA_DISTANCE_MILES} mi`,
});

// a fix for each area type
const getOverlapMessage = (other, isDrawn) =>
  isDrawn
    ? `This area overlaps "${other.name}". Use Edit Area to move the points so the areas don't overlap.`
    : `This area overlaps "${other.name}". Reduce the radius so the areas don't overlap, or use Draw Area to trace its exact boundary.`;

const getSpacingMessage = ({ area, nearest, requiredKm, distanceKm }) =>
  `This location is not allowed here. ${area.name} needs at least ${formatMiles(requiredKm)} between locations, but ${nearest.name} is only ${formatMiles(distanceKm)} away.`;

// never matches a saved branch
const NEW_PLACE_ID = "new-place";

// a moved pin leaves its address
const MOVED_PIN_LABEL = "Selected location";

const LOCK_MODES = { ADD: "add", VIEW: "view", EDIT: "edit" };

// how admin locks read and save
const LOCK_PLACE_KIND = {
  emptyForm: { agentName: "", agentPhone: "", note: "" },
  toForm: (lock) => ({ agentName: lock.agentName ?? "", agentPhone: lock.agentPhone ?? "", note: lock.note ?? "" }),
  // another moderator's hold shows no names
  getLabel: (lock) => (lock.isHidden ? "Locked" : `Locked: ${lock.applicantName}`),
  getMessage: (lock) =>
    lock.isHidden
      ? "Locked for another franchisor's applicant"
      : `Locked by ${lock.lockedByName} for ${lock.applicantName} since ${formatDate(lock.createdAt)}`,
  savedHint: "Click a green pin for details, or drag one you can edit to move it",
  droppedHint: "Drag the pin to the exact place, then click it to lock",
  // only an editor opens saved pins
  opensSavedPins: false,
  renderForm: (props) => <MapLockFormModal {...props} />,
};

// opens on the chosen pin
const getOpeningView = (place) =>
  place ? { lat: place.lat, lng: place.lng, zoom: PLACE_MAX_ZOOM } : { ...DEFAULT_CENTER, zoom: FULLSCREEN_ZOOM };

const EMPTY_FRANCHISE = {
  name: "",
  country: "United States",
  state: "",
  city: "",
  ownershipType: OWNERSHIP_TYPES.FRANCHISE,
  restaurantType: RESTAURANT_TYPES.TRADITIONAL,
};

const MapTerritoryDrawing = ({
  onClose,
  onComplete,
  initialAreas = [],
  initialFranchises = [],
  canEdit = true,
  canDrawArea = true,
  canEditSavedFranchises = true,
  requireNewFranchise = false,
  heading = "Manage Franchises Details",
  lockedPlaces = [],
  focusPlace,
  onLockPlace,
  onUpdateLock,
  placeKind = LOCK_PLACE_KIND,
  opensFocusPlace = false,
}) => {
  const containerRef = useRef(null);
  const mapCanvasRef = useRef(null);
  const drawCanvasRef = useRef(null);
  const tileCache = useRef(new Map());

  const [openedAt] = useState(() => getOpeningView(focusPlace));
  const { center, zoom, isFlying, setCenter, setZoom, flyTo, jumpTo, stopFlight } = useMapFlight({
    containerRef,
    initialCenter: { lat: openedAt.lat, lng: openedAt.lng },
    initialZoom: openedAt.zoom,
  });
  const [mapLayer, setMapLayer] = useState(LAYER_STREET);

  // saved areas, franchises, active drawing
  const [completedAreas, setCompletedAreas] = useState(initialAreas);
  const [franchises, setFranchises] = useState(initialFranchises);
  const [pendingArea, setPendingArea] = useState(null);
  // the area before its shape changed
  const [reshapedArea, setReshapedArea] = useState(null);
  const [mode, setMode] = useState(MODE_IDLE);
  const [cursor, setCursor] = useState(null);
  const [hoverViolation, setHoverViolation] = useState(null);

  // holding a location for an applicant
  // a viewed place opens its details
  const [pendingLock, setPendingLock] = useState(() => (opensFocusPlace ? (focusPlace ?? null) : null));
  const [lockMode, setLockMode] = useState(() => (opensFocusPlace && focusPlace ? LOCK_MODES.VIEW : null));
  const [lockForm, setLockForm] = useState(() =>
    opensFocusPlace && focusPlace ? placeKind.toForm(focusPlace) : placeKind.emptyForm,
  );
  const [isLocking, setIsLocking] = useState(false);
  const [hoverLock, setHoverLock] = useState(null);

  const hasOwnLock = lockedPlaces.some((lock) => lock.isOwn);
  const canOpenSavedPins = Boolean(onUpdateLock) || placeKind.opensSavedPins;
  const getPlaceLabel = placeKind.getLabel;

  // an applicant's own pin allows assigning
  const findLockAt = (place) =>
    lockedPlaces.find(
      (lock) => lock._id !== place._id && (!lock.isOwn || Boolean(onUpdateLock)) && isSamePlace(place, lock),
    );

  // true when another applicant holds it
  const isTakenPlace = (place) => {
    const lock = findLockAt(place);
    if (!lock) return false;
    toast.error(`You cannot use this place. ${placeKind.getMessage(lock)}.`);
    return true;
  };

  // held places keep the branch gap
  const isTooCloseToBranch = (place) => {
    const breach = findSpacingViolation({ ...place, id: NEW_PLACE_ID }, franchises, completedAreas);
    if (!breach) return false;
    toast.error(getSpacingMessage(breach), { duration: 6000 });
    return true;
  };

  const isPickingArea = mode === MODE_AREA;
  const isDrawingArea = mode === MODE_DRAW;
  const isAddingArea = isPickingArea || isDrawingArea;
  const isReshapingArea = Boolean(reshapedArea);
  const isPlacingFranchise = mode === MODE_LOCATION;
  const canPlacePin = canEdit || Boolean(onLockPlace);
  const nextAreaName = `Area #${completedAreas.length + 1}`;

  // cancelling a reshape reopens the form
  const handleCancelArea = () => {
    drawing.reset();
    if (reshapedArea) setPendingArea(reshapedArea);
    setReshapedArea(null);
    setMode(MODE_IDLE);
    setCursor(null);
  };

  // a closed shape opens the form
  const handleFinishDrawing = (points) => {
    setPendingArea({ ...calcCentroid(points), points });
    if (!reshapedArea) setAreaForm({ ...EMPTY_AREA, name: nextAreaName });
    setReshapedArea(null);
    setMode(MODE_IDLE);
    setCursor(null);
  };

  const drawing = useAreaDrawing({
    isDrawing: isDrawingArea,
    onFinish: handleFinishDrawing,
    onCancel: handleCancelArea,
  });
  const drawnPoints = drawing.points;

  // pins too close inside an area
  const violationById = useMemo(() => {
    const breaches = new Map();

    franchises.forEach((franchise) => {
      const breach = findSpacingViolation(franchise, franchises, completedAreas);
      if (breach) breaches.set(franchise.id, breach);
    });

    return breaches;
  }, [franchises, completedAreas]);

  const hasViolation = violationById.size > 0;

  // the map as it arrived
  const [openedWith] = useState(() => serializeMapData(initialFranchises, initialAreas));
  const isDirty = serializeMapData(franchises, completedAreas) !== openedWith;

  // a fresh pin has no id
  const hasNewFranchise = franchises.some((franchise) => !franchise._id);
  const canSave = isDirty && !hasViolation && !isReshapingArea && (!requireNewFranchise || hasNewFranchise);

  // the franchise form modal
  const [pendingFranchise, setPendingFranchise] = useState(null);
  const [editingFranchiseId, setEditingFranchiseId] = useState(null);
  // keeps the saved database id
  const [editingFranchiseDbId, setEditingFranchiseDbId] = useState(null);
  const [franchiseForm, setFranchiseForm] = useState(EMPTY_FRANCHISE);
  const [isLocating, setIsLocating] = useState(false);
  const [franchiseToRemove, setFranchiseToRemove] = useState(null);
  const latestDrop = useRef(null);

  // the area form modal
  const [editingAreaId, setEditingAreaId] = useState(null);
  // keeps the saved area id
  const [editingAreaDbId, setEditingAreaDbId] = useState(null);
  const [areaForm, setAreaForm] = useState(EMPTY_AREA);
  const areaErrors = getAreaErrors(areaForm, isDrawnArea(pendingArea));

  // the shape the modal is previewing
  const previewArea = useMemo(() => {
    if (!pendingArea || isDrawnArea(pendingArea)) return pendingArea;
    return { ...pendingArea, radiusKm: milesToKm(parseFloat(areaForm.radius) || 0) };
  }, [pendingArea, areaForm.radius]);

  // the manage data modal
  const [showDataModal, setShowDataModal] = useState(false);

  // the place search state
  const searchInputRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchStatus, setSearchStatus] = useState(SEARCH_STATUSES.IDLE);
  const [showResults, setShowResults] = useState(false);
  const searchTimeout = useRef(null);
  const latestSearch = useRef("");

  // the pin on the searched address
  const [searchedPlace, setSearchedPlace] = useState(null);
  const [pinDrop, setPinDrop] = useState(0);
  const [isOverPin, setIsOverPin] = useState(false);
  const [willAutoOpen, setWillAutoOpen] = useState(false);

  const pointerDownInfo = useRef(null);

  // ── Pixel ↔ LatLng Math ───────────────────────────────────────────────────

  const latLngToCanvas = useCallback(
    (lat, lng) => {
      const mc = mapCanvasRef.current;
      if (!mc) return { x: 0, y: 0 };
      const { width, height } = mc.getBoundingClientRect();
      const cx = lngToPixel(center.lng, zoom);
      const cy = latToPixel(center.lat, zoom);
      const offsetX = width / 2 - cx;
      const offsetY = height / 2 - cy;
      return {
        x: lngToPixel(lng, zoom) + offsetX,
        y: latToPixel(lat, zoom) + offsetY,
      };
    },
    [center, zoom],
  );

  const canvasToLatLng = useCallback(
    (px, py) => {
      const mc = mapCanvasRef.current;
      if (!mc) return { lat: 0, lng: 0 };
      const { width, height } = mc.getBoundingClientRect();
      const cx = lngToPixel(center.lng, zoom);
      const cy = latToPixel(center.lat, zoom);
      const offsetX = width / 2 - cx;
      const offsetY = height / 2 - cy;
      return {
        lat: pixelToLat(py - offsetY, zoom),
        lng: pixelToLng(px - offsetX, zoom),
      };
    },
    [center, zoom],
  );

  // ── Mount & Layout ────────────────────────────────────────────────────────

  useEffect(() => {
    const doResize = () => sizeCanvas(containerRef.current, mapCanvasRef.current, drawCanvasRef.current);
    doResize();
    window.addEventListener("resize", doResize);
    return () => window.removeEventListener("resize", doResize);
  }, []);

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  // ── Canvas Paint Loop ─────────────────────────────────────────────────────

  const paintMapTiles = useCallback(() => {
    const mc = mapCanvasRef.current;
    if (!mc) return;
    const ctx = mc.getContext("2d");
    const { width, height } = mc.getBoundingClientRect();
    const canRequest = !isFlying || Math.round(zoom) % FLIGHT_TILE_STEP === 0;
    drawTiles(ctx, width, height, center, zoom, tileCache, mapLayer, { canRequest });
  }, [center, zoom, mapLayer, isFlying]);

  useEffect(() => {
    paintMapTiles();
    const id = setInterval(paintMapTiles, 200);
    return () => clearInterval(id);
  }, [paintMapTiles]);

  // the pin drops after landing
  const pinDroppedAt = searchedPlace?.droppedAt;
  useEffect(() => {
    if (!pinDroppedAt || isFlying) return;
    return animate(PIN_DROP_MS, setPinDrop);
  }, [pinDroppedAt, isFlying]);

  // redraw areas and active drawing
  useEffect(() => {
    const dc = drawCanvasRef.current;
    if (!dc) return;
    const ctx = dc.getContext("2d");
    const { width, height } = dc.getBoundingClientRect();

    clearCanvas(ctx, width, height);

    // 1. Draw all completed areas
    completedAreas.forEach((area, index) => {
      // the preview stands in for it
      if (area.id === editingAreaId) return;

      const color = AREA_COLORS[index % AREA_COLORS.length];
      const pxPoints = getAreaOutline(area).map((g) => latLngToCanvas(g.lat, g.lng));

      fillPolygon(ctx, pxPoints, { color: color.fill });
      strokePolygon(ctx, pxPoints, { color: color.stroke, width: 2.5 });

      // the label sits on the searched place
      const centroidPx = latLngToCanvas(area.lat, area.lng);
      drawDot(ctx, centroidPx, { fill: color.stroke, stroke: "#ffffff", radius: 5 });
      const displayLabel = area.distanceKm > 0 ? `${area.name} (${formatMiles(area.distanceKm)})` : area.name;
      drawAreaLabel(ctx, centroidPx, displayLabel, color.stroke);
    });

    if (searchedPlace && !isFlying && pinDrop > 0) {
      drawPlacePin(ctx, latLngToCanvas(searchedPlace.lat, searchedPlace.lng), searchedPlace.label, pinDrop);
    }

    // locations held for an applicant
    lockedPlaces.forEach((lock) => {
      // the moved pin stands in for it
      if (lock._id === pendingLock?._id) return;
      const color = lock.color ?? (lock.isOwn ? LOCK_COLORS.own : LOCK_COLORS.taken);
      drawPlacePin(ctx, latLngToCanvas(lock.lat, lock.lng), getPlaceLabel(lock), 1, color);
    });

    if (pendingLock) {
      const label = pendingLock._id ? getPlaceLabel(pendingLock) : "";
      drawPlacePin(ctx, latLngToCanvas(pendingLock.lat, pendingLock.lng), label, 1, pendingLock.color ?? LOCK_COLORS.own);
    }

    // saved franchise pins
    franchises.forEach((franchise) => {
      const point = latLngToCanvas(franchise.lat, franchise.lng);
      const breach = violationById.get(franchise.id);

      if (breach) drawSpacingRing(ctx, point, BREACH_RING_RADIUS);
      drawFranchisePin(ctx, point, franchise.name, { color: breach ? BREACH_PIN_COLOR : pinColorOf(franchise) });
    });

    // the pin follows the cursor
    if (isPlacingFranchise && cursor) {
      drawFranchisePin(ctx, cursor, "Click to drop", { color: "#ea580c", radius: 16 });
    }

    // an edited area keeps its colour
    const editingIndex = completedAreas.findIndex((area) => area.id === editingAreaId);
    const colorIndex = editingIndex === -1 ? completedAreas.length : editingIndex;
    const color = AREA_COLORS[colorIndex % AREA_COLORS.length];

    // the corners drawn so far
    if (isDrawingArea) {
      const activePx = drawnPoints.map((g) => latLngToCanvas(g.lat, g.lng));
      redrawPolygon(ctx, width, height, activePx, false, cursor, color.stroke, color.fill);
    }

    // 2. the shape the modal is previewing
    if (previewArea) {
      const previewPx = getAreaOutline(previewArea).map((g) => latLngToCanvas(g.lat, g.lng));
      const centerPx = latLngToCanvas(previewArea.lat, previewArea.lng);

      fillPolygon(ctx, previewPx, { color: color.fill });
      strokePolygon(ctx, previewPx, { color: color.stroke, width: 2.5 });
      drawDot(ctx, centerPx, { fill: color.stroke, stroke: "#ffffff", radius: 5 });
    }
  }, [
    completedAreas,
    getPlaceLabel,
    lockedPlaces,
    pendingLock,
    franchises,
    isPlacingFranchise,
    previewArea,
    cursor,
    latLngToCanvas,
    violationById,
    searchedPlace,
    isFlying,
    pinDrop,
    isDrawingArea,
    drawnPoints,
    editingAreaId,
  ]);

// scroll zoom and trackpad handlers

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let pinchAccumulator = 0;
    let mouseWheelAccumulator = 0;
    let lastZoomTime = 0;

    const onWheel = (e) => {
      e.preventDefault();
      stopFlight();

      const now = Date.now();

      // touchpad pinch to zoom
      if (e.ctrlKey) {
        pinchAccumulator += e.deltaY;
        // needs 75px and 250ms between steps
        if (Math.abs(pinchAccumulator) >= 75 && now - lastZoomTime > 250) {
          const deltaZoom = pinchAccumulator < 0 ? 1 : -1; // separating fingers = zoom in (+1), closing = zoom out (-1)
          setZoom((z) => Math.min(Math.max(z + deltaZoom, MIN_ZOOM), MAX_ZOOM));
          pinchAccumulator = 0;
          lastZoomTime = now;
        }
        return;
      }

      // mouse wheel zoom
      const isMouseWheel = e.deltaMode === 1 || (Math.abs(e.deltaY) >= 50 && e.deltaX === 0);
      if (isMouseWheel) {
        mouseWheelAccumulator += e.deltaY;
        if (Math.abs(mouseWheelAccumulator) >= 60 && now - lastZoomTime > 200) {
          const deltaZoom = mouseWheelAccumulator < 0 ? 1 : -1;
          setZoom((z) => Math.min(Math.max(z + deltaZoom, MIN_ZOOM), MAX_ZOOM));
          mouseWheelAccumulator = 0;
          lastZoomTime = now;
        }
        return;
      }

      // touchpad two finger panning
      const dx = e.deltaX * 0.25;
      const dy = e.deltaY * 0.25;
      const totalPx = TILE_SIZE * Math.pow(2, zoom);

      setCenter((prevCenter) => {
        const newLng = prevCenter.lng + (dx / totalPx) * 360;
        const oldPy = latToPixel(prevCenter.lat, zoom);
        const newLat = pixelToLat(oldPy + dy, zoom);
        return { lat: newLat, lng: newLng };
      });
    };

    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoom, setCenter, setZoom, stopFlight]);

  // dropped first, locked on click
  const dropLockPin = (place) => {
    if (isTakenPlace(place)) return;
    setPinDrop(0);
    setSearchedPlace({ ...place, label: MOVED_PIN_LABEL, droppedAt: Date.now() });
    setMode(MODE_IDLE);
    setCursor(null);
  };

  // the pin opens the lock form
  const openLockForm = (place) => {
    setMode(MODE_IDLE);
    setCursor(null);
    setIsOverPin(false);
    setHoverLock(null);
    setPendingLock(place);
    setLockMode(LOCK_MODES.ADD);
  };

  // read first, or moved by a drag
  const openSavedLock = (lock, nextMode) => {
    setHoverLock(null);
    setIsOverPin(false);
    setPendingLock(lock);
    setLockForm(placeKind.toForm(lock));
    setLockMode(nextMode);
  };

  const handleCloseLock = () => {
    // a new lock keeps what was typed
    if (pendingLock?._id) setLockForm(placeKind.emptyForm);
    setPendingLock(null);
    setLockMode(null);
  };

  // fills the address once found
  const openPlaceForm = async (place) => {
    if (isTakenPlace(place)) return;
    if (onLockPlace && isTooCloseToBranch(place)) return;
    if (onLockPlace) return openLockForm(place);

    latestDrop.current = place;
    setHoverViolation(null);
    setPendingFranchise(place);
    setEditingFranchiseId(null);
    setEditingFranchiseDbId(null);
    setFranchiseForm(EMPTY_FRANCHISE);
    setMode(MODE_IDLE);
    setCursor(null);
    setIsOverPin(false);

    setIsLocating(true);
    const found = await findCityAndState(place).catch(() => null);

    // the form moved on
    if (latestDrop.current !== place) return;
    setIsLocating(false);
    // never overwrite a typed answer
    if (found?.state) setFranchiseForm((prev) => (prev.state || prev.city ? prev : { ...prev, ...found }));
  };

  const openSearchedPlace = () => {
    setWillAutoOpen(false);
    // the pin keeps its exact address
    openPlaceForm({ lat: searchedPlace.lat, lng: searchedPlace.lng });
  };

  // a searched pin opens itself
  const handleAutoOpen = useEffectEvent(openSearchedPlace);

  useEffect(() => {
    if (!willAutoOpen || !searchedPlace || isFlying) return;
    const id = setTimeout(() => handleAutoOpen(), AUTO_OPEN_MS);
    return () => clearTimeout(id);
  }, [willAutoOpen, searchedPlace, isFlying]);

  // the user took over
  const handleCancelAutoOpen = () => setWillAutoOpen(false);

  const isPinAt = (canvas, point) => {
    if (!canPlacePin || isAddingArea || isFlying || !searchedPlace) return false;
    const pin = latLngToCanvas(searchedPlace.lat, searchedPlace.lng);
    return isOnPlacePin(canvas.getContext("2d"), point, pin, searchedPlace.label);
  };

  const findLockPinAt = (canvas, point) =>
    lockedPlaces.findLast((lock) =>
      isOnPlacePin(canvas.getContext("2d"), point, latLngToCanvas(lock.lat, lock.lng), placeKind.getLabel(lock)),
    );

  // only this applicant's pin opens
  const findOwnLockAt = (canvas, point) => {
    if (!canOpenSavedPins || isFlying || isPlacingFranchise) return null;
    const lock = findLockPinAt(canvas, point);
    return lock?.isOwn ? lock : null;
  };

  // the top pin wins overlaps
  const findFranchiseAt = (canvas, point) => {
    if (!canEdit || isAddingArea || isPlacingFranchise || isFlying) return null;
    return franchises.findLast(
      (franchise) =>
        (canEditSavedFranchises || !franchise._id) &&
        isOnFranchisePin(canvas.getContext("2d"), point, latLngToCanvas(franchise.lat, franchise.lng), franchise.name),
    );
  };

// pointer drag versus click

  const handlePointerDown = (e) => {
    if (e.button !== 0) return;
    const dc = drawCanvasRef.current;
    const point = getCanvasPoint(dc, e);
    const ownLock = findOwnLockAt(dc, point);
    const grabbedLock = ownLock?.canManage ? ownLock : null;
    const grabbed = grabbedLock ?? (isPinAt(dc, point) ? searchedPlace : null);
    const pin = grabbed && latLngToCanvas(grabbed.lat, grabbed.lng);
    // the drag survives leaving the map
    if (pin) dc.setPointerCapture(e.pointerId);

    stopFlight();
    pointerDownInfo.current = {
      x: e.clientX,
      y: e.clientY,
      centerLat: center.lat,
      centerLng: center.lng,
      grabbedLock,
      pinOffset: pin && { x: pin.x - point.x, y: pin.y - point.y },
    };
  };

  const handlePointerMove = (e) => {
    const dc = drawCanvasRef.current;
    if (!dc) return;

    const info = pointerDownInfo.current;
    if (info?.pinOffset) {
      if (Math.hypot(e.clientX - info.x, e.clientY - info.y) > DRAG_THRESHOLD) info.isDragging = true;
      if (!info.isDragging) return;

      const point = getCanvasPoint(dc, e);
      const place = canvasToLatLng(point.x + info.pinOffset.x, point.y + info.pinOffset.y);
      if (info.grabbedLock) {
        setHoverLock(null);
        setPendingLock({ ...info.grabbedLock, ...place });
        return;
      }
      setSearchedPlace((prev) => prev && { ...prev, ...place, label: MOVED_PIN_LABEL });
      return;
    }

    if (info) {
      const dx = (e.clientX - info.x) * 0.65;
      const dy = (e.clientY - info.y) * 0.65;

      if (Math.abs(dx) > DRAG_THRESHOLD || Math.abs(dy) > DRAG_THRESHOLD) {
        info.isDragging = true;
        const totalPx = TILE_SIZE * Math.pow(2, zoom);
        const newLng = info.centerLng - (dx / totalPx) * 360;
        const oldPy = latToPixel(info.centerLat, zoom);
        const newLat = pixelToLat(oldPy - dy, zoom);
        setCenter({ lat: newLat, lng: newLng });
      }
      return;
    }

    const hoverPoint = getCanvasPoint(dc, e);
    const lock = findLockPinAt(dc, hoverPoint);
    setHoverLock(lock ? { point: hoverPoint, lock } : null);
    setIsOverPin(isPinAt(dc, hoverPoint) || Boolean(findOwnLockAt(dc, hoverPoint)) || Boolean(findFranchiseAt(dc, hoverPoint)));

    if (isAddingArea || isPlacingFranchise) {
      setCursor(getCanvasPoint(dc, e));
      setHoverViolation(null);
      return;
    }

    setCursor(null);

    // the hovered ring explains itself
    const point = getCanvasPoint(dc, e);
    const hovered = franchises.find((franchise) => {
      const breach = violationById.get(franchise.id);
      if (!breach) return false;

      const pin = latLngToCanvas(franchise.lat, franchise.lng);
      return Math.hypot(point.x - pin.x, point.y - pin.y) <= BREACH_RING_RADIUS;
    });

    setHoverViolation(hovered ? { point, breach: violationById.get(hovered.id) } : null);
  };

  // the first corner closes the shape
  const handleDrawClick = (point) => {
    const corners = drawnPoints.map((corner) => latLngToCanvas(corner.lat, corner.lng));
    if (drawing.canFinish && isNearPoint(point, corners[0])) {
      drawing.finish();
      return;
    }
    if (corners.length && isNearPoint(point, corners.at(-1), SAME_POINT_PX)) return;
    drawing.addPoint(canvasToLatLng(point.x, point.y));
  };

  const handlePointerUp = (e) => {
    const info = pointerDownInfo.current;
    pointerDownInfo.current = null;

    // a moved lock is saved in the form
    if (info?.grabbedLock && info.isDragging && pendingLock) {
      if (isTakenPlace(pendingLock)) setPendingLock(null);
      else openSavedLock(pendingLock, LOCK_MODES.EDIT);
      return;
    }

    if (!info || info.isDragging) return;

    const dc = drawCanvasRef.current;
    if (!dc) return;
    const pt = getCanvasPoint(dc, e);

    if (isDrawingArea) {
      handleDrawClick(pt);
      return;
    }

    // a clicked spot centres the circle
    if (isPickingArea) {
      openAreaAt(canvasToLatLng(pt.x, pt.y));
      return;
    }

    const clickedFranchise = findFranchiseAt(dc, pt);
    if (clickedFranchise) {
      setIsOverPin(false);
      handleEditFranchise(clickedFranchise);
      return;
    }

    const clickedLock = findOwnLockAt(dc, pt);
    if (clickedLock) {
      openSavedLock(clickedLock, LOCK_MODES.VIEW);
      return;
    }

    if (isPinAt(dc, pt)) {
      openSearchedPlace();
      return;
    }

    // drop the pin where clicked
    if (!isPlacingFranchise) return;
    const place = canvasToLatLng(pt.x, pt.y);
    if (onLockPlace) dropLockPin(place);
    else openPlaceForm(place);
  };

  const handleDoubleClick = (e) => {
    e.preventDefault();
    // drawing clicks never zoom
    if (isDrawingArea) return;
    const dc = drawCanvasRef.current;
    if (!dc) return;
    const pt = getCanvasPoint(dc, e);
    const clickGeo = canvasToLatLng(pt.x, pt.y);
    setCenter(clickGeo);
    setZoom((z) => Math.min(z + 1, MAX_ZOOM));
  };

  // ── Search Handlers ───────────────────────────────────────────────────────

  // frame a circle with a little room around it
  const getRadiusView = (place, radiusKm) => {
    const box = containerRef.current?.getBoundingClientRect();
    return { lat: place.lat, lng: place.lng, zoom: zoomForRadius(radiusKm, place.lat, box?.width, box?.height) };
  };

  const getPointsView = (points) => {
    const box = containerRef.current?.getBoundingClientRect();
    const bounds = calcBoundingBox(points);
    return {
      lat: (bounds.north + bounds.south) / 2,
      lng: (bounds.east + bounds.west) / 2,
      zoom: zoomForBounds(bounds, box?.width, box?.height),
    };
  };

  const showPlace = (place, { label, bounds }) => {
    const box = containerRef.current?.getBoundingClientRect();
    const view = { ...place, zoom: zoomForBounds(bounds, box?.width, box?.height) };

    if (box) preloadTiles(box.width, box.height, place, view.zoom, tileCache, mapLayer);
    setPinDrop(0);
    setSearchedPlace({ ...place, label, droppedAt: Date.now() });
    setWillAutoOpen(canEdit && !isAddingArea);
    flyTo(view);
  };

  const handleSearchInput = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    clearTimeout(searchTimeout.current);
    latestSearch.current = val;
    if (!val.trim()) {
      setSearchResults([]);
      setSearchStatus(SEARCH_STATUSES.IDLE);
      setShowResults(false);
      setSearchedPlace(null);
      return;
    }

    setSearchStatus(SEARCH_STATUSES.LOADING);
    setShowResults(true);
    searchTimeout.current = setTimeout(async () => {
      let results = [];
      let status = SEARCH_STATUSES.DONE;
      try {
        results = await searchLocation(val);
      } catch {
        status = SEARCH_STATUSES.FAILED;
      }

      // a newer search already started
      if (latestSearch.current !== val) return;
      setSearchResults(results);
      setSearchStatus(status);
    }, 400);
  };

  const handleSelectResult = (result) => {
    const place = { lat: result.lat, lng: result.lng };
    // drop any search still running
    clearTimeout(searchTimeout.current);
    latestSearch.current = "";
    setSearchStatus(SEARCH_STATUSES.DONE);
    setSearchQuery(result.label);
    setShowResults(false);

    if (!isPickingArea) {
      showPlace(place, result);
      return;
    }
    openAreaAt(place, result.label);
  };

  // the picked place opens the area form
  const openAreaAt = (place, name) => {
    setSearchedPlace(null);
    setPendingArea(place);
    setAreaForm({ ...EMPTY_AREA, name: name || nextAreaName });
    setMode(MODE_IDLE);
    setCursor(null);
    flyTo(getRadiusView(place, milesToKm(parseFloat(EMPTY_AREA.radius))));
  };

  // ── Actions ───────────────────────────────────────────────────────────────

  const handleCloseAreaForm = () => {
    setPendingArea(null);
    setEditingAreaId(null);
    setEditingAreaDbId(null);
  };

  // a circle starts from a search
  const handleStartAreaSearch = () => {
    setMode(MODE_AREA);
    setShowResults(searchResults.length > 0);
    searchInputRef.current?.focus();
  };

  const handleStartDrawing = () => {
    drawing.reset();
    setMode(MODE_DRAW);
  };

  const handleEditShape = () => {
    setReshapedArea(pendingArea);
    drawing.start(pendingArea.points);
    setPendingArea(null);
    setCursor(null);
    setMode(MODE_DRAW);
  };

  const handleTogglePlaceMode = () => {
    setMode((prev) => (prev === MODE_LOCATION ? MODE_IDLE : MODE_LOCATION));
    setCursor(null);
  };

  const handleDeleteArea = (id) => {
    setCompletedAreas((prev) => prev.filter((a) => a.id !== id));
  };

  const handleClearAll = () => {
    setCompletedAreas([]);
    setFranchises([]);
    setPendingArea(null);
    drawing.reset();
    setMode(MODE_IDLE);
    setCursor(null);
  };

  const handleSaveAndExit = () => {
    if (!canSave) return;
    onComplete?.({ areas: completedAreas, franchises });
    onClose();
  };

  const handleConfirmSaveArea = () => {
    if (!pendingArea || areaErrors.radius || areaErrors.distance) return;

    // areas never share ground
    const overlapped = completedAreas.find(
      (item) => item.id !== editingAreaId && areAreasOverlapping(previewArea, item),
    );
    if (overlapped) {
      toast.error(getOverlapMessage(overlapped, isDrawnArea(previewArea)), { duration: 6000 });
      return;
    }

    const area = {
      ...previewArea,
      ...(editingAreaDbId && { _id: editingAreaDbId }),
      id: editingAreaId || `area-${Date.now()}`,
      name: areaForm.name.trim() || nextAreaName,
      distanceKm: milesToKm(parseFloat(areaForm.distance)),
    };

    setCompletedAreas((prev) =>
      editingAreaId ? prev.map((item) => (item.id === editingAreaId ? area : item)) : [...prev, area],
    );
    handleCloseAreaForm();
  };

  const handleLockFormChange = ({ target }) => setLockForm((prev) => ({ ...prev, [target.name]: target.value }));

  const handleConfirmLock = async (event) => {
    event.preventDefault();
    if (isTooCloseToBranch(pendingLock)) return;
    setIsLocking(true);

    try {
      const { _id, lat, lng } = pendingLock;
      const details = { ...lockForm, lat, lng };
      await (_id ? onUpdateLock(_id, details) : onLockPlace(details));
      setPendingLock(null);
      setLockMode(null);
      setSearchedPlace(null);
      setLockForm(placeKind.emptyForm);
    } catch {
      // the toast already reported it
    } finally {
      setIsLocking(false);
    }
  };

  const handleAreaFormChange = ({ target }) => {
    setAreaForm((prev) => ({ ...prev, [target.name]: target.value }));

    // the view follows the radius
    const radiusKm = target.name === "radius" ? milesToKm(parseFloat(target.value)) : 0;
    if (radiusKm > 0) jumpTo(getRadiusView(pendingArea, radiusKm));
  };

  const handleEditArea = (area) => {
    const isDrawn = isDrawnArea(area);
    setEditingAreaId(area.id);
    setEditingAreaDbId(area._id ?? null);
    setPendingArea({ lat: area.lat, lng: area.lng, ...(isDrawn && { points: area.points }) });
    setAreaForm({
      name: area.name,
      distance: toMilesText(area.distanceKm) || EMPTY_AREA.distance,
      radius: toMilesText(area.radiusKm) || EMPTY_AREA.radius,
    });
    flyTo(isDrawn ? getPointsView(area.points) : getRadiusView(area, area.radiusKm));
    setShowDataModal(false);
  };

  const handleZoomStep = (step) => {
    stopFlight();
    setZoom((prev) => Math.min(Math.max(prev + step, MIN_ZOOM), MAX_ZOOM));
  };

  const handleFranchiseFormChange = ({ target }) =>
    setFranchiseForm((prev) => ({ ...prev, [target.name]: target.value }));

  const handleCloseFranchiseForm = () => {
    latestDrop.current = null;
    setIsLocating(false);
    setPendingFranchise(null);
    setEditingFranchiseId(null);
    setEditingFranchiseDbId(null);
    setFranchiseForm(EMPTY_FRANCHISE);
  };

  const handleConfirmFranchise = (event) => {
    event.preventDefault();
    if (!pendingFranchise) return;

    const franchise = {
      ...franchiseForm,
      ...(editingFranchiseDbId && { _id: editingFranchiseDbId }),
      id: editingFranchiseId || `franchise-${Date.now()}`,
      name: franchiseForm.name.trim(),
      lat: pendingFranchise.lat,
      lng: pendingFranchise.lng,
    };

    setFranchises((prev) =>
      editingFranchiseId ? prev.map((item) => (item.id === editingFranchiseId ? franchise : item)) : [...prev, franchise],
    );

    const breach = findSpacingViolation(franchise, franchises, completedAreas);
    if (breach) toast.error(getSpacingMessage(breach), { duration: 6000 });

    // the franchise pin replaces it
    if (searchedPlace?.lat === franchise.lat && searchedPlace?.lng === franchise.lng) setSearchedPlace(null);
    handleCloseFranchiseForm();
  };

  const handleEditFranchise = (franchise) => {
    setHoverViolation(null);
    setEditingFranchiseId(franchise.id);
    setEditingFranchiseDbId(franchise._id ?? null);
    setPendingFranchise({ lat: franchise.lat, lng: franchise.lng });
    setFranchiseForm({
      name: franchise.name,
      country: franchise.country,
      state: franchise.state,
      city: franchise.city,
      ownershipType: franchise.ownershipType ?? EMPTY_FRANCHISE.ownershipType,
      restaurantType: franchise.restaurantType ?? EMPTY_FRANCHISE.restaurantType,
    });
    setShowDataModal(false);
  };

  const handleAskRemoveFranchise = (id) => setFranchiseToRemove(franchises.find((item) => item.id === id) ?? null);

  const handleConfirmRemoveFranchise = () => {
    setFranchises((prev) => prev.filter((item) => item.id !== franchiseToRemove.id));
    setFranchiseToRemove(null);
    handleCloseFranchiseForm();
  };

  return createPortal(
    <div
      onPointerDownCapture={handleCancelAutoOpen}
      onWheelCapture={handleCancelAutoOpen}
      onKeyDownCapture={handleCancelAutoOpen}
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        background: "#ffffff",
      }}
    >
      {/* ── Top Navigation Header ── */}
      <header className="relative z-20 flex flex-wrap items-center justify-between gap-2.5 border-b color-border bg-white px-3 py-2.5 sm:px-4.5 lg:flex-nowrap lg:gap-3.5">
        <div className="flex min-w-0 items-center gap-2.5">
          {/* leaves without saving */}
          {canEdit && (
            <button
              type="button"
              onClick={onClose}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border color-border bg-white px-3 py-1.5 text-xs font-semibold text-tertiary transition hover:bg-gray-50"
            >
              <ArrowLeft size={14} />
              Back
            </button>
          )}

          <MapPin size={18} className="shrink-0 text-revenue" />
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-tertiary leading-tight">{heading}</h2>
            <p className="text-[11px] text-secondary">
              {franchises.length} franchise{franchises.length !== 1 ? "s" : ""} · {completedAreas.length} area
              {completedAreas.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>

        {/* Location Search Bar */}
        <div
          className="relative order-last w-full lg:order-none lg:max-w-md lg:flex-1"
          onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setShowResults(false)}
          onKeyDown={(e) => e.key === "Escape" && setShowResults(false)}
        >
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={handleSearchInput}
              onFocus={() => searchStatus !== SEARCH_STATUSES.IDLE && setShowResults(true)}
              placeholder={
                isPickingArea ? "Search a place, or click the map..." : "Search city, state, address (e.g. Austin, TX)..."
              }
              className={`w-full h-8.5 rounded-lg border bg-white pl-9 pr-3 text-xs outline-none transition focus:border-(--color-primary) ${
                isPickingArea ? "border-(--color-primary)" : "color-border"
              }`}
            />
          </div>

          {showResults && (
            <MapSearchResults
              results={searchResults}
              status={searchStatus}
              onSelect={handleSelectResult}
              className="absolute inset-x-0 top-full z-30 mt-1.5"
            />
          )}
        </div>

        {/* Actions Toolbar */}
        <div className="flex flex-wrap items-center gap-2 lg:shrink-0 lg:flex-nowrap">

          {(franchises.length > 0 || completedAreas.length > 0) && (
            <button
              type="button"
              onClick={() => setShowDataModal(true)}
              disabled={isReshapingArea}
              className="inline-flex items-center gap-1.5 rounded-lg border color-border bg-white px-3 py-1.5 text-xs font-medium text-tertiary cursor-pointer hover:bg-gray-50 transition disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Layers size={13} className="text-primary" />
              {canEdit ? "Manage Data" : "View Data"}
            </button>
          )}

          {canEdit ? (
            <>
              {/* drop a franchise pin */}
              <button
                type="button"
                onClick={handleTogglePlaceMode}
                disabled={isReshapingArea}
                title="Click the map to drop a franchise"
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition disabled:cursor-not-allowed disabled:opacity-50 ${
                  isPlacingFranchise
                    ? "bg-orange-600 text-tertiary shadow-xs"
                    : "border color-border bg-white text-tertiary hover:bg-gray-50"
                }`}
              >
                <Store size={13} />
                {isPlacingFranchise ? "Click Map To Drop" : "Add Location"}
              </button>

              {/* draw or circle an area */}
              {canDrawArea &&
                (isAddingArea ? (
                  <button
                    type="button"
                    onClick={handleCancelArea}
                    title={isReshapingArea ? "Keep the old shape" : "Stop adding this area"}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-red-500 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition"
                  >
                    <X size={13} />
                    Cancel
                  </button>
                ) : (
                  <MapAddAreaMenu onDraw={handleStartDrawing} onSearch={handleStartAreaSearch} />
                ))}

              <button
                type="button"
                onClick={handleSaveAndExit}
                disabled={!canSave}
                title={
                  isReshapingArea
                    ? "Finish the shape before saving"
                    : hasViolation
                      ? "Move the red franchise before saving"
                      : !isDirty
                        ? "Make a change before saving"
                        : !canSave
                          ? "Add a franchise location before saving"
                          : undefined
                }
                className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-1.5 text-xs font-semibold text-white transition ${
                  canSave
                    ? "cursor-pointer bg-(--color-primary) hover:opacity-90"
                    : "cursor-not-allowed bg-gray-300"
                }`}
              >
                <Check size={14} />
                Save Data
              </button>
            </>
          ) : (
            <>
              {onLockPlace && (
                <button
                  type="button"
                  onClick={handleTogglePlaceMode}
                  title="Click the map to drop a pin"
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold text-tertiary transition ${
                    isPlacingFranchise ? "bg-orange-600 shadow-xs" : "border color-border bg-white hover:bg-gray-50"
                  }`}
                >
                  <MapPin size={13} />
                  {isPlacingFranchise ? "Click Map To Drop" : "Add Location"}
                </button>
              )}
              <button
                type="button"
                onClick={onClose}
                className="inline-flex items-center gap-1.5 rounded-lg bg-(--color-primary) text-tertiary px-4 py-1.5 text-xs font-semibold cursor-pointer hover:opacity-90 transition"
              >
                <X size={14} />
                Close
              </button>
            </>
          )}
        </div>
      </header>

      {/* ── Map Canvas Container ── */}
      <div
        ref={containerRef}
        style={{
          flex: 1,
          position: "relative",
          cursor: isAddingArea ? "crosshair" : isPlacingFranchise || isOverPin ? "pointer" : "grab",
          touchAction: "none",
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        <canvas ref={mapCanvasRef} style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }} />
        <canvas
          ref={drawCanvasRef}
          style={{ position: "absolute", inset: 0, width: "100%", height: "100%" }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={() => setHoverLock(null)}
          onDoubleClick={handleDoubleClick}
        />

        {/* why this pin blocks saving */}
        {hoverViolation && (
          <div
            className="pointer-events-none absolute z-20 max-w-[calc(100vw-2rem)] sm:max-w-xs rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white shadow-lg"
            style={{ left: hoverViolation.point.x + 16, top: hoverViolation.point.y + 16 }}
          >
            {getSpacingMessage(hoverViolation.breach)}
          </div>
        )}

        {/* who holds this place */}
        {hoverLock && !hoverViolation && (
          <div
            className={`pointer-events-none absolute z-20 max-w-xs rounded-lg px-3 py-2 text-xs font-medium text-white shadow-lg ${
              hoverLock.lock.isOwn ? "bg-emerald-600" : "bg-red-600"
            }`}
            style={{ left: hoverLock.point.x + 16, top: hoverLock.point.y + 16 }}
          >
            <p>{placeKind.getMessage(hoverLock.lock)}</p>
            {hoverLock.lock.note && (
              <p className="mt-1 line-clamp-4 wrap-break-word whitespace-pre-line">Note: {hoverLock.lock.note}</p>
            )}
          </div>
        )}

        {/* Top-left floating status */}
        <div className="absolute top-3 left-3 flex flex-col items-start gap-1.5 pointer-events-none">
          {isPickingArea && (
            <span className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 text-white px-3.5 py-1.5 text-xs font-semibold shadow-md">
              <PenTool size={13} />
              Pick a place for this area
            </span>
          )}

          {isDrawingArea && (
            <MapDrawingStatus
              pointCount={drawnPoints.length}
              hasCrossing={drawing.hasCrossing}
              canFinish={drawing.canFinish}
              onUndo={drawing.undoPoint}
              onFinish={drawing.finish}
            />
          )}

          {canOpenSavedPins && hasOwnLock && !searchedPlace && !isPlacingFranchise && (
            <span className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md">
              <MapPin size={13} />
              {placeKind.savedHint}
            </span>
          )}

          {onLockPlace && searchedPlace && !isPlacingFranchise && (
            <span className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md">
              <MapPin size={13} />
              {placeKind.droppedHint}
            </span>
          )}

          {isPlacingFranchise && (
            <span className="inline-flex items-center gap-2 rounded-lg bg-orange-600 text-tertiary px-3.5 py-1.5 text-xs font-semibold shadow-md">
              <Store size={13} />
              {onLockPlace ? "Click the map to drop a pin" : "Click the map to drop a franchise"}
            </span>
          )}

          {isPickingArea && (
            <span className="inline-flex items-center gap-2 rounded-lg bg-(--color-primary) px-3.5 py-1.5 text-xs font-semibold text-tertiary shadow-md">
              <Search size={13} />
              Search a place, or click the map, to centre this area
            </span>
          )}
        </div>

        {/* Pin colors */}
        {franchises.length > 0 && <MapPinLegend className="absolute bottom-16 left-4 z-10" />}

        {/* Map Layer Switcher: Street Map vs Satellite */}
        <div className="absolute bottom-4 left-4 flex items-center gap-1 bg-white/95 backdrop-blur-xs p-1 rounded-xl border color-border shadow-md z-10">
          <button
            type="button"
            onClick={() => setMapLayer(LAYER_STREET)}
            className={`px-3 py-1 text-xs font-semibold rounded-lg cursor-pointer transition ${
              mapLayer === LAYER_STREET
                ? "bg-(--color-primary) text-tertiary shadow-xs"
                : "text-secondary hover:text-tertiary"
            }`}
          >
            Street Map
          </button>
          <button
            type="button"
            onClick={() => setMapLayer(LAYER_SATELLITE)}
            className={`px-3 py-1 text-xs font-semibold rounded-lg cursor-pointer transition ${
              mapLayer === LAYER_SATELLITE
                ? "bg-(--color-primary) text-tertiary shadow-xs"
                : "text-secondary hover:text-tertiary"
            }`}
          >
            Satellite
          </button>
        </div>

        {/* Zoom Controls */}
        <div className="absolute bottom-4 right-4 flex flex-col gap-1">
          <button
            type="button"
            onClick={() => handleZoomStep(1)}
            className="w-9 h-9 flex items-center justify-center rounded-lg border color-border bg-white text-base font-bold text-tertiary cursor-pointer shadow-md hover:bg-gray-50 transition"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => handleZoomStep(-1)}
            className="w-9 h-9 flex items-center justify-center rounded-lg border color-border bg-white text-base font-bold text-tertiary cursor-pointer shadow-md hover:bg-gray-50 transition"
          >
            −
          </button>
        </div>
      </div>

      {/* the area details form */}
      {pendingArea && (
        <MapAreaFormModal
          form={areaForm}
          center={pendingArea}
          areaKm2={getAreaSizeKm2(previewArea)}
          isDrawn={isDrawnArea(pendingArea)}
          errors={areaErrors}
          onChange={handleAreaFormChange}
          onEditShape={handleEditShape}
          onSubmit={handleConfirmSaveArea}
          onClose={handleCloseAreaForm}
        />
      )}

      {lockMode &&
        placeKind.renderForm({
          mode: lockMode,
          place: pendingLock,
          canEdit: Boolean(pendingLock?.canManage),
          onEdit: () => setLockMode(LOCK_MODES.EDIT),
          form: lockForm,
          isSaving: isLocking,
          onChange: handleLockFormChange,
          onSubmit: handleConfirmLock,
          onClose: handleCloseLock,
        })}

      {/* the franchise details form */}
      {pendingFranchise && !franchiseToRemove && (
        <MapFranchiseFormModal
          form={franchiseForm}
          location={pendingFranchise}
          isEditing={Boolean(editingFranchiseId)}
          isLocating={isLocating}
          onChange={handleFranchiseFormChange}
          onSubmit={handleConfirmFranchise}
          onRemove={() => handleAskRemoveFranchise(editingFranchiseId)}
          onClose={handleCloseFranchiseForm}
        />
      )}

      {showDataModal && !franchiseToRemove && (
        <MapDataModal
          franchises={franchises}
          areas={completedAreas}
          canEdit={canEdit}
          canEditAreas={canDrawArea}
          canEditSavedFranchises={canEditSavedFranchises}
          onEditFranchise={handleEditFranchise}
          onDeleteFranchise={handleAskRemoveFranchise}
          onEditArea={handleEditArea}
          onDeleteArea={handleDeleteArea}
          onClearAll={handleClearAll}
          onClose={() => setShowDataModal(false)}
        />
      )}

      {/* stands in for the open form */}
      <DeleteModal
        isOpen={Boolean(franchiseToRemove)}
        onClose={() => setFranchiseToRemove(null)}
        onConfirm={handleConfirmRemoveFranchise}
        heading="Remove Location"
        text={`Are you sure you want to remove ${franchiseToRemove?.name} from the map?`}
        className="z-10001"
      />
    </div>,
    document.body,
  );
};

export default MapTerritoryDrawing;
