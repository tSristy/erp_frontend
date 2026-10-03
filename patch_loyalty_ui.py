import re
path = 'src/app/(modules)/sales-crm/loyalty/page.tsx'
with open(path, 'r') as f:
    content = f.read()

# Add ListToolbar import
if 'import ListToolbar' not in content:
    content = content.replace('import { DataTable', 'import ListToolbar from "@/components/ui/ListToolbar";\nimport { DataTable')

# Update loadRecords
old_effect = r"""  useEffect\(\(\) => \{
    let cancelled = false;
    async function loadRecords\(\) \{
      setLoading\(true\);
      try \{
        const records = await fetchLoyaltyProfiles\(\);
        if \(!cancelled\) \{
          setData\(records\);
        \}
      \} catch \(error\) \{
        console\.error\(error\);
      \} finally \{
        if \(!cancelled\) setLoading\(false\);
      \}
    \}
    loadRecords\(\);
    return \(\) => \{
      cancelled = true;
    \};
  \}, \[\]\);"""

new_effect = """  useEffect(() => {
    let cancelled = false;
    async function loadRecords() {
      setLoading(true);
      try {
        const result = await fetchLoyaltyProfiles({
          page: currentPage,
          limit: itemsPerPage,
          search: searchTerm,
        });
        if (!cancelled) {
          setData(result.data);
          setTotalItems(result.total);
        }
      } catch (error) {
        console.error(error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    loadRecords();
    return () => {
      cancelled = true;
    };
  }, [currentPage, searchTerm, itemsPerPage]);"""

content = re.sub(old_effect, new_effect, content)

# Remove filteredData and slice
content = re.sub(r'  const filteredData = useMemo[\s\S]*?\]\);\n', '', content)
content = re.sub(r'  const totalPages = Math\.max.*?\n', '', content)
content = re.sub(r'  const safePage = Math\.min.*?\n', '', content)
content = re.sub(r'  const pageData = filteredData\.slice[\s\S]*?\);\n', '', content)

# Add totalItems state if it's missing
if 'const [totalItems, setTotalItems]' not in content:
    content = content.replace('const [currentPage, setCurrentPage] = useState(1);', 'const [currentPage, setCurrentPage] = useState(1);\n  const [totalItems, setTotalItems] = useState(0);')

# Remove manual search
content = re.sub(r'<div className="relative mb-6 w-full max-w-lg">[\s\S]*?<Search[\s\S]*?/>\s*<input[\s\S]*?/>\s*</div>', '', content)

list_toolbar = """      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search loyalty profiles..."
        records={data}
      />
"""
if '<ListToolbar' not in content:
    content = content.replace('{loading ? (', list_toolbar + '\n      {loading ? (')

# Change DataTable props from pageData to data
content = content.replace('data={pageData}', 'data={data}')
content = content.replace('totalItems={filteredData.length}', 'totalItems={totalItems}')

with open(path, 'w') as f:
    f.write(content)
