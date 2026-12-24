import { useState } from "react";
import toast from "react-hot-toast";
import { Eye, FileSignature } from "lucide-react";
import DataTable from "../../../../components/global/DataTable";
import Badge from "../../../../components/shared/Badge";
import Button from "../../../../components/shared/Button";
import ActionMenu from "../../../../components/shared/ActionMenu";
import FranchiseeFddModal from "../../../../components/modals/FranchiseeFddModal";
import { useGetPipelineFddsQuery } from "../../../../store/apis/shared/pipeline.apis";
import { useResetFddFillMutation, useReviewFddFillMutation } from "../../../../store/apis/shared/fdd.apis";
import { canReviewFill, signStatusOf, waitLabelOf } from "../../../../utils/fddFill";
import { downloadFile } from "../../../../utils/downloadFile";
import { formatDate } from "../../../../utils/formatTime";

const buildColumns = ({ onView }) => [
  {
    name: "Document",
    selector: (row) => row.fddName ?? "",
    cell: (row) => <p className="wrap-break-word font-semibold text-subject">{row.fddName ?? "—"}</p>,
  },
  {
    name: "State",
    selector: (row) => row.state ?? "",
    cell: (row) => <p className="text-tablecell">{row.state ?? "—"}</p>,
  },
  {
    name: "Status",
    selector: (row) => row.status,
    cell: (row) => {
      const { label, color } = signStatusOf(row);
      return <Badge text={label} dotColor={color} />;
    },
  },
  {
    name: "Signed On",
    selector: (row) => row.filledAt,
    sortable: true,
    cell: (row) => (
      <div className="min-w-0">
        <p className="text-tablecell">{formatDate(row.filledAt)}</p>
        <p className="text-xs text-muted">{waitLabelOf(row) || "Waiting period over"}</p>
      </div>
    ),
  },
  {
    name: "Actions",
    minWidth: "130px",
    cell: (row) => (
      <ActionMenu>
        <Button variant="menuItem" onClick={() => onView(row)}>
          <Eye size={16} className="mt-0.5" />
          View FDD
        </Button>
      </ActionMenu>
    ),
    ignoreRowClick: true,
    allowOverflow: true,
  },
];

// the applicant's signed fdd copies
const PipelineFddTable = ({ pipelineId, applicant, className = "" }) => {
  const { data, isFetching, refetch } = useGetPipelineFddsQuery(pipelineId, { skip: !pipelineId });
  const [reviewFddFill, { isLoading: isReviewing }] = useReviewFddFillMutation();
  const [resetFddFill, { isLoading: isResetting }] = useResetFddFillMutation();
  const [fillToView, setFillToView] = useState(null);

  const fills = data?.data ?? [];

  const handleDone = (response) => {
    toast.success(response?.message);
    refetch();
    setFillToView(null);
  };

  const handleReview = async (reviewStatus) => {
    try {
      handleDone(await reviewFddFill({ fillId: fillToView?._id, reviewStatus }).unwrap());
    } catch (error) {
      console.error("Review signed FDD error:", error);
    }
  };

  const handleAskRefill = async () => {
    try {
      handleDone(await resetFddFill(fillToView?._id).unwrap());
    } catch (error) {
      console.error("Ask refill error:", error);
    }
  };

  const handleDownload = async (fill) => {
    try {
      await downloadFile(fill?.file?.url, fill?.file?.name ?? "signed-fdd.pdf");
    } catch (error) {
      console.error("Download signed FDD error:", error);
    }
  };

  return (
    <section className={`flex flex-col gap-4 rounded-2xl border color-border bg-white p-5 ${className}`}>
      <header className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-info">
          <FileSignature size={18} className="text-info" />
        </span>

        <div className="min-w-0">
          <h2 className="heading-lg text-tertiary">FDD Documents</h2>
          <p className="text-xs text-secondary">FDDs this applicant has signed</p>
        </div>
      </header>

      <DataTable
        columns={buildColumns({ onView: setFillToView })}
        data={fills}
        isLoading={isFetching}
        pagination
        noDataComponent={<p className="py-8 text-sm text-secondary">The applicant has not signed an FDD yet</p>}
      />

      {/* the modal reads a franchisee */}
      <FranchiseeFddModal
        isOpen={Boolean(fillToView)}
        onClose={() => setFillToView(null)}
        franchisee={fillToView && { ...applicant, fddWait: fillToView }}
        // judged only once the wait ends
        canReview={canReviewFill(fillToView)}
        isSaving={isReviewing || isResetting}
        onReview={handleReview}
        onAskRefill={handleAskRefill}
        onDownload={handleDownload}
      />
    </section>
  );
};

export default PipelineFddTable;
