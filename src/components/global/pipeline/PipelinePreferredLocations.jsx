import { useState } from "react";
import toast from "react-hot-toast";
import { MapPin } from "lucide-react";
import Button from "../../shared/Button";
import PipelinePreferredLocationMap from "./PipelinePreferredLocationMap";
import PipelinePreferredLocationTable from "./PipelinePreferredLocationTable";
import {
  useApprovePreferredLocationMutation,
  useCreatePreferredLocationMutation,
  useDeclineLockedLocationMutation,
  useGetPreferredLocationsQuery,
  useRejectPreferredLocationMutation,
  useWithdrawPreferredLocationMutation,
} from "../../../store/apis/shared/preferredLocation.apis";
import { withMapId } from "../../../utils/mapHelpers";
import { PREFERRED_LOCATION_STATUS } from "../../../utils/preferredLocationStatus";

// a hold already asked for
const ACTIVE_REQUEST = new Set([PREFERRED_LOCATION_STATUS.REQUESTED, PREFERRED_LOCATION_STATUS.APPROVED]);

// the words each side reads
const VARIANT_TEXT = {
  franchisee: {
    heading: "Preferred Locations",
    subheading: "Locations the admin is holding for you, and the ones you suggest. The franchisor reviews each suggestion.",
    emptyText: "No locations yet",
  },
  franchisor: {
    heading: "Requested Locations",
    subheading: "Locations the franchisee would like. Approve or reject each one.",
    emptyText: "The franchisee has not requested a location yet",
  },
};

const PipelinePreferredLocations = ({ pipelineId, variant = "franchisee", isReadOnly = false }) => {
  const { data, isLoading } = useGetPreferredLocationsQuery(pipelineId, { skip: !pipelineId, refetchOnMountOrArgChange: true });
  const [createPreferredLocation, { isLoading: isCreating }] = useCreatePreferredLocationMutation();
  const [withdrawPreferredLocation, { isLoading: isWithdrawing }] = useWithdrawPreferredLocationMutation();
  const [declineLockedLocation, { isLoading: isDeclining }] = useDeclineLockedLocationMutation();
  const [approvePreferredLocation, { isLoading: isApproving }] = useApprovePreferredLocationMutation();
  const [rejectPreferredLocation, { isLoading: isRejecting }] = useRejectPreferredLocationMutation();

  const [isMapOpen, setIsMapOpen] = useState(false);
  const [placeToView, setPlaceToView] = useState(null);

  const { heading, subheading, emptyText } = VARIANT_TEXT[variant];
  const isFranchisee = variant === "franchisee";
  // nothing to answer once assigned
  const canAct = !isReadOnly;
  const requests = data?.data?.locations ?? [];
  // the admin's holds come first
  const locks = (data?.data?.locks ?? []).map((lock, index) => ({
    ...lock,
    isLock: true,
    franchiseName: `Location ${index + 1}`,
    status: lock.declinedAt ? PREFERRED_LOCATION_STATUS.LOCK_DECLINED : PREFERRED_LOCATION_STATUS.LOCKED,
    isRequested: requests.some((request) => request.areaLock === lock._id && ACTIVE_REQUEST.has(request.status)),
  }));
  const locations = [...locks, ...requests];
  const areas = withMapId(data?.data?.areas ?? []);
  const branches = withMapId(data?.data?.franchises ?? []);

  const handleOpenMap = (place = null) => {
    setPlaceToView(place);
    setIsMapOpen(true);
  };

  // the form stays open on failure
  const handleAdd = async (details) => {
    const result = await createPreferredLocation(details).unwrap();
    toast.success(result.message);
  };

  // a hold becomes a request
  const handleRequestLock = async (lock, form) => {
    const result = await createPreferredLocation({ ...form, lat: lock.lat, lng: lock.lng, areaLock: lock._id }).unwrap();
    toast.success(result.message);
  };

  const handleResult = async (request) => {
    const result = await request.unwrap();
    toast.success(result.message);
  };

  return (
    <section className="flex flex-col gap-4 rounded-2xl border color-border bg-white p-5">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="heading-lg text-tertiary">{heading}</h2>
          <p className="text-xs text-secondary">{subheading}</p>
        </div>

        {isFranchisee && canAct && (
          <Button size="sm" icon={<MapPin size={15} />} isDisabled={isLoading} onClick={() => handleOpenMap()} className="text-sm">
            Add Own Preferred Location
          </Button>
        )}
      </header>

      <PipelinePreferredLocationTable locations={locations} isLoading={isLoading} emptyText={emptyText} onView={handleOpenMap} />

      {isMapOpen && (
        <PipelinePreferredLocationMap
          places={locations}
          areas={areas}
          branches={branches}
          focusPlace={placeToView}
          isActing={isCreating || isWithdrawing || isDeclining || isApproving || isRejecting}
          onAdd={isFranchisee && canAct && !placeToView ? handleAdd : undefined}
          onRequestLock={isFranchisee && canAct ? handleRequestLock : undefined}
          onDeclineLock={isFranchisee && canAct ? (lock, reason) => handleResult(declineLockedLocation({ lockId: lock._id, reason })) : undefined}
          onWithdraw={isFranchisee && canAct ? (place) => handleResult(withdrawPreferredLocation(place._id)) : undefined}
          onApprove={!isFranchisee && canAct ? (place) => handleResult(approvePreferredLocation(place._id)) : undefined}
          onReject={!isFranchisee && canAct ? (place, reason) => handleResult(rejectPreferredLocation({ id: place._id, reason })) : undefined}
          onClose={() => setIsMapOpen(false)}
        />
      )}
    </section>
  );
};

export default PipelinePreferredLocations;
