import re

files_to_fix = [
    'src/app/(modules)/inventory/reports/page.tsx',
    'src/app/(modules)/finance/reports/page.tsx',
    'src/services/organizations/location-service.ts',
    'src/services/inventory/purchase-order-service.ts',
    'src/services/inventory/inventory-report-service.ts',
    'src/services/inventory/letter-of-credit-service.ts'
]

for path in files_to_fix:
    with open(path, 'r') as f:
        content = f.read()

    content = re.sub(r'/api/inventory', r'/api/v1/inventory', content)

    with open(path, 'w') as f:
        f.write(content)

