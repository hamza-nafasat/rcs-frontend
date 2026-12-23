import { lazy, Suspense, useState } from "react";
import toast from "react-hot-toast";
import { Check, X } from "lucide-react";
import Loader from "../../../components/shared/Loader";
import ReasonField from "../../../components/shared/ReasonField";
import DeleteModal from "../../../components/modals/DeleteModal";
import FddTable from "../../../components/global/FddTable";
import FddFilter from "../../../components/global/fdd/FddFilter";
import FddHeading from "./components/FddHeading";
import { downloadFile } from "../../../utils/downloadFile";
import { toFddFileName, toFddFileUrl } from "../../../utils/fddRequest";
import { useApproveFddMutation, useGetAllFddsQuery, useRejectFddMutation } from "../../../store/apis/shared/fdd.apis";

// pdf code loads when opened
const FddViewModal = lazy(() => import("../../../components/modals/FddViewModal"));

const initialFilters = {
  search: "",
  state: "",
};

// only the filters that are set
const toQueryParams = (filters) => Object.fromEntries(Object.entries(filters).filter(([, value]) => value !== ""));

const FranchisorFdd = () => {
  const [filters, setFilters] = useState(initialFilters);
  const { data, isLoading } = useGetAllFddsQuery(toQueryParams(filters));
  const [approveFdd, { isLoading: isApproving }] = useApproveFddMutation();
  const [rejectFdd, { isLoading: isRejecting }] = useRejectFddMutation();
  const [documentToView, setDocumentToView] = useState(null);
  const [documentToApprove, setDocumentToApprove] = useState(null);
  const [documentToReject, setDocumentToReject] = useState(null);
  const [reason, setReason] = useState("");

  const documents = data?.data ?? [];

  const handleDownload = async (doc) => {
    try {
      await downloadFile(toFddFileUrl(doc), toFddFileName(doc));
    } catch (error) {
      console.error("Download FDD error:", error);
    }
  };

  const handleCloseReject = () => {
    setDocumentToReject(null);
    setReason("");
  };

  // the modal stays open on failure
  const handleApprove = async () => {
    try {
      const result = await approveFdd(documentToApprove._id).unwrap();
      toast.success(result.message);
      setDocumentToApprove(null);
    } catch {
      // the toast already reported it
    }
  };

  const handleReject = async () => {
    try {
      const result = await rejectFdd({ id: documentToReject._id, reason: reason.trim() }).unwrap();
      toast.success(result.message);
      handleCloseReject();
    } catch {
      // the toast already reported it
    }
  };

  return (
    <article className="flex h-full min-h-0 flex-col">
      <section className="border-b color-border py-4">
        <FddHeading
          heading="FDD Document"
          subheading="Approve, read and download your Franchise Disclosure Documents. Applicants see one only after you approve it."
        />
      </section>

      <section className="mt-6">
        <FddFilter filters={filters} setFilters={setFilters} />
      </section>

      <section className="mt-6 min-h-0 flex-1">
        <FddTable
          documents={documents}
          isLoading={isLoading}
          canApprove
          onView={setDocumentToView}
          onDownload={handleDownload}
          onApprove={setDocumentToApprove}
          onReject={setDocumentToReject}
        />
      </section>

      <DeleteModal
        isOpen={Boolean(documentToApprove)}
        onClose={() => setDocumentToApprove(null)}
        onConfirm={handleApprove}
        isLoading={isApproving}
        icon={<Check size={26} />}
        heading="Approve This FDD"
        text={`Applicants will be able to read and sign “${documentToApprove?.title}” for ${documentToApprove?.state}.`}
        confirmText="Approve"
      />

      <DeleteModal
        isOpen={Boolean(documentToReject)}
        onClose={handleCloseReject}
        onConfirm={handleReject}
        isLoading={isRejecting}
        isDisabled={!reason.trim()}
        icon={<X size={26} />}
        heading="Reject This FDD"
        text="Applicants will not see it. The admin is told what to change and uploads it again."
        confirmText="Reject"
      >
        <ReasonField id="fdd-reject-reason" value={reason} onChange={setReason} placeholder="e.g. Wrong version, use the 2026 FDD" />
      </DeleteModal>

      <Suspense fallback={<Loader className="fixed inset-0 z-50 bg-black/40" />}>
        {documentToView && (
          <FddViewModal
            isOpen={Boolean(documentToView)}
            onClose={() => setDocumentToView(null)}
            document={documentToView}
            onDownload={handleDownload}
          />
        )}
      </Suspense>
    </article>
  );
};

export default FranchisorFdd;
