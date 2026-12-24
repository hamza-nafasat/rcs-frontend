import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { getEnv } from "../../../configs/env";

export const franchisorApi = createApi({
  reducerPath: "franchisorApi",

  baseQuery: fetchBaseQuery({ baseUrl: `${getEnv("VITE_SERVER_URL")}/api/admin/franchisors`, credentials: "include" }),
  tagTypes: ["Franchisors", "singleFranchisor"],
  endpoints: (builder) => ({
    /////
    getAllFranchisors: builder.query({
      query: () => "",
      providesTags: ["Franchisors"],
    }),
    /////
    getFranchisorById: builder.query({
      query: (id) => `/${encodeURIComponent(id)}`,
      providesTags: (_result, _error, id) => [{ type: "singleFranchisor", id }],
    }),
    /////
    inviteFranchisor: builder.mutation({
      query: (body) => ({ url: "/invite", method: "POST", body }),
      invalidatesTags: ["Franchisors"],
    }),
    /////
    resendFranchisorInvite: builder.mutation({
      query: (id) => ({ url: `/resend-invite/${encodeURIComponent(id)}`, method: "POST" }),
    }),
    /////
    updateFranchisor: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/${encodeURIComponent(id)}`, method: "PATCH", body }),
      invalidatesTags: (_result, _error, { id }) => ["Franchisors", { type: "singleFranchisor", id }],
    }),
    /////
    assignFranchisorModerator: builder.mutation({
      query: ({ id, moderatorId }) => ({ url: `/${encodeURIComponent(id)}/moderator`, method: "PATCH", body: { moderatorId } }),
      invalidatesTags: (_result, _error, { id }) => ["Franchisors", { type: "singleFranchisor", id }],
    }),
    /////
    deleteFranchisor: builder.mutation({
      query: (id) => ({ url: `/${encodeURIComponent(id)}`, method: "DELETE" }),
      invalidatesTags: ["Franchisors"],
    }),
  }),
});

export const {
  useGetAllFranchisorsQuery,
  useGetFranchisorByIdQuery,
  useInviteFranchisorMutation,
  useResendFranchisorInviteMutation,
  useUpdateFranchisorMutation,
  useAssignFranchisorModeratorMutation,
  useDeleteFranchisorMutation,
} = franchisorApi;
