import { agreementFileOf } from "./agreementStatus";
import { downloadFile } from "./downloadFile";

// remembered per file, on this browser
const storageKey = (agreement) => `agreement-downloaded:${agreementFileOf(agreement)?.url}`;

const hasDownloadedAgreement = (agreement) => localStorage.getItem(storageKey(agreement)) === "true";

const downloadAgreement = async (agreement) => {
  const file = agreementFileOf(agreement);
  await downloadFile(file?.url, file?.name);
  localStorage.setItem(storageKey(agreement), "true");
};

export { downloadAgreement, hasDownloadedAgreement };
