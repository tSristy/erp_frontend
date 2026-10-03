import glob, re

services = glob.glob('src/services/finance/*.ts')

for path in services:
    with open(path, 'r') as f:
        content = f.read()

    # Base path v1
    content = re.sub(r'"/api/finance', '"/api/v1/finance', content)
    content = re.sub(r'"/api/financial-statements', '"/api/v1/financial-statements', content)

    # Convert fetchX to support search. Looking for:
    # export async function fetchX(): Promise<...> {
    #   const result = await api.get(BASE_PATH);
    
    # We'll do a generic replacement for standard fetch all methods that use BASE_PATH
    pattern = re.compile(r'export async function (fetch[a-zA-Z0-9_]+s)\(\)(?:\s*:\s*Promise<[^>]+>)?\s*\{\s*const result = await api\.get\(BASE_PATH\);\s*if \(!result\.success\) \{[^}]+\}\s*return Array\.isArray\(result\.data\) \? result\.data : \[\];\s*\}')
    
    def replacer(match):
        func_name = match.group(1)
        return f"""export async function {func_name}(params: {{ page?: number; limit?: number; search?: string }} = {{}}): Promise<any> {{
  const page = Math.max(0, (params.page ?? 1) - 1);
  const limit = params.limit ?? 500;
  const search = params.search?.trim() ?? "";
  const endpoint = search ? `${{BASE_PATH}}/search` : BASE_PATH;

  const result = await api.get(endpoint, {{
    params: {{
      page,
      size: limit,
      limit,
      ...(search ? {{ q: search }} : {{}}),
    }}
  }});

  if (!result.success) {{
    throw new Error(result.message || "Failed to fetch data");
  }}

  const records = Array.isArray(result.data) ? result.data : result.data?.content || [];
  const total = Array.isArray(result.data) ? result.data.length : result.data?.totalElements || 0;
  
  return {{
    items: records,
    data: records,
    total,
    page: (params.page ?? 1),
    limit,
    totalPages: Math.ceil(total / limit)
  }};
}}"""

    content = pattern.sub(replacer, content)

    with open(path, 'w') as f:
        f.write(content)

