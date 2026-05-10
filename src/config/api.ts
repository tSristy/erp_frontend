export const API_CONFIG = {
  baseUrl: process.env.ERP_API_BASE_URL ?? "https://dummyjson.com",
  mode: process.env.ERP_API_PROVIDER ?? "dummyjson", //just for testing, can be removed after real API is ready
} as const;