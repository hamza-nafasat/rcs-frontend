import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { getEnv } from "../../../configs/env";

export const areaLockApi = createApi({
  reducerPath: "areaLockApi",

  baseQuery: fetchBaseQuery({ baseUrl: `${getEnv("VITE_SERVER_URL")}/api/admin/area-locks`, credentials: "include" }),
  tagTypes: ["AreaLocks"],
  endpoints: (builder) => ({
    /////
    getAreaLocks: builder.query({
      query: () => "",
      providesTags: ["AreaLocks"],
    }),
    /////
    createAreaLock: builder.mutation({
      query: (body) => ({ url: "", method: "POST", body }),
      invalidatesTags: ["AreaLocks"],
    }),
    /////
    releaseAreaLock: builder.mutation({
      query: ({ id, reason }) => ({ url: `/${encodeURIComponent(id)}/release`, method: "PATCH", body: { reason } }),
      invalidatesTags: ["AreaLocks"],
    }),
  }),
});

export const { useGetAreaLocksQuery, useCreateAreaLockMutation, useReleaseAreaLockMutation } = areaLockApi;
