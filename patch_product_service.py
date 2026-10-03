import re
path = 'src/services/inventory/product-service.ts'
with open(path, 'r') as f:
    content = f.read()

content = content.replace('const result = await api.get(request.endpoint, { params: request.params });', 'const result = await api.get(`${BASE_PATH}/search`, { params: request.params });')

with open(path, 'w') as f:
    f.write(content)
