import glob, re

files = glob.glob('src/services/finance/*.ts')

for path in files:
    with open(path, 'r') as f:
        content = f.read()

    # Replace both double and single quotes
    content = re.sub(r'\'/api/finance', '\'/api/v1/finance', content)
    content = re.sub(r'"/api/finance', '"/api/v1/finance', content)
    
    with open(path, 'w') as f:
        f.write(content)

