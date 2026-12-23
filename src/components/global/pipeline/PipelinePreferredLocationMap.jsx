import MapTerritoryDrawing from "../map/MapTerritoryDrawing";
import PipelinePreferredLocationModal from "./PipelinePreferredLocationModal";
import { preferredStatusOf } from "../../../utils/preferredLocationStatus";
import { formatDate } from "../../../utils/formatTime";

const EMPTY_FORM = { franchiseName: "", city: "", state: "", note: "" };

// a hold starts as a blank request
const toForm = (place) => ({
  franchiseName: place.isLock ? "" : (place.franchiseName ?? ""),
  city: place.city ?? "",
  state: place.state ?? "",
  note: place.isLock ? "" : (place.note ?? ""),
});

// stable, so the map redraws only on change
const getLabel = (place) => `${preferredStatusOf(place.status).label}: ${place.franchiseName}`;

const getMessage = (place) => {
  if (place.declinedAt) return `You rejected this location on ${formatDate(place.declinedAt)}`;
  if (place.isLock) return `The admin is holding this location for you since ${formatDate(place.createdAt)}`;
  return `${place.franchiseName} · ${preferredStatusOf(place.status).label}, requested on ${formatDate(place.createdAt)}`;
};

// the map reads requests like locks
const PipelinePreferredLocationMap = ({
  places = [],
  areas = [],
  branches = [],
  focusPlace = null,
  isActing = false,
  onAdd,
  onWithdraw,
  onRequestLock,
  onDeclineLock,
  onApprove,
  onReject,
  onClose,
}) => {
  // every pin opens its details
  const pins = places.map((place) => ({ ...place, isOwn: true, color: preferredStatusOf(place.status).pin }));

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
        onSubmit={
          place?.isLock
            ? (event) => {
                event.preventDefault();
                handleAction(() => onRequestLock(place, props.form), onCloseForm);
              }
            : props.onSubmit
        }
        onRequestLock={onRequestLock}
        onDeclineLock={onDeclineLock && ((reason) => handleAction(() => onDeclineLock(place, reason), onCloseForm))}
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
      opensFocusPlace={Boolean(focusPlace)}
      placeKind={placeKind}
      onLockPlace={onAdd}
      onClose={onClose}
    />
  );
};

export default PipelinePreferredLocationMap;
