import { useState } from "react";
import toast from "react-hot-toast";
import { LockOpen, MapPin } from "lucide-react";
import MapTerritoryDrawing from "../../../../components/global/map/MapTerritoryDrawing";
import PipelineLockedLocation from "./PipelineLockedLocation";
import DeleteModal from "../../../../components/modals/DeleteModal";
import Button from "../../../../components/shared/Button";
import {
  useCreateAreaLockMutation,
  useReleaseAreaLockMutation,
  useUpdateAreaLockMutation,
} from "../../../../store/apis/admin/areaLock.apis";
import { findCityAndState } from "../../../../utils/placeSearch";

const PipelineAreaLock = ({ pipelineId, lockedPlaces = [], franchises = [], areas = [], isLoading = false }) => {
  const [createAreaLock] = useCreateAreaLockMutation();
  const [updateAreaLock] = useUpdateAreaLockMutation();
  const [releaseAreaLock, { isLoading: isReleasing }] = useReleaseAreaLockMutation();

  const [isMapOpen, setIsMapOpen] = useState(false);
  const [lockToView, setLockToView] = useState(null);
  const [lockToRelease, setLockToRelease] = useState(null);
  const [reason, setReason] = useState("");

  // oldest first keeps their numbers
  const ownLocks = lockedPlaces.filter((lock) => lock.isOwn).toReversed();

  const handleOpenMap = (lock = null) => {
    setLockToView(lock);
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
            Lock the locations you are working on, so other admins do not use them too.
          </p>
        </div>

        <Button size="sm" icon={<MapPin size={15} />} isDisabled={isLoading} onClick={() => handleOpenMap()} className="text-sm">
          {ownLocks.length > 0 ? "Lock Another Location" : "Lock a Location"}
        </Button>
      </header>

      {ownLocks.length > 0 && (
        <ul className="flex flex-col gap-3">
          {ownLocks.map((lock, index) => (
            <PipelineLockedLocation
              key={lock._id}
              lock={lock}
              heading={`Location ${index + 1}`}
              onView={handleOpenMap}
              onRelease={setLockToRelease}
            />
          ))}
        </ul>
      )}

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
        <label htmlFor="release-reason" className="mb-1 block text-sm font-medium text-tertiary">
          Reason *
        </label>
        <textarea
          id="release-reason"
          name="reason"
          rows={3}
          maxLength={500}
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="e.g. The owner declined"
          className="w-full rounded-xl border color-border bg-white p-3 text-sm transition outline-none focus:border-primary"
        />
      </DeleteModal>
    </section>
  );
};

export default PipelineAreaLock;
