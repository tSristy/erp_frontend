import { getCurrentCompanyId } from "@/utils/company-context";

export type DedicatedSearchParams = {
  page?: number;
  size?: number;
  limit?: number;
  search?: string;
  [key: string]: unknown;
};

type SearchPaginationParams = Pick<
  DedicatedSearchParams,
  "page" | "size" | "limit" | "search"
>;

export function buildDedicatedSearchRequest<
  T extends object = SearchPaginationParams,
>(
  basePath: string,
  params: Partial<T> & SearchPaginationParams = {},
  normalPage?: number,
) {
  const {
    page,
    size,
    limit,
    search,
    ...filters
  } = params;

  const uiPage = Number(page ?? 1);
  const pageSize = Math.max(1, Number(limit ?? size ?? 10));
  const query = String(search ?? "").trim();
  const isSearchRequest = Boolean(query);
  const apiPage = isSearchRequest
    ? Math.max(0, uiPage - 1)
    : (normalPage ?? uiPage);

  return {
    endpoint: isSearchRequest ? `${basePath}/search` : basePath,
    params: {
      ...filters,
      page: apiPage,
      size: pageSize,
      limit: pageSize,
      companyId: getCurrentCompanyId(),
      ...(isSearchRequest ? { query, q: query } : {}),
    },
  };
}
