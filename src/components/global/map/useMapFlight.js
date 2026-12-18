import { useCallback, useEffect, useRef, useState } from "react";
import { animate, buildFlight, easeInOut } from "../../../utils/mapFlight";

// owns the view and its movement
const useMapFlight = ({ containerRef, initialCenter, initialZoom }) => {
  const [center, setCenter] = useState(initialCenter);
  const [zoom, setZoom] = useState(initialZoom);
  const [isFlying, setIsFlying] = useState(false);
  const cancelFrame = useRef(null);

  const stopFlight = useCallback(() => {
    cancelFrame.current?.();
    cancelFrame.current = null;
    setIsFlying(false);
  }, []);

  useEffect(() => () => cancelFrame.current?.(), []);

  const jumpTo = (view) => {
    stopFlight();
    setCenter({ lat: view.lat, lng: view.lng });
    setZoom(view.zoom);
  };

  const flyTo = (view) => {
    const box = containerRef.current?.getBoundingClientRect();
    if (!box?.width) return jumpTo(view);

    stopFlight();
    const flight = buildFlight({ ...center, zoom }, view, Math.max(box.width, box.height));
    setIsFlying(true);

    cancelFrame.current = animate(flight.durationMs, (progress) => {
      const next = flight.viewAt(easeInOut(progress));
      setCenter({ lat: next.lat, lng: next.lng });
      setZoom(next.zoom);
      if (progress === 1) setIsFlying(false);
    });
  };

  return { center, zoom, isFlying, setCenter, setZoom, flyTo, jumpTo, stopFlight };
};

export default useMapFlight;
