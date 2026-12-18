import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { PIPELINE_STAGE } from "../../../utils/pipelineStage";

// count applications per stage
const countByStage = (applications = []) =>
  applications.reduce((counts, application) => {
    const stage = application?.stage;
    return { ...counts, [stage]: (counts[stage] ?? 0) + 1 };
  }, {});

const PipelineStageOverview = ({ applications = [], declinedCount = 0, className = "" }) => {
  const counts = countByStage(applications);

  return (
    <section className={`flex flex-col gap-4 rounded-2xl bg-white p-5 shadow-sm ${className}`}>
      <h2 className="heading-lg text-tertiary">Pipeline Stage Overview</h2>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        {Object.entries(PIPELINE_STAGE).map(([stage, { label, color, bg }]) => (
          <div
            key={stage}
            style={{ backgroundColor: bg }}
            className="flex flex-col items-center justify-center rounded-xl p-5 text-center"
          >
            <h3 className="text-2xl font-semibold" style={{ color }}>
              {counts[stage] ?? 0}
            </h3>
            <p className="mt-1 text-sm" style={{ color }}>
              {label}
            </p>
          </div>
        ))}

        {/* declined before any stage */}
        <Link
          to="declined"
          className="flex flex-col items-center justify-center rounded-xl bg-gray-100 p-5 text-center text-secondary transition hover:bg-gray-200"
        >
          <h3 className="text-2xl font-semibold">{declinedCount}</h3>
          <p className="mt-1 flex items-center gap-1 text-sm">
            Declined by Location
            <ChevronRight size={14} className="shrink-0" />
          </p>
        </Link>
      </div>
    </section>
  );
};

export default PipelineStageOverview;
