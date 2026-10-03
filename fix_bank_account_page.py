import re

path = 'src/app/(modules)/finance/bank-account/page.tsx'
with open(path, 'r') as f:
    content = f.read()

# Add ListToolbar import
if 'import ListToolbar' not in content:
    content = content.replace('import type { BankAccountRecord } from "@/types/finance/bank-account";', 
        'import type { BankAccountRecord } from "@/types/finance/bank-account";\nimport ListToolbar from "@/components/ui/ListToolbar";\nimport { useRouter } from "next/navigation";')

# Update state
content = re.sub(
    r'  const \[records, setRecords\] = useState<BankAccountRecord\[\]>\(\[\]\);\n  const \[loading, setLoading\] = useState\(true\);\n  const \[searchQuery, setSearchQuery\] = useState\(""\);\n\n  useEffect\(\(\) => {\n    loadRecords\(\);\n  }, \[\]\);',
    r'''  const [records, setRecords] = useState<BankAccountRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const router = useRouter();

  useEffect(() => {
    loadRecords();
  }, [searchTerm, currentPage]);''',
    content
)

# Update loadRecords
content = re.sub(
    r'      const response = await fetchBankAccounts\(\);',
    r'      const response = await fetchBankAccounts({ search: searchTerm, page: currentPage });',
    content
)

# Remove filteredRecords
content = re.sub(
    r'  const filteredRecords = records\.filter[\s\S]*?\);\n',
    '',
    content
)

# Replace the search bar and headers
search_bar_regex = r'<div className="flex items-center gap-4 border-b border-slate-100 p-4">[\s\S]*?</div>\n\s*</div>'
list_toolbar = '''      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search banks or accounts..."
        records={records}
      />'''
content = re.sub(search_bar_regex, list_toolbar, content)

# Replace filteredRecords.map with records.map and filteredRecords.length with records.length
content = content.replace('filteredRecords.map', 'records.map')
content = content.replace('filteredRecords.length', 'records.length')

with open(path, 'w') as f:
    f.write(content)
