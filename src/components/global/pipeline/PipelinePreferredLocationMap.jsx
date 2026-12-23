import MapTerritoryDrawing from "../map/MapTerritoryDrawing";
import PipelinePreferredLocationModal from "./PipelinePreferredLocationModal";
import { preferredStatusOf } from "../../../utils/preferredLocationStatus";
import { formatDate } from "../../../utils/formatTime";

const EMPTY_FORM = { franchiseName: "", city: "", state: "", note: "" };

const toForm = (place) => ({
  franchiseName: place.franchiseName ?? "",
  city: place.city ?? "",
  state: place.state ?? "",
  note: place.note ?? "",
});

// stable, so the map redraws only on change
const getLabel = (place) =>
  place.isLock ? `Locked by Admin: ${place.franchiseName}` : `${preferredStatusOf(place.status).label}: ${place.franchiseName}`;

const getMessage = (place) =>
  place.isLock
    ? `The admin is holding this location for you since ${formatDate(place.createdAt)}`
    : `${place.franchiseName} · ${preferredStatusOf(place.status).label}, requested on ${formatDate(place.createdAt)}`;

// the map reads requests like locks
const PipelinePreferredLocationMap = ({
  places = [],
  areas = [],
  branches = [],
  focusPlace = null,
  isActing = false,
  onAdd,
  onWithdraw,
  onApprove,
  onReject,
  onClose,
}) => {
  // requests open, admin holds only show
  const pins = places.map((place) => ({ ...place, isOwn: !place.isLock, color: preferredStatusOf(place.status).pin }));

  // an answered request closes its form
  const handleAction = async (action, close) => {
    try {
      await action();
      close();
    } catch {
      // the toast already reported it
    }
  };

  const placeKind = {
    emptyForm: EMPTY_FORM,
    toForm,
    getLabel,
    getMessage,
    savedHint: "Click a pin for its details",
    droppedHint: "Drag the pin to the exact place, then click it to add it",
    opensSavedPins: true,
    renderForm: ({ place, onClose: onCloseForm, ...props }) => (
      <PipelinePreferredLocationModal
        {...props}
        place={place}
        isActing={isActing}
        onClose={onCloseForm}
        onWithdraw={onWithdraw && (() => handleAction(() => onWithdraw(place), onCloseForm))}
        onApprove={onApprove && (() => handleAction(() => onApprove(place), onCloseForm))}
        onReject={onReject && ((reason) => handleAction(() => onReject(place, reason), onCloseForm))}
      />
    ),
  };

  return (
    <MapTerritoryDrawing
      heading="Preferred Locations"
      canEdit={false}
      canDrawArea={false}
      initialAreas={areas}
      initialFranchises={branches}
      lockedPlaces={pins}
      focusPlace={focusPlace && pins.find((pin) => pin._id === focusPlace._id)}
      opensFocusPlace={Boolean(focusPlace) && !focusPlace.isLock}
      placeKind={placeKind}
      onLockPlace={onAdd}
      onClose={onClose}
    />
  );
};

export default PipelinePreferredLocationMap;
