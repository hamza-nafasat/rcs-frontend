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
    updateAreaLock: builder.mutation({
      query: ({ id, ...body }) => ({ url: `/${encodeURIComponent(id)}`, method: "PATCH", body }),
      invalidatesTags: ["AreaLocks"],
      // the pin never jumps back
      onQueryStarted: async ({ id }, { dispatch, queryFulfilled }) => {
        const result = await queryFulfilled.catch(() => null);
        if (!result) return;
        dispatch(
          areaLockApi.util.updateQueryData("getAreaLocks", undefined, (draft) => {
            draft.data = draft.data.map((lock) => (lock._id === id ? result.data.data : lock));
          }),
        );
      },
    }),
    /////
    releaseAreaLock: builder.mutation({
      query: ({ id, reason }) => ({ url: `/${encodeURIComponent(id)}/release`, method: "PATCH", body: { reason } }),
      invalidatesTags: ["AreaLocks"],
    }),
  }),
});

export const {
  useGetAreaLocksQuery,
  useCreateAreaLockMutation,
  useUpdateAreaLockMutation,
  useReleaseAreaLockMutation,
} = areaLockApi;
