import os, glob, re

services = glob.glob('src/services/production/*.ts')

for path in services:
    with open(path, 'r') as f:
        content = f.read()

    # Look for fetchX that calls api.get(BASE_PATH
    # We want to change the endpoint based on search term, like warehouse-service.ts
    # Let's just do a string replacement for each one individually, it's safer.
    
    # Bill of Material
    if "fetchBillOfMaterials" in content:
        old_call = r'''api\.get\(BASE_PATH, \{\s*params: \{\s*page: params\.page \?\? 1,\s*limit: params\.limit \?\? 10,\s*search: params\.search \?\? "",\s*\},\s*\}\)'''
        new_call = r'''api.get((params.search ?? "").trim() ? `${BASE_PATH}/search` : BASE_PATH, {
      params: {
        page: Math.max(0, (params.page ?? 1) - 1),
        size: params.limit ?? 10,
        limit: params.limit ?? 10,
        ...((params.search ?? "").trim() ? { q: (params.search ?? "").trim() } : {}),
      },
    })'''
        content = re.sub(old_call, new_call, content)

    # Manufacturing Orders
    if "fetchManufacturingOrders" in content:
        # It's currently: api.get("/api/v1/production/manufacturing-orders", { params })
        # We need to change that.
        old_call = r'''const response = await api\.get\(\s*"/api/v1/production/manufacturing-orders",\s*\{\s*params,\s*\}\s*\);'''
        new_call = r'''const search = params?.search?.trim() ?? "";
  const endpoint = search ? "/api/v1/production/manufacturing-orders/search" : "/api/v1/production/manufacturing-orders";
  const apiParams = {
    ...params,
    page: Math.max(0, (params?.page ?? 1) - 1),
    size: params?.limit ?? 10,
    ...(search ? { q: search } : {})
  };
  delete apiParams.search;
  const response = await api.get(endpoint, { params: apiParams });'''
        content = re.sub(old_call, new_call, content)
        
    # Routing
    if "export async function fetchRoutings(" in content:
        # currently: api.get(BASE_PATH);
        # replace with the proper search method
        pass # Wait, routing might not even have a params argument.

    with open(path, 'w') as f:
        f.write(content)
