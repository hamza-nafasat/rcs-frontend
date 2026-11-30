import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  clearCanvas,
  drawAreaLabel,
  drawDot,
  fillPolygon,
  getCanvasPoint,
  strokePolygon,
} from "../../../utils/canvasDrawing";
import {
  AREA_COLORS,
  DEFAULT_CENTER,
  circleAreaKm2,
  circleRing,
  zoomForRadius,
  DRAG_THRESHOLD,
  FULLSCREEN_ZOOM,
  LAYER_SATELLITE,
  LAYER_STREET,
  MAX_ZOOM,
  MIN_ZOOM,
  TILE_SIZE,
  drawFranchisePin,
  drawSpacingRing,
  drawTiles,
  findSpacingViolation,
  latToPixel,
  lngToPixel,
  pixelToLat,
  pixelToLng,
  searchLocation,
  serializeMapData,
  sizeCanvas,
} from "../../../utils/mapHelpers";
import { ArrowLeft, Check, Layers, MapPin, PenTool, Search, Store, X } from "lucide-react";
import MapFranchiseFormModal from "./MapFranchiseFormModal";
import MapDataModal from "./MapDataModal";
import { formatAreaSize, formatMiles, kmToMiles, milesToKm } from "../../../utils/distance";

const FRANCHISE_PIN_RADIUS = 14;
const BREACH_RING_RADIUS = FRANCHISE_PIN_RADIUS + 10;

const MODE_IDLE = "idle";
const MODE_AREA = "area";
const MODE_LOCATION = "location";
const MIN_AREA_DISTANCE_MILES = 0.1;
const MIN_AREA_RADIUS_MILES = 0.1;

// close enough to read a city and its neighbours
const AREA_ZOOM = 9;

const DEFAULT_AREA_RADIUS_MILES = "25";

// no minus or exponent
const BLOCKED_NUMBER_KEYS = ["-", "+", "e", "E"];

const EMPTY_FRANCHISE = { name: "", country: "United States", state: "", city: "" };

const MapTerritoryDrawing = ({
  onClose,
  onComplete,
  initialAreas = [],
  initialFranchises = [],
  canEdit = true,
  canDrawArea = true,
  canEditSavedFranchises = true,
  requireNewFranchise = false,
}) => {
  const containerRef = useRef(null);
  const mapCanvasRef = useRef(null);
  const drawCanvasRef = useRef(null);
  const tileCache = useRef(new Map());

  const [center, setCenter] = useState(DEFAULT_CENTER);
  const [zoom, setZoom] = useState(FULLSCREEN_ZOOM);
  const [mapLayer, setMapLayer] = useState(LAYER_STREET);

  // saved areas, franchises, active drawing
  const [completedAreas, setCompletedAreas] = useState(initialAreas);
  const [franchises, setFranchises] = useState(initialFranchises);
  const [pendingCenter, setPendingCenter] = useState(null);
  const [mode, setMode] = useState(MODE_IDLE);
  const [cursor, setCursor] = useState(null);
  const [hoverViolation, setHoverViolation] = useState(null);

  const isPickingArea = mode === MODE_AREA;
  const isPlacingFranchise = mode === MODE_LOCATION;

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
  const canSave = isDirty && !hasViolation && (!requireNewFranchise || hasNewFranchise);

  // the franchise form modal
  const [pendingFranchise, setPendingFranchise] = useState(null);
  const [editingFranchiseId, setEditingFranchiseId] = useState(null);
  // keeps the saved database id
  const [editingFranchiseDbId, setEditingFranchiseDbId] = useState(null);
  const [franchiseForm, setFranchiseForm] = useState(EMPTY_FRANCHISE);

  // Save Area Form Modal State
  const [showSaveModal, setShowSaveModal] = useState(false);
  const [editingAreaId, setEditingAreaId] = useState(null);
  // keeps the saved area id
  const [editingAreaDbId, setEditingAreaDbId] = useState(null);
  const [formAreaName, setFormAreaName] = useState("");
  const [formAreaDistance, setFormAreaDistance] = useState("5");
  const [formAreaRadius, setFormAreaRadius] = useState(DEFAULT_AREA_RADIUS_MILES);
  const isDistanceValid = parseFloat(formAreaDistance) >= MIN_AREA_DISTANCE_MILES;
  const isRadiusValid = parseFloat(formAreaRadius) >= MIN_AREA_RADIUS_MILES;

  // the circle the modal is previewing
  const previewArea = useMemo(
    () => (pendingCenter && isRadiusValid ? { ...pendingCenter, radiusKm: milesToKm(parseFloat(formAreaRadius)) } : null),
    [pendingCenter, isRadiusValid, formAreaRadius],
  );

  // the manage data modal
  const [showDataModal, setShowDataModal] = useState(false);

  // the place search state
  const searchInputRef = useRef(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [showResults, setShowResults] = useState(false);
  const searchTimeout = useRef(null);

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
    drawTiles(ctx, width, height, center, zoom, tileCache, mapLayer);
  }, [center, zoom, mapLayer]);

  useEffect(() => {
    paintMapTiles();
    const id = setInterval(paintMapTiles, 200);
    return () => clearInterval(id);
  }, [paintMapTiles]);

  // redraw areas and active drawing
  useEffect(() => {
    const dc = drawCanvasRef.current;
    if (!dc) return;
    const ctx = dc.getContext("2d");
    const { width, height } = dc.getBoundingClientRect();

    clearCanvas(ctx, width, height);

    // 1. Draw all completed areas
    completedAreas.forEach((area, index) => {
      const color = AREA_COLORS[index % AREA_COLORS.length];
      const pxPoints = circleRing(area).map((g) => latLngToCanvas(g.lat, g.lng));

      fillPolygon(ctx, pxPoints, { color: color.fill });
      strokePolygon(ctx, pxPoints, { color: color.stroke, width: 2.5 });

      // the label sits on the searched place
      const centroidPx = latLngToCanvas(area.lat, area.lng);
      drawDot(ctx, centroidPx, { fill: color.stroke, stroke: "#ffffff", radius: 5 });
      const displayLabel = area.distanceKm > 0 ? `${area.name} (${formatMiles(area.distanceKm)})` : area.name;
      drawAreaLabel(ctx, centroidPx, displayLabel, color.stroke);
    });

    // saved franchise pins
    franchises.forEach((franchise) => {
      const point = latLngToCanvas(franchise.lat, franchise.lng);
      const breach = violationById.get(franchise.id);

      if (breach) drawSpacingRing(ctx, point, BREACH_RING_RADIUS);
      drawFranchisePin(ctx, point, franchise.name, breach ? { color: "#dc2626" } : undefined);
    });

    // the pin follows the cursor
    if (isPlacingFranchise && cursor) {
      drawFranchisePin(ctx, cursor, "Click to drop", { color: "#ea580c", radius: 16 });
    }

    // 2. the circle the modal is previewing
    if (previewArea) {
      const color = AREA_COLORS[completedAreas.length % AREA_COLORS.length];
      const previewPx = circleRing(previewArea).map((g) => latLngToCanvas(g.lat, g.lng));
      const centerPx = latLngToCanvas(previewArea.lat, previewArea.lng);

      fillPolygon(ctx, previewPx, { color: color.fill });
      strokePolygon(ctx, previewPx, { color: color.stroke, width: 2.5 });
      drawDot(ctx, centerPx, { fill: color.stroke, stroke: "#ffffff", radius: 5 });
    }
  }, [completedAreas, franchises, isPlacingFranchise, previewArea, cursor, latLngToCanvas, violationById]);

// scroll zoom and trackpad handlers

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    let pinchAccumulator = 0;
    let mouseWheelAccumulator = 0;
    let lastZoomTime = 0;

    const onWheel = (e) => {
      e.preventDefault();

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
  }, [zoom]);

// pointer drag versus click

  const handlePointerDown = (e) => {
    if (e.button !== 0) return;
    pointerDownInfo.current = {
      x: e.clientX,
      y: e.clientY,
      centerLat: center.lat,
      centerLng: center.lng,
    };
  };

  const handlePointerMove = (e) => {
    const dc = drawCanvasRef.current;
    if (!dc) return;

    const info = pointerDownInfo.current;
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

    if (isPickingArea || isPlacingFranchise) {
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

  const handlePointerUp = (e) => {
    const info = pointerDownInfo.current;
    pointerDownInfo.current = null;

    if (!info || info.isDragging) return;

    const dc = drawCanvasRef.current;
    if (!dc) return;
    const pt = getCanvasPoint(dc, e);

    // drop a franchise where clicked
    if (isPlacingFranchise) {
      setPendingFranchise(canvasToLatLng(pt.x, pt.y));
      setEditingFranchiseId(null);
      setFranchiseForm(EMPTY_FRANCHISE);
      setMode(MODE_IDLE);
      setCursor(null);
      return;
    }

  };

  const handleDoubleClick = (e) => {
    e.preventDefault();
    const dc = drawCanvasRef.current;
    if (!dc) return;
    const pt = getCanvasPoint(dc, e);
    const clickGeo = canvasToLatLng(pt.x, pt.y);
    setCenter(clickGeo);
    setZoom((z) => Math.min(z + 1, MAX_ZOOM));
  };

  // ── Search Handlers ───────────────────────────────────────────────────────

  // frame a circle with a little room around it
  const fitToRadius = (place, radiusKm) => {
    setCenter(place);

    const box = containerRef.current?.getBoundingClientRect();
    setZoom(box ? zoomForRadius(radiusKm, place?.lat, box.width, box.height) : AREA_ZOOM);
  };

  const handleSearchInput = (e) => {
    const val = e.target.value;
    setSearchQuery(val);
    clearTimeout(searchTimeout.current);
    if (!val.trim()) {
      setSearchResults([]);
      setShowResults(false);
      return;
    }
    searchTimeout.current = setTimeout(async () => {
      const results = await searchLocation(val);
      setSearchResults(results);
      setShowResults(results.length > 0);
    }, 400);
  };

  const handleSelectResult = (result) => {
    const place = { lat: result.lat, lng: result.lng };
    setSearchQuery(result.name.split(",")[0]);
    setShowResults(false);

    if (!isPickingArea) {
      setCenter(place);
      setZoom(AREA_ZOOM);
      return;
    }

    // the picked place opens the area form
    setPendingCenter(place);
    setFormAreaName(result.name.split(",")[0] || `Area #${completedAreas.length + 1}`);
    setFormAreaDistance("5");
    setFormAreaRadius(DEFAULT_AREA_RADIUS_MILES);
    setShowSaveModal(true);
    setMode(MODE_IDLE);
    fitToRadius(place, milesToKm(parseFloat(DEFAULT_AREA_RADIUS_MILES)));
  };

  // ── Actions ───────────────────────────────────────────────────────────────

  const handleCloseAreaForm = () => {
    setShowSaveModal(false);
    setPendingCenter(null);
    setEditingAreaId(null);
    setEditingAreaDbId(null);
  };

  // an area starts from a searched place
  const handleToggleDrawMode = () => {
    if (isPickingArea) {
      setMode(MODE_IDLE);
      return;
    }
    setMode(MODE_AREA);
    setShowResults(searchResults.length > 0);
    searchInputRef.current?.focus();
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
    setPendingCenter(null);
    setMode(MODE_IDLE);
    setCursor(null);
  };

  const handleSaveAndExit = () => {
    if (!canSave) return;
    onComplete?.({ areas: completedAreas, franchises });
    onClose();
  };

  const handleConfirmSaveArea = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (!pendingCenter || !isDistanceValid || !isRadiusValid) return;

    const areaNumber = completedAreas.length + 1;

    const updatedArea = {
      ...(editingAreaDbId && { _id: editingAreaDbId }),
      id: editingAreaId || `area-${Date.now()}`,
      name: formAreaName.trim() || `Area #${areaNumber}`,
      distanceKm: milesToKm(parseFloat(formAreaDistance)),
      radiusKm: milesToKm(parseFloat(formAreaRadius)),
      lat: pendingCenter.lat,
      lng: pendingCenter.lng,
    };

    setCompletedAreas((prev) => {
      if (editingAreaId) {
        const exists = prev.some((a) => a.id === editingAreaId);
        if (exists) {
          return prev.map((a) => (a.id === editingAreaId ? updatedArea : a));
        }
      }
      return [...prev, updatedArea];
    });

    handleCloseAreaForm();
  };

  // the view follows the radius as it is typed
  const handleRadiusChange = (event) => {
    const miles = event.target.value;
    setFormAreaRadius(miles);

    const radiusKm = milesToKm(parseFloat(miles));
    if (pendingCenter && radiusKm > 0) fitToRadius(pendingCenter, radiusKm);
  };

  const handleEditAreaShape = (area) => {
    setEditingAreaId(area.id);
    setEditingAreaDbId(area._id ?? null);
    setCompletedAreas((prev) => prev.filter((a) => a.id !== area.id));
    setPendingCenter({ lat: area.lat, lng: area.lng });
    setFormAreaName(area.name);
    setFormAreaDistance(area.distanceKm ? String(Number(kmToMiles(area.distanceKm).toFixed(2))) : "5");
    setFormAreaRadius(area.radiusKm ? String(Number(kmToMiles(area.radiusKm).toFixed(2))) : DEFAULT_AREA_RADIUS_MILES);
    fitToRadius({ lat: area.lat, lng: area.lng }, area.radiusKm);
    setShowSaveModal(true);
    setShowDataModal(false);
  };

  const handleFranchiseFormChange = ({ target }) =>
    setFranchiseForm((prev) => ({ ...prev, [target.name]: target.value }));

  const handleCloseFranchiseForm = () => {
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
    handleCloseFranchiseForm();
  };

  const handleEditFranchise = (franchise) => {
    setEditingFranchiseId(franchise.id);
    setEditingFranchiseDbId(franchise._id ?? null);
    setPendingFranchise({ lat: franchise.lat, lng: franchise.lng });
    setFranchiseForm({
      name: franchise.name,
      country: franchise.country,
      state: franchise.state,
      city: franchise.city,
    });
    setShowDataModal(false);
  };

  const handleDeleteFranchise = (id) => setFranchises((prev) => prev.filter((item) => item.id !== id));

  return createPortal(
    <div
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
            <h2 className="truncate text-sm font-bold text-tertiary leading-tight">Manage Franchises Details</h2>
            <p className="text-[11px] text-secondary">
              {franchises.length} franchise{franchises.length !== 1 ? "s" : ""} · {completedAreas.length} area
              {completedAreas.length !== 1 ? "s" : ""}
            </p>
          </div>
        </div>

        {/* Location Search Bar */}
        <div className="relative order-last w-full lg:order-none lg:max-w-md lg:flex-1">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={handleSearchInput}
              onFocus={() => searchResults.length > 0 && setShowResults(true)}
              placeholder={
                isPickingArea ? "Search the place this area centres on..." : "Search city, state, address (e.g. Austin, TX)..."
              }
              className={`w-full h-8.5 rounded-lg border bg-white pl-9 pr-3 text-xs outline-none transition focus:border-(--color-primary) ${
                isPickingArea ? "border-(--color-primary)" : "color-border"
              }`}
            />
          </div>

          {showResults && (
            <div
              className="absolute top-full left-0 right-0 mt-1.5 rounded-xl border color-border bg-white shadow-xl overflow-hidden"
              style={{ zIndex: 30 }}
            >
              {searchResults.map((result, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleSelectResult(result)}
                  className="w-full flex items-start gap-2.5 px-3 py-2 text-left text-xs hover:bg-gray-50 cursor-pointer transition border-b last:border-b-0 color-border"
                >
                  <MapPin size={13} className="text-primary shrink-0 mt-0.5" />
                  <span className="text-tertiary leading-snug line-clamp-2">{result.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Actions Toolbar */}
        <div className="flex flex-wrap items-center gap-2 lg:shrink-0 lg:flex-nowrap">

          {(franchises.length > 0 || completedAreas.length > 0) && (
            <button
              type="button"
              onClick={() => setShowDataModal(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border color-border bg-white px-3 py-1.5 text-xs font-medium text-tertiary cursor-pointer hover:bg-gray-50 transition"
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
                title="Click the map to drop a franchise"
                className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition ${
                  isPlacingFranchise
                    ? "bg-orange-600 text-tertiary shadow-xs"
                    : "border color-border bg-white text-tertiary hover:bg-gray-50"
                }`}
              >
                <Store size={13} />
                {isPlacingFranchise ? "Click Map To Drop" : "Add Location"}
              </button>

              {/* draw a territory polygon */}
              {canDrawArea && (
                <button
                  type="button"
                  onClick={handleToggleDrawMode}
                  title={isPickingArea ? "Cancel picking a place" : "Add an area around a place"}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold cursor-pointer transition ${
                    isPickingArea
                      ? "bg-red-500 text-white shadow-xs"
                      : "border color-border bg-white text-tertiary hover:bg-gray-50"
                  }`}
                >
                  <PenTool size={13} />
                  {isPickingArea ? "Cancel" : "Add Area"}
                </button>
              )}

              <button
                type="button"
                onClick={handleSaveAndExit}
                disabled={!canSave}
                title={
                  hasViolation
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
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-1.5 rounded-lg bg-(--color-primary) text-tertiary px-4 py-1.5 text-xs font-semibold cursor-pointer hover:opacity-90 transition"
            >
              <X size={14} />
              Close
            </button>
          )}
        </div>
      </header>

      {/* ── Map Canvas Container ── */}
      <div
        ref={containerRef}
        style={{
          flex: 1,
          position: "relative",
          cursor: isPlacingFranchise ? "pointer" : "grab",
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
          onDoubleClick={handleDoubleClick}
        />

        {/* why this pin blocks saving */}
        {hoverViolation && (
          <div
            className="pointer-events-none absolute z-20 max-w-[calc(100vw-2rem)] sm:max-w-xs rounded-lg bg-red-600 px-3 py-2 text-xs font-medium text-white shadow-lg"
            style={{ left: hoverViolation.point.x + 16, top: hoverViolation.point.y + 16 }}
          >
            You cannot add a franchise under this area. {hoverViolation.breach.area.name} needs at least{" "}
            {formatMiles(hoverViolation.breach.requiredKm)} between franchises, but the nearest is{" "}
            {formatMiles(hoverViolation.breach.distanceKm)} away.
          </div>
        )}

        {/* Top-left floating status */}
        <div className="absolute top-3 left-3 flex flex-col gap-1.5 pointer-events-none">
          {isPickingArea && (
            <span className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 text-white px-3.5 py-1.5 text-xs font-semibold shadow-md">
              <PenTool size={13} />
              Pick a place for this area
            </span>
          )}

          {isPlacingFranchise && (
            <span className="inline-flex items-center gap-2 rounded-lg bg-orange-600 text-tertiary px-3.5 py-1.5 text-xs font-semibold shadow-md">
              <Store size={13} />
              Click the map to drop a franchise
            </span>
          )}

          {isPickingArea && (
            <span className="inline-flex items-center gap-2 rounded-lg bg-(--color-primary) px-3.5 py-1.5 text-xs font-semibold text-tertiary shadow-md">
              <Search size={13} />
              Search a place to centre this area on
            </span>
          )}
        </div>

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
            onClick={() => setZoom((z) => Math.min(z + 1, MAX_ZOOM))}
            className="w-9 h-9 flex items-center justify-center rounded-lg border color-border bg-white text-base font-bold text-tertiary cursor-pointer shadow-md hover:bg-gray-50 transition"
          >
            +
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(z - 1, MIN_ZOOM))}
            className="w-9 h-9 flex items-center justify-center rounded-lg border color-border bg-white text-base font-bold text-tertiary cursor-pointer shadow-md hover:bg-gray-50 transition"
          >
            −
          </button>
        </div>
      </div>

      {/* ── SAVE AREA DETAILS FORM MODAL ── */}
      {showSaveModal && pendingCenter && (
        <div
          className="fixed inset-0 flex items-center justify-center p-4"
          style={{ zIndex: 10000, background: "rgba(0,0,0,0.5)" }}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col"
            style={{ width: 440, maxWidth: "100%" }}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b color-border">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-orange-50 flex items-center justify-center shrink-0">
                  <MapPin size={16} className="text-primary" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-tertiary">Area Details</h3>
                  <p className="text-xs text-secondary">Name the area and set how far it reaches.</p>
                </div>
              </div>
              <button
                aria-label="Close"
                type="button"
                onClick={handleCloseAreaForm}
                className="p-1.5 rounded-full hover:bg-gray-100 cursor-pointer text-secondary transition"
              >
                <X size={16} />
              </button>
            </div>

            <div className="p-5 flex flex-col gap-4">
              {/* Area name */}
              <div>
                <label className="block text-xs font-semibold text-tertiary uppercase tracking-wide mb-1.5">
                  Area Name *
                </label>
                <input
                  type="text"
                  required
                  value={formAreaName}
                  onChange={(e) => setFormAreaName(e.target.value)}
                  placeholder="e.g. Downtown Territory"
                  className="w-full h-10 rounded-xl border color-border bg-white px-3.5 text-sm outline-none focus:border-(--color-primary) transition"
                />
              </div>

              {/* How far the circle reaches */}
              <div>
                <label className="block text-xs font-semibold text-tertiary uppercase tracking-wide mb-1.5">
                  Radius *
                </label>
                <div className="relative flex items-center">
                  <input
                    type="number"
                    required
                    min="0.1"
                    step="0.1"
                    value={formAreaRadius}
                    onChange={handleRadiusChange}
                    onKeyDown={(e) => BLOCKED_NUMBER_KEYS.includes(e.key) && e.preventDefault()}
                    placeholder="e.g. 25"
                    className="w-full h-10 rounded-xl border color-border bg-white pl-3.5 pr-14 text-sm font-semibold text-tertiary outline-none focus:border-(--color-primary) transition"
                  />
                  <span className="absolute right-3 text-xs font-bold text-secondary bg-gray-100 px-2.5 py-1 rounded-md">
                    mi
                  </span>
                </div>
                {isRadiusValid ? (
                  <p className="mt-1 text-[11px] text-muted">The circle this area covers around the place you picked</p>
                ) : (
                  <p className="mt-1 text-[11px] text-red-500">Radius must be at least {MIN_AREA_RADIUS_MILES} mi</p>
                )}
              </div>

              {/* Gap between branches inside it */}
              <div>
                <label className="block text-xs font-semibold text-tertiary uppercase tracking-wide mb-1.5">
                  Distance Allowed between branches *
                </label>
                <div className="relative flex items-center">
                  <input
                    type="number"
                    required
                    min="0.1"
                    step="0.1"
                    value={formAreaDistance}
                    onChange={(e) => setFormAreaDistance(e.target.value)}
                    onKeyDown={(e) => BLOCKED_NUMBER_KEYS.includes(e.key) && e.preventDefault()}
                    placeholder="e.g. 5"
                    className="w-full h-10 rounded-xl border color-border bg-white pl-3.5 pr-14 text-sm font-semibold text-tertiary outline-none focus:border-(--color-primary) transition"
                  />
                  <span className="absolute right-3 text-xs font-bold text-secondary bg-gray-100 px-2.5 py-1 rounded-md">
                    mi
                  </span>
                </div>
                {isDistanceValid ? (
                  <p className="mt-1 text-[11px] text-muted">Two branches inside this area must be at least this far apart</p>
                ) : (
                  <p className="mt-1 text-[11px] text-red-500">Distance must be at least {MIN_AREA_DISTANCE_MILES} mi</p>
                )}
              </div>

              {/* What the circle works out to */}
              <div className="rounded-xl border color-border bg-gray-50/70 p-3.5 grid grid-cols-2 gap-2 text-center">
                <div>
                  <p className="text-[10px] font-semibold text-secondary uppercase">Surface Area</p>
                  <p className="text-sm font-bold text-primary mt-0.5">
                    {isRadiusValid ? formatAreaSize(circleAreaKm2(milesToKm(parseFloat(formAreaRadius)))) : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-secondary uppercase">Center</p>
                  <p className="text-[11px] font-semibold text-tertiary mt-0.5 leading-tight">
                    {pendingCenter.lat.toFixed(3)}°, {pendingCenter.lng.toFixed(3)}°
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:items-center">
                <button
                  type="button"
                  onClick={handleCloseAreaForm}
                  className="h-10 shrink-0 sm:flex-1 rounded-xl border color-border bg-white text-xs font-semibold text-cancel hover:bg-gray-50 transition cursor-pointer"
                >
                  Discard
                </button>
                <button
                  type="button"
                  onClick={handleConfirmSaveArea}
                  disabled={!isDistanceValid || !isRadiusValid}
                  className="h-10 shrink-0 sm:flex-1 rounded-xl bg-(--color-primary) text-tertiary text-xs font-bold hover:opacity-90 transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Save Area Details
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* the franchise details form */}
      {pendingFranchise && (
        <MapFranchiseFormModal
          form={franchiseForm}
          location={pendingFranchise}
          isEditing={Boolean(editingFranchiseId)}
          onChange={handleFranchiseFormChange}
          onSubmit={handleConfirmFranchise}
          onClose={handleCloseFranchiseForm}
        />
      )}

      {showDataModal && (
        <MapDataModal
          franchises={franchises}
          areas={completedAreas}
          canEdit={canEdit}
          canEditAreas={canDrawArea}
          canEditSavedFranchises={canEditSavedFranchises}
          onEditFranchise={handleEditFranchise}
          onDeleteFranchise={handleDeleteFranchise}
          onEditArea={handleEditAreaShape}
          onDeleteArea={handleDeleteArea}
          onClearAll={handleClearAll}
          onClose={() => setShowDataModal(false)}
        />
      )}
    </div>,
    document.body,
  );
};

export default MapTerritoryDrawing;
