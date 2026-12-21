import { useState } from "react";
import toast from "react-hot-toast";
import { LockOpen, Map } from "lucide-react";
import MapTerritoryDrawing from "../../../../components/global/map/MapTerritoryDrawing";
import DeleteModal from "../../../../components/modals/DeleteModal";
import Button from "../../../../components/shared/Button";
import { useCreateAreaLockMutation, useReleaseAreaLockMutation } from "../../../../store/apis/admin/areaLock.apis";
import { calcCentroid, calcPolygonAreaKm2 } from "../../../../utils/canvasDrawing";
import { formatAreaSize } from "../../../../utils/distance";
import { formatPhone } from "../../../../utils/formatPhone";
import { formatDate } from "../../../../utils/formatTime";
import { findCityAndState } from "../../../../utils/placeSearch";

const getLockDetails = (lock) => [
  { label: "Locked By", value: lock.lockedByName },
  { label: "Locked On", value: formatDate(lock.createdAt) },
  { label: "State", value: lock.state },
  { label: "Size", value: formatAreaSize(calcPolygonAreaKm2(lock.points)) },
  { label: "Agent", value: lock.agentName },
  { label: "Agent Phone", value: formatPhone(lock.agentPhone) },
];

const PipelineAreaLock = ({ pipelineId, lockedAreas = [], franchises = [], areas = [], isLoading = false }) => {
  const [createAreaLock] = useCreateAreaLockMutation();
  const [releaseAreaLock, { isLoading: isReleasing }] = useReleaseAreaLockMutation();

  const [isMapOpen, setIsMapOpen] = useState(false);
  const [isReleaseOpen, setIsReleaseOpen] = useState(false);
  const [reason, setReason] = useState("");

  const ownLock = lockedAreas.find((area) => area.isOwn);

  // the form stays open on failure
  const handleLock = async ({ points, ...details }) => {
    const place = await findCityAndState(calcCentroid(points)).catch(() => null);
    const result = await createAreaLock({ ...details, points, pipeline: pipelineId, state: place?.state ?? "" }).unwrap();
    toast.success(result.message);
  };

  const handleCloseRelease = () => {
    setIsReleaseOpen(false);
    setReason("");
  };

  const handleRelease = async () => {
    try {
      const result = await releaseAreaLock({ id: ownLock?._id, reason: reason.trim() }).unwrap();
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
            {ownLock
              ? "This area is held for this applicant. Other admins cannot use it."
              : "Lock the area where you are looking for a location, so other admins do not search there too."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button size="sm" icon={<Map size={15} />} isDisabled={isLoading} onClick={() => setIsMapOpen(true)} className="text-sm">
            {ownLock ? "View Area" : "Lock an Area"}
          </Button>
          {ownLock?.canRelease && (
            <Button
              size="sm"
              variant="bare"
              icon={<LockOpen size={15} />}
              onClick={() => setIsReleaseOpen(true)}
              className="border border-cancel bg-white text-sm text-cancel transition hover:bg-gray-50"
            >
              Release Area
            </Button>
          )}
        </div>
      </header>

      {ownLock && (
        <>
          <dl className="grid grid-cols-2 gap-4 rounded-xl bg-active p-4 md:grid-cols-3">
            {getLockDetails(ownLock).map(({ label, value }) => (
              <div key={label} className="min-w-0">
                <dt className="text-xs text-secondary">{label}</dt>
                <dd className="truncate text-sm font-medium text-tertiary">{value || "—"}</dd>
              </div>
            ))}
          </dl>
          {ownLock.note && <p className="text-sm wrap-break-word whitespace-pre-line text-secondary">{ownLock.note}</p>}
          {!ownLock.canRelease && (
            <p className="text-xs text-muted">Only {ownLock.lockedByName} or the main admin can release this area.</p>
          )}
        </>
      )}

      {isMapOpen && (
        <MapTerritoryDrawing
          heading="Location Search"
          canEdit={false}
          initialFranchises={franchises}
          initialAreas={areas}
          lockedAreas={lockedAreas}
          onLockArea={ownLock ? undefined : handleLock}
          onClose={() => setIsMapOpen(false)}
        />
      )}

      <DeleteModal
        isOpen={isReleaseOpen}
        onClose={handleCloseRelease}
        onConfirm={handleRelease}
        isLoading={isReleasing}
        isDisabled={!reason.trim()}
        icon={<LockOpen size={26} />}
        heading="Release This Area"
        text="Other admins will be able to search here again."
        confirmText="Release Area"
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
          placeholder="e.g. No suitable location found"
          className="w-full rounded-xl border color-border bg-white p-3 text-sm transition outline-none focus:border-primary"
        />
      </DeleteModal>
    </section>
  );
};

export default PipelineAreaLock;
