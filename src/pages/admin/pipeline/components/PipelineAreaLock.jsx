import { useState } from "react";
import toast from "react-hot-toast";
import { LockOpen, MapPin } from "lucide-react";
import MapTerritoryDrawing from "../../../../components/global/map/MapTerritoryDrawing";
import PipelineLockedLocationTable from "./PipelineLockedLocationTable";
import PipelinePreferredLocationMap from "../../../../components/global/pipeline/PipelinePreferredLocationMap";
import DeleteModal from "../../../../components/modals/DeleteModal";
import Button from "../../../../components/shared/Button";
import ReasonField from "../../../../components/shared/ReasonField";
import {
  useCreateAreaLockMutation,
  useReleaseAreaLockMutation,
  useUpdateAreaLockMutation,
} from "../../../../store/apis/admin/areaLock.apis";
import { findCityAndState } from "../../../../utils/placeSearch";

const PipelineAreaLock = ({
  pipelineId,
  lockedPlaces = [],
  preferredLocations = [],
  franchises = [],
  areas = [],
  isLoading = false,
  isReadOnly = false,
}) => {
  const [createAreaLock] = useCreateAreaLockMutation();
  const [updateAreaLock] = useUpdateAreaLockMutation();
  const [releaseAreaLock, { isLoading: isReleasing }] = useReleaseAreaLockMutation();

  const [isMapOpen, setIsMapOpen] = useState(false);
  const [lockToView, setLockToView] = useState(null);
  const [lockToRelease, setLockToRelease] = useState(null);
  const [requestToView, setRequestToView] = useState(null);
  const [reason, setReason] = useState("");

  // oldest first keeps their numbers
  const ownLocks = lockedPlaces.filter((lock) => lock.isOwn).toReversed();

  // a request opens its own map
  const handleOpenMap = (row = null) => {
    if (row?.isRequest) return setRequestToView(row);
    setLockToView(row);
    setIsMapOpen(true);
  };

  // the form stays open on failure
  const handleLock = async (details) => {
    const place = await findCityAndState(details).catch(() => null);
    const result = await createAreaLock({ ...details, pipeline: pipelineId, state: place?.state ?? "" }).unwrap();
    toast.success(result.message);
  };

  const handleUpdate = async (id, details) => {
    const saved = ownLocks.find((lock) => lock._id === id);
    const isMoved = details.lat !== saved?.lat || details.lng !== saved?.lng;
    const place = isMoved ? await findCityAndState(details).catch(() => null) : saved;
    const result = await updateAreaLock({ ...details, id, state: place?.state ?? "" }).unwrap();
    toast.success(result.message);
  };

  const handleCloseRelease = () => {
    setLockToRelease(null);
    setReason("");
  };

  const handleRelease = async () => {
    try {
      const result = await releaseAreaLock({ id: lockToRelease?._id, reason: reason.trim() }).unwrap();
      toast.success(result.message);
      handleCloseRelease();
    } catch {
      // the toast already reported it
    }
  };

  return (
    <section className="flex flex-col gap-4 rounded-2xl border color-border bg-white p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="heading-lg text-tertiary">Location Search</h2>
          <p className="text-xs text-secondary">
            {isReadOnly
              ? "The location was assigned, so every lock was released. The franchisee's requests stay listed here."
              : "Lock the locations you are working on, so other admins do not use them too. Locations the franchisee asks for are listed here as well."}
          </p>
        </div>

        {!isReadOnly && (
          <Button size="sm" icon={<MapPin size={15} />} isDisabled={isLoading} onClick={() => handleOpenMap()} className="text-sm">
            {ownLocks.length > 0 ? "Lock Another Location" : "Lock a Location"}
          </Button>
        )}
      </header>

      <PipelineLockedLocationTable
        locks={ownLocks}
        requests={preferredLocations}
        isLoading={isLoading}
        onView={handleOpenMap}
        onRelease={setLockToRelease}
      />

      {isMapOpen && (
        <MapTerritoryDrawing
          heading="Location Search"
          canEdit={false}
          initialFranchises={franchises}
          initialAreas={areas}
          lockedPlaces={lockedPlaces}
          onLockPlace={handleLock}
          focusPlace={lockToView}
          onUpdateLock={handleUpdate}
          onClose={() => setIsMapOpen(false)}
        />
      )}

      {requestToView && (
        <PipelinePreferredLocationMap
          places={preferredLocations}
          areas={areas}
          focusPlace={requestToView}
          onClose={() => setRequestToView(null)}
        />
      )}

      <DeleteModal
        isOpen={Boolean(lockToRelease)}
        onClose={handleCloseRelease}
        onConfirm={handleRelease}
        isLoading={isReleasing}
        isDisabled={!reason.trim()}
        icon={<LockOpen size={26} />}
        heading="Release This Location"
        text="Other admins will be able to use this location again."
        confirmText="Release Location"
      >
        <ReasonField id="release-reason" value={reason} onChange={setReason} placeholder="e.g. The owner declined" />
      </DeleteModal>
    </section>
  );
};

export default PipelineAreaLock;
