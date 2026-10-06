path = 'src/services/finance/finance-service.ts'
with open(path, 'r') as f:
    content = f.read()

import re

# We will modify the row mapping block to clean up the ID
def repl(match):
    return """
    formattedPayload.accounts = formattedPayload.accounts.map((row: any) => {
      const cleanRow = { ...row, account: { id: parseInt(row.account) } };
      if (typeof cleanRow.id === 'string' && cleanRow.id.startsWith('statement-account-')) {
        delete cleanRow.id;
      }
      return cleanRow;
    });
"""

content = re.sub(r'formattedPayload\.accounts = formattedPayload\.accounts\.map\(\(row: any\) => \(\{\s*\.\.\.row,\s*account: \{ id: parseInt\(row\.account\) \}\s*\}\)\);', repl, content)

with open(path, 'w') as f:
    f.write(content)
