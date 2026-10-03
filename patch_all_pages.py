import glob, re

pages = glob.glob('src/app/(modules)/manufacturing/*/page.tsx')

for path in pages:
    with open(path, 'r') as f:
        content = f.read()

    # Add ListToolbar
    if 'import ListToolbar' not in content:
        content = content.replace('import { DataTable', 'import ListToolbar from "@/components/ui/ListToolbar";\nimport { DataTable')

    # Many of them have a manual input field with search icon.
    # Pattern: <div className="relative mb-6">...</div>
    content = re.sub(r'<div className="relative mb-6">[\s\S]*?</svg>[\s\S]*?</button>\s*</div>\s*</div>', '', content) # try to remove custom search bar containers if they exist, but it's hard.
    content = re.sub(r'<div className="relative mb-6 w-full max-w-lg">[\s\S]*?</svg>\s*<input[\s\S]*?/>\s*</div>', '', content)
    
    # Just replacing the standard one in billofmaterials/page.tsx:
    content = re.sub(r'<div className="relative mb-6">[\s\S]*?<Search[\s\S]*?/>\s*<input[\s\S]*?/>\s*</div>', '', content)
    
    # Replace it with ListToolbar JSX
    # We will inject ListToolbar right before <div className="bg-white rounded-2xl
    list_toolbar = """
      <ListToolbar
        searchValue={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search..."
        records={data}
      />
    """
    if '<ListToolbar' not in content:
        content = content.replace('<div className="bg-white rounded-2xl shadow-sm border border-slate-100', list_toolbar + '\n      <div className="bg-white rounded-2xl shadow-sm border border-slate-100')

    # If they are routing or work center, change client-side filtering to pass to loadData
    if 'loadRecords = useCallback(async () =>' not in content and 'loadData = async () =>' in content:
        # It's like loadData
        pass

    with open(path, 'w') as f:
        f.write(content)

