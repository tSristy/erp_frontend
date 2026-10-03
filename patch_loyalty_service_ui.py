import re

path = 'src/services/sales-crm/loyalty-service.ts'
with open(path, 'r') as f:
    content = f.read()

# Change BASE_PATH to v1
content = content.replace('const BASE_PATH = "/api/crm/loyalty/profiles";', 'const BASE_PATH = "/api/v1/crm/loyalty";')

# Update fetchLoyaltyProfiles to support search and pagination
# Previously it might have been:
# export async function fetchLoyaltyProfiles() {
#   const result = await api.get(BASE_PATH);
#   return result.data;
# }

old_fetch = r"""export async function fetchLoyaltyProfiles\(\): Promise<LoyaltyProfileRecord\[\]> \{
  const result = await api\.get\(BASE_PATH\);
  if \(!result\.success\) \{
    throw new Error\(formatApiError\(result, "Failed to fetch loyalty profiles"\)\);
  \}
  return Array\.isArray\(result\.data\) \? result\.data : \[\];
\}"""

new_fetch = """export async function fetchLoyaltyProfiles(params: { page?: number; limit?: number; search?: string } = {}): Promise<any> {
  const page = Math.max(0, (params.page ?? 1) - 1);
  const limit = params.limit ?? 500;
  const search = params.search?.trim() ?? "";
  const endpoint = search ? `${BASE_PATH}/search` : `${BASE_PATH}/profiles`;

  const result = await api.get(endpoint, {
    params: {
      page,
      size: limit,
      limit,
      ...(search ? { q: search } : {}),
    }
  });
  if (!result.success) {
    throw new Error(formatApiError(result, "Failed to fetch loyalty profiles"));
  }
  
  const records = Array.isArray(result.data) ? result.data : result.data?.content || [];
  const total = Array.isArray(result.data) ? result.data.length : result.data?.totalElements || 0;
  
  return {
    items: records,
    data: records,
    total,
    page: (params.page ?? 1),
    limit,
    totalPages: Math.ceil(total / limit)
  };
}"""

content = re.sub(old_fetch, new_fetch, content)

with open(path, 'w') as f:
    f.write(content)
