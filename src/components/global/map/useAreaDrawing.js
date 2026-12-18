import { useEffect, useEffectEvent, useState } from "react";
import { MIN_AREA_POINTS, hasCrossingLines } from "../../../utils/mapHelpers";

// owns the corners being drawn
const useAreaDrawing = ({ isDrawing, onFinish, onCancel }) => {
  const [points, setPoints] = useState([]);
  const [hasCrossing, setHasCrossing] = useState(false);

  const canFinish = points.length >= MIN_AREA_POINTS;

  // saved corners can be reopened
  const start = (savedPoints = []) => {
    setPoints(savedPoints);
    setHasCrossing(false);
  };

  const reset = () => start();

  const addPoint = (point) => {
    const next = [...points, point];
    const isCrossing = hasCrossingLines(next);
    setHasCrossing(isCrossing);
    if (!isCrossing) setPoints(next);
  };

  const undoPoint = () => {
    setPoints((prev) => prev.slice(0, -1));
    setHasCrossing(false);
  };

  const finish = () => {
    if (!canFinish) return;
    if (hasCrossingLines(points, { isClosed: true })) {
      setHasCrossing(true);
      return;
    }
    onFinish(points);
    reset();
  };

  const handleKeyDown = useEffectEvent((event) => {
    if (event.target.closest?.("input, textarea, button")) return;
    if (event.key === "Escape") onCancel();
    if (event.key === "Backspace") undoPoint();
    if (event.key === "Enter") finish();
  });

  useEffect(() => {
    if (!isDrawing) return;
    const onKeyDown = (event) => handleKeyDown(event);
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isDrawing]);

  return { points, hasCrossing, canFinish, addPoint, undoPoint, finish, start, reset };
};

export default useAreaDrawing;
