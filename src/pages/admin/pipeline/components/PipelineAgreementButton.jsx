import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileText, Upload } from "lucide-react";
import Button from "../../../../components/shared/Button";
import PipelineAgreementUploadModal from "../modals/PipelineAgreementUploadModal";
import { useGetAllAgreementsQuery } from "../../../../store/apis/shared/agreement.apis";
import { agreementStatusOf } from "../../../../utils/agreementStatus";

// upload first, then open it
const PipelineAgreementButton = ({ pipelineId, applicantName }) => {
  const navigate = useNavigate();
  const { data, isLoading } = useGetAllAgreementsQuery(undefined, { refetchOnMountOrArgChange: true });
  const [isUploadOpen, setIsUploadOpen] = useState(false);

  if (isLoading) return null;

  const agreement = (data?.data ?? []).find(({ pipeline, isActive }) => isActive && pipeline?._id === pipelineId);

  if (agreement)
    return (
      <div className="flex flex-col items-start gap-1 sm:items-end">
        <Button
          size="sm"
          icon={<FileText size={16} />}
          onClick={() => navigate(`/dashboard/admin/agreements?open=${agreement._id}`)}
          className="text-xs font-semibold"
        >
          Open Agreement
        </Button>
        <p className="text-xs text-secondary">{agreementStatusOf(agreement.status).label}</p>
      </div>
    );

  return (
    <>
      <Button size="sm" icon={<Upload size={16} />} onClick={() => setIsUploadOpen(true)} className="text-xs font-semibold">
        Upload Agreement
      </Button>

      {isUploadOpen && (
        <PipelineAgreementUploadModal
          isOpen={isUploadOpen}
          onClose={() => setIsUploadOpen(false)}
          pipelineId={pipelineId}
          applicantName={applicantName}
        />
      )}
    </>
  );
};

export default PipelineAgreementButton;
