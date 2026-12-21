import { useState } from "react";
import toast from "react-hot-toast";
import PdfPlacementEditor from "../../../../components/global/fdd/PdfPlacementEditor";
import AgreementSignedCopy from "../components/AgreementSignedCopy";
import { useSignAgreementMutation, useUploadSignedAgreementMutation } from "../../../../store/apis/shared/agreement.apis";
import { agreementFileOf } from "../../../../utils/agreementStatus";

// each signature image travels once
const toSignBody = (placements) => {
  const images = [...new Set(placements.filter(({ type }) => type === "signature").map(({ value }) => value))];
  return {
    images,
    placements: placements.map(({ page, xRatio, yRatio, type, value }) => ({
      page,
      xRatio,
      yRatio,
      type,
      value: type === "signature" ? images.indexOf(value) : value,
    })),
  };
};

const toUploadBody = (signedCopy, hasConsented, placements) => {
  const body = new FormData();
  body.append("hasConsented", hasConsented);
  body.append("marks", JSON.stringify(toSignBody(placements)));
  body.append("file", signedCopy);
  return body;
};

const AgreementSignModal = ({ isOpen, onClose, agreement }) => {
  const [hasConsented, setHasConsented] = useState(false);
  const [signedCopy, setSignedCopy] = useState(null);
  const [signAgreement] = useSignAgreementMutation();
  const [uploadSignedAgreement] = useUploadSignedAgreementMutation();

  if (!isOpen || !agreement) return null;

  const handleSave = async (placements) => {
    const { _id: id } = agreement;
    const response = await (
      signedCopy
        ? uploadSignedAgreement({ id, body: toUploadBody(signedCopy, hasConsented, placements) })
        : signAgreement({ id, hasConsented, ...toSignBody(placements) })
    ).unwrap();
    toast.success(response?.message);
    onClose?.();
  };

  return (
    <PdfPlacementEditor
      heading={`Sign ${agreement.title}`}
      fileUrl={agreementFileOf(agreement)?.url}
      saveText="Sign and Submit"
      needsSignature
      isSaveDisabled={!hasConsented}
      uploadedFile={signedCopy}
      sideActions={<AgreementSignedCopy agreement={agreement} file={signedCopy} onFileChange={setSignedCopy} />}
      onSave={handleSave}
      onClose={onClose}
    >
      {agreement.sendBackReason && (
        <p className="rounded-xl bg-moderator px-4 py-2 text-sm text-tertiary">
          Sent back to sign again: {agreement.sendBackReason}
        </p>
      )}

      <label className="flex cursor-pointer items-start gap-3 text-sm text-tertiary">
        <input
          type="checkbox"
          name="hasConsented"
          checked={hasConsented}
          onChange={(event) => setHasConsented(event.target.checked)}
          className="mt-0.5 h-4 w-4 shrink-0 accent-(--color-primary)"
        />
        I have read this agreement and I agree to sign it electronically. My name, the time and my IP address are saved
        with my signature.
      </label>
    </PdfPlacementEditor>
  );
};

export default AgreementSignModal;
