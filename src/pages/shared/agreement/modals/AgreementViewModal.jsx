import { CircleCheck, CircleDashed, Download, X } from "lucide-react";
import PdfDocumentView from "../../../../components/global/fdd/PdfDocumentView";
import Badge from "../../../../components/shared/Badge";
import Button from "../../../../components/shared/Button";
import { AGREEMENT_ACTIONS, agreementFileOf, agreementStatusOf } from "../../../../utils/agreementStatus";
import { formatChatDateTime } from "../../../../utils/formatTime";

// fits beside the steps
const PAGE_WIDTH = 560;

const signedStep = (signature) => ({
  at: signature?.signedAt,
  ip: signature?.ip,
  isUploaded: signature?.method === "uploaded",
});

const stepsOf = ({ createdAt, franchiseeSignature, franchisorSignature, completedAt, applicant, franchisor }) => [
  { label: "Sent to the franchisee", at: createdAt },
  { label: "Franchisee signed", name: applicant?.fullName, ...signedStep(franchiseeSignature) },
  { label: "Franchisor signed", name: franchisor?.fullName, ...signedStep(franchisorSignature) },
  { label: "Final copy sent to both", at: completedAt },
];

const AgreementViewModal = ({ isOpen, onClose, agreement, actions = [], onAction, onDownload }) => {
  if (!isOpen || !agreement) return null;

  const { label, color } = agreementStatusOf(agreement.status);
  const reason = agreement.cancelReason || agreement.sendBackReason;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-4 py-4">
      <article className="flex max-h-[90vh] w-full max-w-5xl flex-col rounded-2xl bg-white shadow-xl">
        <header className="flex items-start justify-between gap-4 border-b color-border p-6">
          <div className="min-w-0">
            <h2 className="wrap-break-word text-xl font-semibold text-tertiary">{agreement.title}</h2>
            <p className="mt-1 text-sm text-muted">
              {agreement.applicant?.fullName} and {agreement.franchisor?.fullName}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="shrink-0 rounded-full p-1 text-gray-500 hover:bg-gray-100"
          >
            <X size={20} />
          </button>
        </header>

        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto p-4 lg:flex-row lg:overflow-hidden">
          {/* Where it stands */}
          <aside className="flex shrink-0 flex-col gap-4 lg:w-72 lg:overflow-y-auto">
            <Badge text={label} dotColor={color} className="self-start" />

            {reason && (
              <p className="wrap-break-word rounded-xl bg-moderator px-4 py-2 text-sm text-tertiary">Reason: {reason}</p>
            )}

            <ol className="flex flex-col gap-4">
              {stepsOf(agreement).map((step) => (
                <li key={step.label} className="flex items-start gap-3">
                  {step.at ? (
                    <CircleCheck size={18} className="mt-0.5 shrink-0 text-revenue" />
                  ) : (
                    <CircleDashed size={18} className="mt-0.5 shrink-0 text-muted" />
                  )}

                  <div className="min-w-0">
                    <p className="text-sm font-medium text-tertiary">{step.label}</p>
                    {step.name && <p className="wrap-break-word text-xs text-secondary">{step.name}</p>}
                    <p className="text-xs text-muted">{step.at ? formatChatDateTime(step.at) : "Not yet"}</p>
                    {step.isUploaded && <p className="text-xs font-medium text-primary">Uploaded a signed copy</p>}
                    {step.ip && <p className="wrap-break-word text-xs text-muted">IP address: {step.ip}</p>}
                  </div>
                </li>
              ))}
            </ol>
          </aside>

          {/* The document itself */}
          <section className="min-h-0 flex-1 overflow-auto rounded-xl bg-muted p-4">
            <PdfDocumentView file={agreementFileOf(agreement)?.url} width={PAGE_WIDTH} />
          </section>
        </div>

        <footer className="flex flex-col gap-3 border-t color-border p-4 sm:flex-row sm:flex-wrap sm:justify-end">
          <Button
            variant="bare"
            size="sm"
            icon={<Download size={16} />}
            onClick={() => onDownload(agreement)}
            className="border color-border bg-white text-sm text-cancel"
          >
            Download
          </Button>

          {/* the main action comes last */}
          {actions.toReversed().map((action, index) => {
            const { label: actionLabel, icon: Icon, isDanger } = AGREEMENT_ACTIONS[action];
            const isMain = index === actions.length - 1 && !isDanger;
            return (
              <Button
                key={action}
                size="sm"
                variant={isMain ? "primary" : "bare"}
                icon={<Icon size={16} />}
                onClick={() => onAction(action, agreement)}
                className={isMain ? "text-sm" : `border color-border bg-white text-sm ${isDanger ? "text-remove" : "text-cancel"}`}
              >
                {isDanger ? `${actionLabel} Agreement` : actionLabel}
              </Button>
            );
          })}
        </footer>
      </article>
    </div>
  );
};

export default AgreementViewModal;
