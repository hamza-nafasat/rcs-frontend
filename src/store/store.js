import { configureStore } from "@reduxjs/toolkit";
import { franchisorApi } from "./apis/admin/franchisor.apis";
import { authApi } from "./apis/shared/auth.apis";
import { fddApi } from "./apis/shared/fdd.apis";
import { messageApi } from "./apis/shared/message.apis";
import { moderatorApi } from "./apis/shared/moderator.apis";
import { notificationApi } from "./apis/shared/notification.apis";
import { agreementApi } from "./apis/shared/agreement.apis";
import { areaLockApi } from "./apis/admin/areaLock.apis";
import { activityApi } from "./apis/admin/activity.apis";
import { dashboardApi } from "./apis/admin/dashboard.apis";
import { franchisorDashboardApi } from "./apis/franchisor/dashboard.apis";
import { franchiseeApi } from "./apis/shared/franchisee.apis";
import { reportApi } from "./apis/franchisor/report.apis";
import { pipelineApi } from "./apis/shared/pipeline.apis";
import { preferredLocationApi } from "./apis/shared/preferredLocation.apis";
import { supportApi } from "./apis/shared/support.apis";
import { apiErrorToast, resetOnUserChange } from "./utils/store.utils";

export const store = configureStore({
  reducer: {
    [authApi.reducerPath]: authApi.reducer,
    [franchisorApi.reducerPath]: franchisorApi.reducer,
    [fddApi.reducerPath]: fddApi.reducer,
    [messageApi.reducerPath]: messageApi.reducer,
    [moderatorApi.reducerPath]: moderatorApi.reducer,
    [notificationApi.reducerPath]: notificationApi.reducer,
    [agreementApi.reducerPath]: agreementApi.reducer,
    [areaLockApi.reducerPath]: areaLockApi.reducer,
    [activityApi.reducerPath]: activityApi.reducer,
    [dashboardApi.reducerPath]: dashboardApi.reducer,
    [franchisorDashboardApi.reducerPath]: franchisorDashboardApi.reducer,
    [franchiseeApi.reducerPath]: franchiseeApi.reducer,
    [reportApi.reducerPath]: reportApi.reducer,
    [pipelineApi.reducerPath]: pipelineApi.reducer,
    [preferredLocationApi.reducerPath]: preferredLocationApi.reducer,
    [supportApi.reducerPath]: supportApi.reducer,
  },

  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware().concat(
      authApi.middleware,
      franchisorApi.middleware,
      fddApi.middleware,
      messageApi.middleware,
      moderatorApi.middleware,
      notificationApi.middleware,
      agreementApi.middleware,
      areaLockApi.middleware,
      activityApi.middleware,
      dashboardApi.middleware,
      franchisorDashboardApi.middleware,
      franchiseeApi.middleware,
      reportApi.middleware,
      pipelineApi.middleware,
      preferredLocationApi.middleware,
      supportApi.middleware,
      apiErrorToast,
      resetOnUserChange,
    ),
});
