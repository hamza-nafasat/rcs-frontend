import { useState } from "react";
import { Mail } from "lucide-react";
import toast from "react-hot-toast";
import PipelineHeading from "../../../components/global/PipelineHeading";
import Button from "../../../components/shared/Button";
import { USER_ROLES } from "../../../configs/constants";
import { useAuthUser } from "../../../routes/useAuthUser";
import { useGetDeclinedPipelinesQuery, useNotifyDeclinedMutation } from "../../../store/apis/shared/pipeline.apis";
import { getDashboardRole } from "../../../utils/roleHelper";
import { titleCase } from "../../../utils/titleCase";
import PipelineDeclinedFilter from "./components/PipelineDeclinedFilter";
import PipelineDeclinedTable from "../../../components/global/pipeline/PipelineDeclinedTable";
import PipelineNotifyModal from "./modals/PipelineNotifyModal";
import { DECLINED_INITIAL_FILTERS, filterDeclined, statesOf } from "./utils/declinedFilters";
import { groupsToNotify } from "./utils/declinedNotify";

const PipelineDeclined = () => {
  const { user } = useAuthUser();
  const isAdmin = getDashboardRole(user) === USER_ROLES.ADMIN;
  // a state may have opened since
  const { data, isLoading } = useGetDeclinedPipelinesQuery(undefined, { refetchOnMountOrArgChange: true });
  const [notifyDeclined, { isLoading: isSending }] = useNotifyDeclinedMutation();
  const [filters, setFilters] = useState(DECLINED_INITIAL_FILTERS);
  const [groupToNotify, setGroupToNotify] = useState(null);

  // "new york" reads as "New York"
  const applications = (data?.data ?? []).map((row) => ({ ...row, state: titleCase(row?.state) }));

  const groups = isAdmin ? groupsToNotify(applications) : [];

  // one row emails one person
  const handleNotifyRow = (row) =>
    setGroupToNotify({ key: row._id, state: row.state, brandName: row.brandName, applicants: [row] });

  const handleSend = async ({ ids, subject, message }) => {
    try {
      const response = await notifyDeclined({ ids, subject, message }).unwrap();
      toast.success(response?.message);
      setGroupToNotify(null);
    } catch {
      // the toast already reported it
    }
  };

  return (
    <article className="flex flex-col gap-4">
      <PipelineHeading
        heading="Declined by Location"
        subheading={
          isAdmin
            ? "Notify applicants by email once the brand starts operating in their state"
            : "Applicants from states where you do not operate yet"
        }
      />

      {/* only admins email applicants */}
      {groups.map((group) => (
        <section
          key={group.key}
          className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-green-200 bg-green-50 p-4 sm:flex-row sm:items-center"
        >
          <div className="min-w-0">
            <h2 className="font-semibold text-tertiary">
              {group.brandName} now operates in {group.state}
            </h2>
            <p className="text-sm text-secondary">
              {group.applicants.length} declined {group.applicants.length === 1 ? "applicant is" : "applicants are"}{" "}
              waiting to hear about it.
            </p>
          </div>
          <Button
            size="sm"
            icon={<Mail size={16} />}
            onClick={() => setGroupToNotify(group)}
            className="shrink-0 text-sm font-medium"
          >
            Notify All
          </Button>
        </section>
      ))}

      <PipelineDeclinedFilter filters={filters} setFilters={setFilters} states={statesOf(applications)} />

      <PipelineDeclinedTable
        applications={filterDeclined(applications, filters)}
        isLoading={isLoading}
        showBrand={isAdmin}
        onNotify={isAdmin ? handleNotifyRow : undefined}
      />

      <PipelineNotifyModal
        key={groupToNotify?.key}
        isOpen={Boolean(groupToNotify)}
        onClose={() => setGroupToNotify(null)}
        onSubmit={handleSend}
        group={groupToNotify}
        isSending={isSending}
      />
    </article>
  );
};

export default PipelineDeclined;
