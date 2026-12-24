import { useState } from "react";
import { Navigate, useSearchParams } from "react-router-dom";
import PipelineApplicantProgress from "../../../components/global/pipeline/PipelineApplicantProgress";
import PipelineRequestTable from "../../../components/global/pipeline/PipelineRequestTable";
import PipelineRequestModal from "../../../components/global/pipeline/PipelineRequestModal";
import PipelineRequestFillModal from "../../../components/global/pipeline/PipelineRequestFillModal";
import PipelinePreferredLocations from "../../../components/global/pipeline/PipelinePreferredLocations";
import ApplicationScorecardSection from "./components/ApplicationScorecardSection";
import { toResponseFormData } from "../../../utils/pipelineRequest";
import { PIPELINE_STAGES } from "../../../utils/pipelineStage";
import { REQUEST_STATUSES } from "../../../utils/requestStatus";
import { useGetAllFddsQuery } from "../../../store/apis/shared/fdd.apis";
import {
  useGetAllPipelinesQuery,
  useGetPipelineRequestsQuery,
  useRespondToPipelineRequestMutation,
} from "../../../store/apis/shared/pipeline.apis";

const Application = () => {
  const { data, isLoading } = useGetAllPipelinesQuery();

  // nothing here until the fdd wait is done
  const { data: fddData, isLoading: isLoadingFdds } = useGetAllFddsQuery();
  const hasSignedFdd = (fddData?.data ?? []).some((document) => document?.myFill?.isWaitOver);

  // an applicant owns one application
  const application = data?.data?.[0];

  const { data: requestsData, isFetching: isLoadingRequests } = useGetPipelineRequestsQuery(application?._id, {
    skip: !application?._id,
  });
  const [respondToPipelineRequest] = useRespondToPipelineRequestMutation();

  const [viewId, setViewId] = useState(null);
  const [fillId, setFillId] = useState(null);
  // the payment email opens it
  const [searchParams, setSearchParams] = useSearchParams();
  const uploadId = searchParams.get("upload");

  if (isLoading || isLoadingFdds)
    return <p className="p-6 text-center text-secondary">Loading your application…</p>;
  if (!hasSignedFdd) return <Navigate to="/dashboard/user/fdd" replace />;
  if (!application) return <p className="p-6 text-center text-secondary">No application submitted yet.</p>;

  const requests = requestsData?.data ?? [];

  // the open rows follow the list
  const requestToView = requests.find((request) => request._id === viewId) ?? null;
  const requestToFill =
    requests.find((request) => request._id === fillId) ??
    requests.find((request) => request._id === uploadId && request.status === REQUEST_STATUSES.PENDING) ??
    null;

  const handleCloseFill = () => {
    setFillId(null);
    if (uploadId) setSearchParams({}, { replace: true });
  };

  // the modal stays open on failure
  const handleFillRequest = (form) =>
    respondToPipelineRequest({ id: application._id, requestId: requestToFill?._id, body: toResponseFormData(form) }).unwrap();

  return (
    <article className="flex flex-col gap-6">
      <PipelineApplicantProgress currentStage={application.stage} />

      <ApplicationScorecardSection application={application} />

      {/* Read only once approved */}
      {[PIPELINE_STAGES.ASSIGN_LOCATION, PIPELINE_STAGES.APPROVED].includes(application.stage) && (
        <PipelinePreferredLocations
          pipelineId={application._id}
          variant="franchisee"
          isReadOnly={application.stage === PIPELINE_STAGES.APPROVED}
        />
      )}

      {/* Requests the admin sent */}
      <PipelineRequestTable
        requests={requests}
        isLoading={isLoadingRequests}
        heading="Document Requests"
        subheading="Documents the admin asked you to provide"
        emptyText="No requests from the admin yet"
        onView={(request) => setViewId(request._id)}
        onUpload={(request) => setFillId(request._id)}
      />

      <PipelineRequestModal
        isOpen={Boolean(requestToView)}
        onClose={() => setViewId(null)}
        request={requestToView}
        canFill
        onFill={() => setFillId(viewId)}
      />

      {/* the key clears the last form */}
      <PipelineRequestFillModal
        key={requestToFill?._id}
        isOpen={Boolean(requestToFill)}
        onClose={handleCloseFill}
        onSubmit={handleFillRequest}
        request={requestToFill}
      />
    </article>
  );
};

export default Application;
