import { activityApi } from "../apis/admin/activity.apis";
import { franchisorApi } from "../apis/admin/franchisor.apis";
import { dashboardApi } from "../apis/admin/dashboard.apis";
import { franchisorDashboardApi } from "../apis/franchisor/dashboard.apis";
import { agreementApi } from "../apis/shared/agreement.apis";
import { franchiseeApi } from "../apis/shared/franchisee.apis";
import { reportApi } from "../apis/franchisor/report.apis";
import { authApi } from "../apis/shared/auth.apis";
import { fddApi } from "../apis/shared/fdd.apis";
import { moderatorApi } from "../apis/shared/moderator.apis";
import { pipelineApi } from "../apis/shared/pipeline.apis";
import { preferredLocationApi } from "../apis/shared/preferredLocation.apis";
import { areaLockApi } from "../apis/admin/areaLock.apis";
import { supportApi } from "../apis/shared/support.apis";

// every cache a notification can stale
const CACHES = {
  activities: [activityApi, ["Activities"]],
  agreements: [agreementApi, ["Agreements"]],
  adminDashboard: [dashboardApi, ["Dashboard"]],
  franchisorDashboard: [franchisorDashboardApi, ["FranchisorDashboard"]],
  franchisors: [franchisorApi, ["Franchisors", "singleFranchisor"]],
  fdds: [fddApi, ["Fdds", "singleFdd"]],
  franchisees: [franchiseeApi, ["Franchisees", "singleFranchisee"]],
  moderators: [moderatorApi, ["Moderators", "singleModerator"]],
  pipelines: [pipelineApi, ["Pipelines", "singlePipeline", "PipelineRequests"]],
  declinedPipelines: [pipelineApi, ["DeclinedPipelines"]],
  preferredLocations: [preferredLocationApi, ["PreferredLocations"]],
  areaLocks: [areaLockApi, ["AreaLocks"]],
  profile: [authApi, ["Profile"]],
  report: [reportApi, ["Report"]],
  supports: [supportApi, ["Supports", "singleSupport"]],
};

// any notification moves a dashboard number
const ALWAYS = ["activities", "adminDashboard", "franchisorDashboard"];

// the module each notification belongs to
const KIND_CACHES = {
  franchisor_onboarded: ["franchisors"],
  ticket_raised: ["supports"],
  ticket_status_changed: ["supports"],
  fdd_filled: ["fdds", "pipelines"],
  fdd_received: ["fdds"],
  fdd_approved: ["fdds", "franchisors"],
  fdd_rejected: ["fdds"],
  fdd_missing: ["fdds", "pipelines"],
  fdd_expiring: ["fdds"],
  fdd_wait_completed: ["fdds", "franchisees", "pipelines"],
  fdd_reviewed: ["fdds", "franchisees"],
  fdd_refill_requested: ["fdds", "franchisees"],
  account_created: ["franchisors", "moderators"],
  profile_updated: ["profile", "franchisors"],
  pipeline_request_sent: ["pipelines"],
  pipeline_request_filled: ["pipelines"],
  pipeline_request_status_changed: ["pipelines"],
  pipeline_location_assigned: ["pipelines", "franchisees"],
  pipeline_application_received: ["pipelines", "franchisees", "report"],
  pipeline_application_new: ["pipelines", "franchisees", "report"],
  pipeline_new_state_application: ["declinedPipelines"],
  pipeline_application_declined: ["declinedPipelines"],
  franchisor_state_added: ["declinedPipelines"],
  pipeline_stage_changed: ["pipelines", "franchisees", "report", "agreements"],
  agreement_received: ["agreements"],
  agreement_franchisee_signed: ["agreements"],
  agreement_countersign_requested: ["agreements"],
  agreement_franchisor_signed: ["agreements"],
  agreement_sent_back: ["agreements"],
  agreement_completed: ["agreements"],
  preferred_location_requested: ["preferredLocations"],
  preferred_location_approved: ["preferredLocations", "pipelines", "franchisors", "areaLocks"],
  preferred_location_rejected: ["preferredLocations"],
  preferred_location_lock_declined: ["preferredLocations", "areaLocks"],
};

// only screens in view refetch
const refreshForNotification = (dispatch, kind) => {
  const names = [...new Set([...(KIND_CACHES[kind] ?? []), ...ALWAYS])];

  names.forEach((name) => {
    const [api, tags] = CACHES[name];
    dispatch(api.util.invalidateTags(tags));
  });
};

export { KIND_CACHES, refreshForNotification };
