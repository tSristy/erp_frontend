import re

path = 'src/app/(modules)/hr/leaveapplication/page.tsx'
with open(path, 'r') as f:
    content = f.read()

# 1. Remove ListToolbar from ManagementLayout
list_toolbar_block = r"""      <ListToolbar
        searchValue=\{searchTerm\}
        onSearchChange=\{\(value\) => \{
          setSearchTerm\(value\);
          setCurrentPage\(1\);
        \}\}
        searchPlaceholder="Search leave applications\.\.\."
        records=\{data\}
        filterLabels=\{\["Status"\]\}
        filterValues=\{listFilters\}
        onFilterChange=\{\(values\) => \{
          setListFilters\(values\);
          setCurrentPage\(1\);
        \}\}
      />"""
content = re.sub(list_toolbar_block, '', content)

# 2. Add ListToolbar to LeaveApplicationPage right above <DataTable>
table_prop = r"""      table=\{
        <DataTable"""

new_table_prop = """      table={
        <div className="rounded-2xl border border-slate-100 bg-white shadow-sm shadow-slate-100/50">
          <ListToolbar
            searchValue={searchTerm}
            onSearchChange={(value) => {
              setSearchTerm(value);
              setCurrentPage(1);
            }}
            searchPlaceholder="Search leave applications..."
            records={data}
            filterLabels={["Status"]}
            filterValues={listFilters}
            onFilterChange={(values) => {
              setListFilters(values);
              setCurrentPage(1);
            }}
          />
          <DataTable"""

content = re.sub(table_prop, new_table_prop, content)

# Also need to close the div tag
# Let's find where DataTable is closed.
datatable_close = r"""            \}\}
          />
        \}"""

new_datatable_close = """            }}
          />
        </div>
        }"""
content = re.sub(datatable_close, new_datatable_close, content)


with open(path, 'w') as f:
    f.write(content)

