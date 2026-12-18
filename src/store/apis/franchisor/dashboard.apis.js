import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import { getEnv } from "../../../configs/env";

export const franchisorDashboardApi = createApi({
  reducerPath: "franchisorDashboardApi",

  baseQuery: fetchBaseQuery({ baseUrl: `${getEnv("VITE_SERVER_URL")}/api/franchisor/dashboard`, credentials: "include" }),
  tagTypes: ["FranchisorDashboard"],
  endpoints: (builder) => ({
    /////
    getFranchisorDashboardStats: builder.query({
      // charts group by my months
      query: () => ({ url: "", params: { tz: Intl.DateTimeFormat().resolvedOptions().timeZone } }),
      providesTags: ["FranchisorDashboard"],
    }),
  }),
});

export const { useGetFranchisorDashboardStatsQuery } = franchisorDashboardApi;
