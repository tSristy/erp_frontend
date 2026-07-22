export const API_CONFIG = {
  baseUrl: typeof window !== 'undefined' 
    ? "/api/proxy" 
    : (process.env.NEXT_PUBLIC_ERP_API_BASE_URL ?? process.env.ERP_API_BASE_URL ?? "http://localhost:8080"),
  mode: process.env.ERP_API_PROVIDER ?? "dummyjson", //just for testing, can be removed after real API is ready
} as const;