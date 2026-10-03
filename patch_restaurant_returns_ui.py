import re
path = 'src/app/(modules)/restaurant-pos/returns/page.tsx'
with open(path, 'r') as f:
    content = f.read()

# Add ListToolbar import
if 'import ListToolbar' not in content:
    content = content.replace('import { DataTable', 'import ListToolbar from "@/components/ui/ListToolbar";\nimport { DataTable')

# Remove manual search
content = re.sub(r'<div className="relative mb-6">[\s\S]*?<Search[\s\S]*?/>\s*<input[\s\S]*?/>\s*</div>', '', content)
content = re.sub(r'<div className="relative mb-6 w-full max-w-lg">[\s\S]*?<Search[\s\S]*?/>\s*<input[\s\S]*?/>\s*</div>', '', content)

list_toolbar = """      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search refunds..."
        records={data}
      />
"""
if '<ListToolbar' not in content:
    content = content.replace('{loading ? (', list_toolbar + '\n      {loading ? (')

with open(path, 'w') as f:
    f.write(content)
