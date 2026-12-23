import { CircleAlert, CircleCheck, Clock } from "lucide-react";
import { useGetAllFddsQuery } from "../../../../store/apis/shared/fdd.apis";
import { GENERAL_FDD_STATE, fddStateFor } from "../../../../utils/fddStateHelper";
import { FDD_APPROVAL } from "../../../../utils/fddApproval";
import { FDD_COVERAGE_STATUS, getFddCoverage } from "../utils/franchisorStatus";

// only an approved document covers a state
const COVERAGE_ITEM = {
  [FDD_APPROVAL.APPROVED]: { label: "Uploaded", text: "text-[#22C55E]", Icon: CircleCheck },
  [FDD_APPROVAL.PENDING]: { label: "Awaiting Approval", text: "text-[#F59E0B]", Icon: Clock },
  [FDD_APPROVAL.REJECTED]: { label: "Rejected", text: "text-red-600", Icon: CircleAlert },
  missing: { label: "Missing", text: "text-[#F59E0B]", Icon: CircleAlert },
};

const FranchisorFddCoverage = ({ franchisor }) => {
  const { data } = useGetAllFddsQuery({ restaurant: franchisor?._id }, { skip: !franchisor?._id });
  // an approved copy wins over the rest
  const approvalByState = new Map();
  (data?.data ?? []).forEach((document) => {
    const status = document?.approvalStatus ?? FDD_APPROVAL.APPROVED;
    if (approvalByState.get(document?.state) !== FDD_APPROVAL.APPROVED) approvalByState.set(document?.state, status);
  });

  const states = franchisor?.restaurantStates ?? [];
  // general is always needed
  const hasGeneralState = states.some((state) => fddStateFor(state) === GENERAL_FDD_STATE);
  const rows = hasGeneralState || !states.length ? states : [...states, GENERAL_FDD_STATE];
  const { label, pill, dot } = FDD_COVERAGE_STATUS[getFddCoverage(franchisor)] ?? FDD_COVERAGE_STATUS.incomplete;

  return (
    <section>
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-tertiary">FDD Coverage</h3>

        <span
          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium ${pill}`}
        >
          <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
          {label}
        </span>
      </div>

      {states.length === 0 ? (
        <p className="rounded-lg border color-border bg-white px-3 py-2 text-xs text-secondary">
          No franchise locations yet, so no state needs a document.
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {rows.map((state) => {
            const document = fddStateFor(state);
            const item = COVERAGE_ITEM[approvalByState.get(document)] ?? COVERAGE_ITEM.missing;

            return (
              <li
                key={state}
                className="flex items-center justify-between gap-3 rounded-lg border color-border bg-white px-3 py-2"
              >
                <span className="min-w-0 truncate text-xs text-secondary">
                  {state}
                  {/* a plain state uses the general fdd */}
                  {document !== state && <span className="text-muted"> · {document} FDD</span>}
                </span>

                <span className={`inline-flex shrink-0 items-center gap-1 text-xs font-medium ${item.text}`}>
                  <item.Icon size={13} />
                  {item.label}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};

export default FranchisorFddCoverage;
