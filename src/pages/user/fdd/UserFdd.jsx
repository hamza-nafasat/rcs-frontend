import { lazy, Suspense, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CircleCheck, CircleX, FileClock, MessageSquare } from "lucide-react";
import toast from "react-hot-toast";
import DashboardHeading from "../../../components/global/DashboardHeading";
import FddTable from "../../../components/global/FddTable";
import Button from "../../../components/shared/Button";
import Loader from "../../../components/shared/Loader";
import { downloadFile } from "../../../utils/downloadFile";
import { toFilledFormData, toFddFileName, toFddFileUrl } from "../../../utils/fddRequest";
import { useFillFddMutation, useGetAllFddsQuery } from "../../../store/apis/shared/fdd.apis";
import { useAuthUser } from "../../../routes/useAuthUser";
import { dayWord } from "../../../utils/fddFill";
import { titleCase } from "../../../utils/titleCase";

// pdf code loads when opened
const FddViewModal = lazy(() => import("../../../components/modals/FddViewModal"));
const FddFillModal = lazy(() => import("../../../components/modals/FddFillModal"));

// what the applicant asks the admin for
const askAdminDraft = (state) =>
  `Hi, I applied for a franchise in ${state}. I cannot see the Franchise Disclosure Document ` +
  `for ${state} in my account yet. Could you add it so I can read and sign it?`;

// what the banner says at each step
const WAIT_BANNERS = {
  waiting: {
    icon: FileClock,
    color: "text-muted",
    heading: "Waiting period in progress",
    text: "We have to wait 14 days from signing before the next step.",
  },
  over: {
    icon: CircleCheck,
    color: "text-revenue",
    heading: "Your waiting period is over",
    text: "Your application can move forward now.",
  },
  approved: {
    icon: CircleCheck,
    color: "text-revenue",
    heading: "Your signed FDD was approved",
    text: "Your application can move forward now.",
  },
  rejected: {
    icon: CircleX,
    color: "text-remove",
    heading: "Your signed FDD was rejected",
    text: "Message the admin to ask what needs to change.",
  },
};

const bannerOf = (wait) => WAIT_BANNERS[wait?.reviewStatus] ?? (wait?.isWaitOver ? WAIT_BANNERS.over : WAIT_BANNERS.waiting);

const UserFdd = () => {
  const navigate = useNavigate();
  const { user } = useAuthUser();

  // the api sends only this applicant's state
  const { data, isLoading } = useGetAllFddsQuery();
  const [fillFdd] = useFillFddMutation();
  const [documentToView, setDocumentToView] = useState(null);
  const [documentToFill, setDocumentToFill] = useState(null);

  const documents = data?.data ?? [];
  const hasNoDocument = !isLoading && documents.length === 0;

  // the countdown runs from the first signing
  const wait = documents.find((document) => document?.myFill)?.myFill;
  const { icon: BannerIcon, color, heading, text } = bannerOf(wait);
  const state = titleCase(user?.state) || "your state";

  // opens the admin chat with the message ready
  const handleAskAdmin = () =>
    navigate("/dashboard/user/messages", { state: { askAdmin: { draft: askAdminDraft(state) } } });

  const handleSaveFilled = async (filledFile) => {
    const response = await fillFdd({
      id: documentToFill?._id,
      body: toFilledFormData(filledFile, documentToFill),
    }).unwrap();
    toast.success(response?.message);
    setDocumentToFill(null);
  };

  const handleDownload = async (document) => {
    try {
      await downloadFile(toFddFileUrl(document), toFddFileName(document));
    } catch (error) {
      console.error("Download FDD error:", error);
    }
  };

  return (
    <article className="flex h-full min-h-0 flex-col">
      <section className="border-b color-border py-4">
        <DashboardHeading
          heading="FDD Document"
          subheading="Read and sign the Franchise Disclosure Document for your state."
        />
      </section>

      {hasNoDocument ? (
        <section className="mt-6 flex min-h-0 flex-1 items-center justify-center rounded-2xl border color-border bg-white p-8">
          <div className="max-w-md text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-muted">
              <FileClock size={24} className="text-secondary" />
            </span>

            <h2 className="mt-4 text-base font-semibold text-tertiary">Nothing to sign yet</h2>

            <p className="mt-2 text-sm text-secondary">
              There is no Franchise Disclosure Document for {state} in your account. An admin has to add it before
              you can read and sign it.
            </p>

            <Button
              icon={<MessageSquare size={16} />}
              className="mt-6 px-5"
              onClick={handleAskAdmin}
            >
              Ask the Admin
            </Button>
          </div>
        </section>
      ) : (
        <>
          {wait && (
            <section className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border color-border bg-white p-5">
              <div className="min-w-0">
                <h2 className="flex items-center gap-2 text-sm font-semibold text-tertiary">
                  <BannerIcon size={16} className={`shrink-0 ${color}`} />
                  {heading}
                </h2>

                <p className="mt-1 text-sm text-secondary">
                  You signed on {new Date(wait.filledAt).toLocaleDateString()}. {text}
                </p>

                {wait.isEditable && (
                  <p className="mt-1 text-xs text-muted">
                    You can still replace your signed copy until{" "}
                    {new Date(wait.editableUntil).toLocaleString()}.
                  </p>
                )}
              </div>

              {!wait.isWaitOver && (
                <div className="shrink-0 text-right">
                  <p className="text-2xl font-bold text-primary">{dayWord(wait.daysRemaining)}</p>
                  <p className="text-xs text-muted">remaining</p>
                </div>
              )}
            </section>
          )}

          <section className="mt-6 min-h-0 flex-1">
            <FddTable
              documents={documents}
              isLoading={isLoading}
              canFill
              onView={setDocumentToView}
              onFill={setDocumentToFill}
              onDownload={handleDownload}
            />
          </section>
        </>
      )}

      <Suspense fallback={<Loader className="fixed inset-0 z-50 bg-black/40" />}>
        {documentToView && (
          <FddViewModal
            isOpen={Boolean(documentToView)}
            onClose={() => setDocumentToView(null)}
            document={documentToView}
            onDownload={handleDownload}
          />
        )}

        {documentToFill && (
          <FddFillModal
            isOpen={Boolean(documentToFill)}
            onClose={() => setDocumentToFill(null)}
            document={documentToFill}
            onSave={handleSaveFilled}
          />
        )}
      </Suspense>
    </article>
  );
};

export default UserFdd;
