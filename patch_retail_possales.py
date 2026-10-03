import re
path = 'src/app/(modules)/retail-pos/possales/page.tsx'
with open(path, 'r') as f:
    content = f.read()

list_toolbar = """      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search sales..."
        records={data}
      />
"""

if '<ListToolbar' not in content:
    content = content.replace('{loading ? (', list_toolbar + '\n      {loading ? (')

with open(path, 'w') as f:
    f.write(content)
