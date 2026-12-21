import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { getEnv } from "../../../configs/env";

export const agreementApi = createApi({
  reducerPath: "agreementApi",

  baseQuery: fetchBaseQuery({ baseUrl: `${getEnv("VITE_SERVER_URL")}/api/agreements`, credentials: "include" }),
  tagTypes: ["Agreements"],
  endpoints: (builder) => ({
    /////
    getAllAgreements: builder.query({
      query: () => "",
      providesTags: ["Agreements"],
    }),
    /////
    createAgreement: builder.mutation({
      query: (body) => ({ url: "", method: "POST", body }),
      invalidatesTags: ["Agreements"],
    }),
    /////
    signAgreement: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/${encodeURIComponent(id)}/sign`, method: "POST", body }),
      invalidatesTags: ["Agreements"],
    }),
    /////
    uploadSignedAgreement: builder.mutation({
      query: ({ id, body }) => ({ url: `/${encodeURIComponent(id)}/sign-upload`, method: "POST", body }),
      invalidatesTags: ["Agreements"],
    }),
    /////
    sendAgreementToFranchisor: builder.mutation({
      query: ({ id }) => ({ url: `/${encodeURIComponent(id)}/send-to-franchisor`, method: "PATCH" }),
      invalidatesTags: ["Agreements"],
    }),
    /////
    sendAgreementBack: builder.mutation({
      query: ({ id, reason }) => ({ url: `/${encodeURIComponent(id)}/send-back`, method: "PATCH", body: { reason } }),
      invalidatesTags: ["Agreements"],
    }),
    /////
    cancelAgreement: builder.mutation({
      query: ({ id, reason }) => ({ url: `/${encodeURIComponent(id)}/cancel`, method: "PATCH", body: { reason } }),
      invalidatesTags: ["Agreements"],
    }),
    /////
    notifyAgreement: builder.mutation({
      query: ({ id, isResend }) => ({ url: `/${encodeURIComponent(id)}/notify`, method: "POST", body: { isResend } }),
      invalidatesTags: ["Agreements"],
    }),
  }),
});

export const {
  useGetAllAgreementsQuery,
  useCreateAgreementMutation,
  useSignAgreementMutation,
  useUploadSignedAgreementMutation,
  useSendAgreementToFranchisorMutation,
  useSendAgreementBackMutation,
  useCancelAgreementMutation,
  useNotifyAgreementMutation,
} = agreementApi;
