import re

path = 'src/services/retail-pos/retail-transaction-service.ts'
with open(path, 'r') as f:
    content = f.read()

# Fix BASE_PATH
content = content.replace('const BASE_PATH = "/api/pos/retail/transactions";', 'const BASE_PATH = "/api/v1/pos/retail/transactions";')

# Fix fetchRetailTransactions
old_fetch = r"""  const \[result, dependencies\] = await Promise\.all\(\[
    api\.get\(BASE_PATH, \{
      params: \{
        page,
        size: limit,
        limit,
        search,
        transactionType: params\.transactionType,
      \},
    \}\),"""

new_fetch = """  const endpoint = search ? `${BASE_PATH}/search` : BASE_PATH;
  const [result, dependencies] = await Promise.all([
    api.get(endpoint, {
      params: {
        page,
        size: limit,
        limit,
        transactionType: params.transactionType,
        ...(search ? { q: search } : {}),
      },
    }),"""

content = re.sub(old_fetch, new_fetch, content)
with open(path, 'w') as f:
    f.write(content)

