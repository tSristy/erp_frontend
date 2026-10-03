import re
path = 'src/services/production/production-completion-service.ts'
with open(path, 'r') as f:
    content = f.read()

content = content.replace('type FetchCompletableOrdersParams = {\n  search?: string;\n  limit?: number;\n};', 'type FetchCompletableOrdersParams = {\n  page?: number;\n  search?: string;\n  limit?: number;\n};')
content = content.replace('page: 1,', 'page: params.page ?? 1,')
with open(path, 'w') as f:
    f.write(content)
