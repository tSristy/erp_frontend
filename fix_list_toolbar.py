path = 'src/components/ui/ListToolbar.tsx'
with open(path, 'r') as f:
    content = f.read()

# Replace `filterValues,` with `filterValues = {},`
content = content.replace('  filterValues,\n', '  filterValues = {},\n')
# Replace `onFilterChange,` with `onFilterChange = () => {},\n`
content = content.replace('  onFilterChange,\n', '  onFilterChange = () => {},\n')

with open(path, 'w') as f:
    f.write(content)

