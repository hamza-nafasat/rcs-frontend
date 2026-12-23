import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { getEnv } from "../../../configs/env";

export const preferredLocationApi = createApi({
  reducerPath: "preferredLocationApi",

  baseQuery: fetchBaseQuery({ baseUrl: `${getEnv("VITE_SERVER_URL")}/api/preferred-locations`, credentials: "include" }),
  tagTypes: ["PreferredLocations"],
  endpoints: (builder) => ({
    /////
    getPreferredLocations: builder.query({
      query: (pipeline) => ({ url: "", params: { pipeline } }),
      providesTags: ["PreferredLocations"],
    }),
    /////
    createPreferredLocation: builder.mutation({
      query: (body) => ({ url: "", method: "POST", body }),
      invalidatesTags: ["PreferredLocations"],
    }),
    /////
    withdrawPreferredLocation: builder.mutation({
      query: (id) => ({ url: `/${encodeURIComponent(id)}/withdraw`, method: "PATCH" }),
      invalidatesTags: ["PreferredLocations"],
    }),
    /////
    declineLockedLocation: builder.mutation({
      query: ({ lockId, reason }) => ({
        url: `/locks/${encodeURIComponent(lockId)}/decline`,
        method: "PATCH",
        body: { reason },
      }),
      invalidatesTags: ["PreferredLocations"],
    }),
    /////
    approvePreferredLocation: builder.mutation({
      query: (id) => ({ url: `/${encodeURIComponent(id)}/approve`, method: "PATCH" }),
      invalidatesTags: ["PreferredLocations"],
    }),
    /////
    rejectPreferredLocation: builder.mutation({
      query: ({ id, reason }) => ({ url: `/${encodeURIComponent(id)}/reject`, method: "PATCH", body: { reason } }),
      invalidatesTags: ["PreferredLocations"],
    }),
  }),
});

export const {
  useGetPreferredLocationsQuery,
  useCreatePreferredLocationMutation,
  useWithdrawPreferredLocationMutation,
  useDeclineLockedLocationMutation,
  useApprovePreferredLocationMutation,
  useRejectPreferredLocationMutation,
} = preferredLocationApi;
