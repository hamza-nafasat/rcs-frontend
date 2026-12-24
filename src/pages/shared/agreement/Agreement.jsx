import { lazy, Suspense, useState } from "react";
import { useSearchParams } from "react-router-dom";
import DashboardHeading from "../../../components/global/DashboardHeading";
import AgreementTable from "../../../components/global/AgreementTable";
import Loader from "../../../components/shared/Loader";
import AgreementActionModal from "../../../components/modals/AgreementActionModal";
import AgreementFilter from "./components/AgreementFilter";
import { USER_ROLES } from "../../../configs/constants";
import { useAuthUser } from "../../../routes/useAuthUser";
import { useGetAllAgreementsQuery } from "../../../store/apis/shared/agreement.apis";
import { downloadAgreement } from "../../../utils/agreementDownload";
import { agreementActionsOf } from "../../../utils/agreementStatus";
import { getDashboardRole } from "../../../utils/roleHelper";

// pdf code loads when opened
const AgreementViewModal = lazy(() => import("../../../components/modals/AgreementViewModal"));
const AgreementSignModal = lazy(() => import("./modals/AgreementSignModal"));

const SUBHEADINGS = {
  [USER_ROLES.ADMIN]: "Send agreements, check signatures and share the final copy.",
  [USER_ROLES.FRANCHISOR]: "Agreements with your franchisees, ready for you to sign.",
  [USER_ROLES.USER]: "Read and sign your franchise agreement.",
};

const initialFilters = { search: "", status: "" };

const matches = (agreement, { search, status }) =>
  (!status || agreement.status === status) &&
  [agreement.title, agreement.applicant?.fullName, agreement.franchisor?.fullName].some((text) =>
    (text ?? "").toLowerCase().includes(search.trim().toLowerCase()),
  );

const Agreement = () => {
  const { user } = useAuthUser();
  const role = getDashboardRole(user);
  const isAdmin = role === USER_ROLES.ADMIN;
  const { data, isLoading } = useGetAllAgreementsQuery(undefined, { refetchOnMountOrArgChange: true });
  const [filters, setFilters] = useState(initialFilters);
  const [pending, setPending] = useState(null);
  // a notification or email opens one
  const [searchParams, setSearchParams] = useSearchParams();
  const openId = searchParams.get("open");

  const agreements = data?.data ?? [];
  const byId = (id) => agreements.find((agreement) => agreement._id === id);
  const agreementToView = pending ? null : byId(openId);
  const actionsOf = (agreement) => agreementActionsOf(agreement, user, isAdmin);

  const handleView = (agreement) => setSearchParams({ open: agreement._id });
  const handleCloseView = () => setSearchParams({}, { replace: true });

  // one dialog at a time
  const handleAction = (action, agreement) => {
    handleCloseView();
    setPending({ action, id: agreement._id });
  };
  const handleClosePending = () => setPending(null);

  const handleDownload = async (agreement) => {
    try {
      await downloadAgreement(agreement);
    } catch (error) {
      console.error("Download agreement error:", error);
    }
  };

  return (
    <article className="flex h-full min-h-0 flex-col">
      <section className="border-b color-border py-4">
        <DashboardHeading heading="Agreements" subheading={SUBHEADINGS[role]} />
      </section>

      <section className="mt-6">
        <AgreementFilter filters={filters} setFilters={setFilters} />
      </section>

      <section className="mt-6 min-h-0 flex-1">
        <AgreementTable
          agreements={agreements.filter((agreement) => matches(agreement, filters))}
          isLoading={isLoading}
          actionsOf={actionsOf}
          onView={handleView}
          onDownload={handleDownload}
          onAction={handleAction}
        />
      </section>

      <Suspense fallback={<Loader className="fixed inset-0 z-50 bg-black/40" />}>
        {agreementToView && (
          <AgreementViewModal
            isOpen
            onClose={handleCloseView}
            agreement={agreementToView}
            actions={actionsOf(agreementToView)}
            onAction={handleAction}
            onDownload={handleDownload}
          />
        )}

        {pending?.action === "sign" && <AgreementSignModal isOpen onClose={handleClosePending} agreement={byId(pending.id)} />}
      </Suspense>

      {/* the key clears the last reason */}
      <AgreementActionModal
        key={`${pending?.action}-${pending?.id}`}
        action={pending?.action}
        agreement={byId(pending?.id)}
        onClose={handleClosePending}
      />
    </article>
  );
};

export default Agreement;
