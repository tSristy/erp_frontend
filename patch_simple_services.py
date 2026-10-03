import re

for service, path_slug in [('routing', 'routings'), ('work-center', 'work-centers')]:
    path = f'src/services/production/{service}-service.ts'
    with open(path, 'r') as f:
        content = f.read()

    old_func = r'export async function fetch.*?\(.*?\)\s*:\s*Promise<InventoryListResponse<.*?>>\s*\{\s*const result = await api\.get\(BASE_PATH\);\s*if \(!result\.success\) \{\s*throw new Error\(result\.message \|\| "Failed to fetch .*?"\);\s*\}\s*const data = result\.data as .*?\[\];\s*return \{\s*items: data,\s*total: data\.length,\s*page: 1,\s*limit: data\.length,\s*totalPages: 1,\s*\};\s*\}'

    # we replace fetchRoutings / fetchWorkCenters to take params
    name_pascal = service.replace('-', ' ').title().replace(' ', '')
    name_camel = name_pascal[0].lower() + name_pascal[1:]
    
    new_func = f'''export async function fetch{name_pascal}s(params: {{ page?: number; limit?: number; search?: string }} = {{}}): Promise<InventoryListResponse<any>> {{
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
    }},
  }});
  
  if (!result.success) {{
    throw new Error(result.message || "Failed to fetch");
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
  }} as any;
}}'''

    content = re.sub(old_func, new_func, content, flags=re.DOTALL)
    with open(path, 'w') as f:
        f.write(content)

