path = 'src/services/inventory/product-service.ts'
with open(path, 'r') as f:
    content = f.read()

content = content.replace('const BASE_PATH = "/api/v1/products";', 'const BASE_PATH = "/api/v1/inventory/products";')

with open(path, 'w') as f:
    f.write(content)

