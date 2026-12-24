import { lazy, Suspense, useState } from "react";
import { FileText } from "lucide-react";
import AgreementTable from "../../../../components/global/AgreementTable";
import Loader from "../../../../components/shared/Loader";
import AgreementActionModal from "../../../../components/modals/AgreementActionModal";
import { useGetAllAgreementsQuery } from "../../../../store/apis/shared/agreement.apis";
import { downloadAgreement } from "../../../../utils/agreementDownload";
import { agreementActionsOf } from "../../../../utils/agreementStatus";

// pdf code loads when opened
const AgreementViewModal = lazy(() => import("../../../../components/modals/AgreementViewModal"));

// this application's agreements
const PipelineAgreementTable = ({ pipelineId, className = "" }) => {
  const { data, isLoading, isFetching } = useGetAllAgreementsQuery(undefined, { refetchOnMountOrArgChange: true });
  const [viewId, setViewId] = useState(null);
  const [pending, setPending] = useState(null);

  const agreements = (data?.data ?? []).filter((agreement) => agreement.pipeline?._id === pipelineId);
  const byId = (id) => agreements.find((agreement) => agreement._id === id);
  const agreementToView = byId(viewId);
  // this page is admin only
  const actionsOf = (agreement) => agreementActionsOf(agreement, null, true);

  // one dialog at a time
  const handleAction = (action, agreement) => {
    setViewId(null);
    setPending({ action, id: agreement._id });
  };

  // hidden until one is sent
  if (isLoading || !agreements.length) return null;

  const handleDownload = async (agreement) => {
    try {
      await downloadAgreement(agreement);
    } catch (error) {
      console.error("Download agreement error:", error);
    }
  };

  return (
    <section className={`flex flex-col gap-4 rounded-2xl border color-border bg-white p-5 ${className}`}>
      <header className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-info">
          <FileText size={18} className="text-info" />
        </span>

        <div className="min-w-0">
          <h2 className="heading-lg text-tertiary">Agreements</h2>
          <p className="text-xs text-secondary">Agreements sent to this applicant</p>
        </div>
      </header>

      <AgreementTable
        agreements={agreements}
        isLoading={isFetching}
        showPeople={false}
        fillHeight={false}
        actionsOf={actionsOf}
        onView={(agreement) => setViewId(agreement._id)}
        onDownload={handleDownload}
        onAction={handleAction}
      />

      <Suspense fallback={<Loader className="fixed inset-0 z-50 bg-black/40" />}>
        {agreementToView && (
          <AgreementViewModal
            isOpen
            onClose={() => setViewId(null)}
            agreement={agreementToView}
            actions={actionsOf(agreementToView)}
            onAction={handleAction}
            onDownload={handleDownload}
          />
        )}
      </Suspense>

      {/* the key clears the last reason */}
      <AgreementActionModal
        key={`${pending?.action}-${pending?.id}`}
        action={pending?.action}
        agreement={byId(pending?.id)}
        onClose={() => setPending(null)}
      />
    </section>
  );
};

export default PipelineAgreementTable;
