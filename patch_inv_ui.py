import glob, re

pages = glob.glob('src/app/(modules)/inventory/*/page.tsx')

for path in pages:
    if 'reports' in path:
        continue

    with open(path, 'r') as f:
        content = f.read()

    # Add ListToolbar
    if 'import ListToolbar' not in content:
        content = content.replace('import { DataTable', 'import ListToolbar from "@/components/ui/ListToolbar";\nimport { DataTable')

    # Remove the manual search div
    content = re.sub(r'<div className="relative mb-6">[\s\S]*?<Search[\s\S]*?/>\s*<input[\s\S]*?/>\s*</div>', '', content)
    content = re.sub(r'<div className="relative mb-6 w-full max-w-lg">[\s\S]*?<Search[\s\S]*?/>\s*<input[\s\S]*?/>\s*</div>', '', content)

    # Insert ListToolbar before <div className="bg-white rounded-2xl
    list_toolbar = """      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search records..."
        records={data}
      />
"""
    if '<ListToolbar' not in content:
        content = content.replace('      <div className="bg-white rounded-2xl shadow-sm border border-slate-100', list_toolbar + '      <div className="bg-white rounded-2xl shadow-sm border border-slate-100')
        # Also try other common patterns if it fails
        content = content.replace('{loading ? (', list_toolbar + '\n      {loading ? (')

    with open(path, 'w') as f:
        f.write(content)

