import glob, re

modules = ['finance', 'hr', 'inventory', 'crm', 'sales', 'production', 'reportengine', 'pos/retail', 'pos/restaurant']

missing_files = []

for mod in modules:
    pages = glob.glob(f'src/app/(modules)/{mod}/*/page.tsx')
    
    for path in pages:
        with open(path, 'r') as f:
            content = f.read()
            
        if '<ListToolbar' in content and 'import ListToolbar' not in content:
            missing_files.append(path)
            # Insert the import after the last import statement
            last_import_idx = content.rfind('import ')
            if last_import_idx != -1:
                end_of_line = content.find('\n', last_import_idx)
                content = content[:end_of_line] + '\nimport ListToolbar from "@/components/ui/ListToolbar";' + content[end_of_line:]
                with open(path, 'w') as f:
                    f.write(content)

print(f"Fixed {len(missing_files)} files: {missing_files}")

