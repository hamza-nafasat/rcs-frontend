import { useState } from "react";
import { useNavigate } from "react-router-dom";
import PipelineHeading from "../../../components/global/PipelineHeading";
import PipelineFilter from "../../../components/global/pipeline/PipelineFilter";
import PipelineStageOverview from "../../../components/global/pipeline/PipelineStageOverview";
import PipelineTable from "../../../components/global/pipeline/PipelineTable";
import PipelineDeclinedPreview from "../../../components/global/pipeline/PipelineDeclinedPreview";
import { filterApplications, PIPELINE_INITIAL_FILTERS, territoriesOf } from "../../../utils/pipelineFilters";
import { useGetAllPipelinesQuery, useGetDeclinedPipelinesQuery } from "../../../store/apis/shared/pipeline.apis";

const AdminPipeline = () => {
  const navigate = useNavigate();
  const { data, isLoading } = useGetAllPipelinesQuery();
  const { data: declinedData, isLoading: isLoadingDeclined } = useGetDeclinedPipelinesQuery();
  const [filters, setFilters] = useState(PIPELINE_INITIAL_FILTERS);

  const applications = data?.data ?? [];

  return (
    <article className="flex flex-col gap-4">
      <PipelineHeading
        heading="Franchise Pipeline"
        subheading="Every applicant scored automatically against your criteria"
      />

      <PipelineFilter filters={filters} setFilters={setFilters} territories={territoriesOf(applications)} />

      <PipelineStageOverview applications={applications} declinedCount={declinedData?.data?.length} />

      <PipelineTable
        applications={filterApplications(applications, filters)}
        isLoading={isLoading}
        onRowClick={(row) => navigate(`/dashboard/admin/pipeline/${row?._id}`)}
      />

      <PipelineDeclinedPreview
        applications={declinedData?.data}
        isLoading={isLoadingDeclined}
        showBrand
      />
    </article>
  );
};

export default AdminPipeline;
