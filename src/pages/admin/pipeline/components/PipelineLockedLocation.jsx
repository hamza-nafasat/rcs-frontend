import { LockOpen, Map } from "lucide-react";
import ActionMenu from "../../../../components/shared/ActionMenu";
import Button from "../../../../components/shared/Button";
import { formatPhone } from "../../../../utils/formatPhone";
import { formatDate } from "../../../../utils/formatTime";

const getLockDetails = (lock) => [
  { label: "Locked By", value: lock.lockedByName },
  { label: "Locked On", value: formatDate(lock.createdAt) },
  { label: "State", value: lock.state },
  { label: "Coordinates", value: `${lock.lat.toFixed(5)}, ${lock.lng.toFixed(5)}` },
  { label: "Agent", value: lock.agentName },
  { label: "Agent Phone", value: formatPhone(lock.agentPhone) },
];

const PipelineLockedLocation = ({ lock, heading, onView, onRelease }) => (
  <li className="flex flex-col gap-3 rounded-xl bg-active p-4">
    <div className="flex items-center justify-between gap-3">
      <h3 className="text-sm font-semibold text-tertiary">{heading}</h3>
      <ActionMenu ariaLabel={`Actions for ${heading}`}>
        <Button variant="menuItem" onClick={() => onView(lock)}>
          <Map size={16} className="mt-0.5" />
          View Location
        </Button>
        {lock.canManage && (
          <Button variant="menuItemDanger" onClick={() => onRelease(lock)}>
            <LockOpen size={16} className="mt-0.5" />
            Release Location
          </Button>
        )}
      </ActionMenu>
    </div>

    <dl className="grid grid-cols-2 gap-4 md:grid-cols-3">
      {getLockDetails(lock).map(({ label, value }) => (
        <div key={label} className="min-w-0">
          <dt className="text-xs text-secondary">{label}</dt>
          <dd className="truncate text-sm font-medium text-tertiary">{value || "—"}</dd>
        </div>
      ))}
    </dl>

    {lock.note && <p className="text-sm wrap-break-word whitespace-pre-line text-secondary">{lock.note}</p>}
    {!lock.canManage && (
      <p className="text-xs text-muted">Only {lock.lockedByName} or the main admin can edit or release this location.</p>
    )}
  </li>
);

export default PipelineLockedLocation;
