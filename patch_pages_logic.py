import re

for service in ['routings', 'work-centers']:
    path = f'src/app/(modules)/manufacturing/{service}/page.tsx'
    with open(path, 'r') as f:
        content = f.read()

    # We need to replace the loadRecords method
    old_load = re.search(r'const loadRecords = useCallback\(async \(\) => \{.*?\}, \[.*?\]\);', content, flags=re.DOTALL)
    if old_load:
        fetch_func = "fetchRoutings" if service == "routings" else "fetchWorkCenters"
        new_load = f'''  const loadRecords = useCallback(async () => {{
    try {{
      setLoading(true);
      setErrorMessage("");

      const result = await {fetch_func}({{
        page: currentPage,
        limit: itemsPerPage,
        search: searchTerm,
      }});
      
      setData(result.items);
      setTotalItems(result.total);
    }} catch (error) {{
      console.error("Failed to load:", error);
      setData([]);
      setTotalItems(0);
      setErrorMessage(error instanceof Error ? error.message : "Failed to load.");
    }} finally {{
      setLoading(false);
    }}
  }}, [currentPage, searchTerm]);'''
        
        content = content.replace(old_load.group(0), new_load)
        
        # also remove the custom client side slicing that might be in render:
        # const paginatedData = data.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);
        content = content.replace('const paginatedData = data.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);', 'const paginatedData = data;')
        
        # fix totalItems
        content = content.replace('totalPages={Math.max(1, Math.ceil(data.length / itemsPerPage))}', 'totalPages={Math.max(1, Math.ceil(totalItems / itemsPerPage))}')
        content = content.replace('totalItems={data.length}', 'totalItems={totalItems}')

        # also they had a manual search bar
        content = re.sub(r'<div className="relative mb-6">[\s\S]*?<Search[\s\S]*?/>\s*<input[\s\S]*?/>\s*</div>', '', content)
        
        with open(path, 'w') as f:
            f.write(content)

