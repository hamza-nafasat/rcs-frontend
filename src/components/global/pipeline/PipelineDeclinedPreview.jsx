import { useNavigate } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import Button from "../../shared/Button";
import PipelineDeclinedTable from "./PipelineDeclinedTable";
import { titleCase } from "../../../utils/titleCase";

// the newest come first
const PREVIEW_ROWS = 5;

const PipelineDeclinedPreview = ({ applications = [], isLoading = false, showBrand = false, className = "" }) => {
  const navigate = useNavigate();

  // "new york" reads as "New York"
  const rows = applications.slice(0, PREVIEW_ROWS).map((row) => ({ ...row, state: titleCase(row?.state) }));

  return (
    <section className={`flex flex-col gap-4 ${className}`}>
      <h2 className="heading-lg text-tertiary">Declined by Location</h2>

      <PipelineDeclinedTable
        applications={rows}
        isLoading={isLoading}
        showBrand={showBrand}
        isPaginated={false}
      />

      {applications.length > 0 && (
        <Button
          size="sm"
          icon={<ChevronRight size={16} />}
          onClick={() => navigate("declined")}
          className="self-end text-sm font-medium"
        >
          Load More
        </Button>
      )}
    </section>
  );
};

export default PipelineDeclinedPreview;
