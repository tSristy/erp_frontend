import re

for module_dir, fetch_func in [('orders', 'fetchManufacturingOrders'), ('production', 'fetchCompletableManufacturingOrders')]:
    path = f'src/app/(modules)/manufacturing/{module_dir}/page.tsx'
    with open(path, 'r') as f:
        content = f.read()

    # Rewrite loadRecords to pass params
    old_load = re.search(r'const loadRecords = useCallback\(async \(\) => \{.*?\}, \[[^\]]*\]\);', content, flags=re.DOTALL)
    if old_load:
        new_load = f'''  const loadRecords = useCallback(async () => {{
    try {{
      setLoading(true);
      setErrorMessage("");

      const result = await {fetch_func}({{
        page: currentPage,
        limit: ITEMS_PER_PAGE,
        search: searchTerm,
      }});
      
      setData(result.data);
      setTotalItems(result.total || result.data.length);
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
        
        # fix slicing
        content = re.sub(r'const paginatedData = useMemo\(\(\) => \{[^}]+\}, \[currentPage, filteredData\]\);', 'const paginatedData = data;', content)
        content = re.sub(r'const filteredData = useMemo\([^)]+\);\s*const totalPages = Math\.max\(1, Math\.ceil\(filteredData\.length / ITEMS_PER_PAGE\)\);', 'const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));', content)
        content = content.replace('const totalPages = Math.max(1, Math.ceil(filteredData.length / ITEMS_PER_PAGE));', 'const totalPages = Math.max(1, Math.ceil(totalItems / ITEMS_PER_PAGE));')
        content = content.replace('totalItems={filteredData.length}', 'totalItems={totalItems}')
        content = content.replace('totalItems={data.length}', 'totalItems={totalItems}')

        # fix states
        if 'const [totalItems, setTotalItems] = useState(0);' not in content:
            content = content.replace('const [searchTerm, setSearchTerm] = useState("");', 'const [searchTerm, setSearchTerm] = useState("");\n  const [totalItems, setTotalItems] = useState(0);')

    with open(path, 'w') as f:
        f.write(content)

