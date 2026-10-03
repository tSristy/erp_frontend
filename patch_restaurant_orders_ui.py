import re

path = 'src/app/(modules)/restaurant-pos/orders/page.tsx'
with open(path, 'r') as f:
    content = f.read()

# Add ListToolbar
if 'import ListToolbar' not in content:
    content = content.replace('import { DataTable', 'import ListToolbar from "@/components/ui/ListToolbar";\nimport { DataTable')

# Fix fetchOrders to use search API
old_effect = r"""  useEffect\(\(\) => \{
    const fetchOrders = async \(\) => \{
      setLoading\(true\);
      try \{
        const response = await api\.get\("/api/pos/restaurant/orders"\);
        if \(response\.success\) \{
          // Filter locally for search term
          const allOrders = response\.data \|\| \[\];
          const filtered = searchTerm 
            \? allOrders\.filter\(\(o: any\) => o\.orderNo\?\.toLowerCase\(\)\.includes\(searchTerm\.toLowerCase\(\)\)\)
            : allOrders;
          setData\(filtered\);
          setTotalItems\(filtered\.length\);
        \}
      \} catch \(error\) \{
        console\.error\(error\);
      \} finally \{
        setLoading\(false\);
      \}
    \};
    fetchOrders\(\);
  \}, \[currentPage, searchTerm\]\);"""

new_effect = """  useEffect(() => {
    const fetchOrders = async () => {
      setLoading(true);
      try {
        const endpoint = searchTerm ? "/api/v1/pos/restaurant/orders/search" : "/api/v1/pos/restaurant/orders";
        const response = await api.get(endpoint, {
          params: {
            page: currentPage - 1,
            size: itemsPerPage,
            limit: itemsPerPage,
            ...(searchTerm ? { q: searchTerm } : {})
          }
        });
        if (response.success) {
          const content = Array.isArray(response.data) ? response.data : response.data?.content || [];
          const total = Array.isArray(response.data) ? response.data.length : response.data?.totalElements || 0;
          setData(content);
          setTotalItems(total);
        }
      } catch (error) {
        console.error(error);
      } finally {
        setLoading(false);
      }
    };
    fetchOrders();
  }, [currentPage, itemsPerPage, searchTerm]);"""

content = re.sub(old_effect, new_effect, content)

# Remove manual search div
content = re.sub(r'<div className="relative mb-6">[\s\S]*?<Search[\s\S]*?/>\s*<input[\s\S]*?/>\s*</div>', '', content)
content = re.sub(r'<div className="relative mb-6 w-full max-w-lg">[\s\S]*?<Search[\s\S]*?/>\s*<input[\s\S]*?/>\s*</div>', '', content)

list_toolbar = """      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search orders..."
        records={data}
      />
"""
if '<ListToolbar' not in content:
    content = content.replace('      <div className="bg-white rounded-2xl shadow-sm border border-slate-100', list_toolbar + '      <div className="bg-white rounded-2xl shadow-sm border border-slate-100')

with open(path, 'w') as f:
    f.write(content)

