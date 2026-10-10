import re

path = 'src/utils/api.service.js'
with open(path, 'r') as f:
    content = f.read()

old_error_block = r"""        if \(!response\.ok\) \{
          console\.error\(`\[API Error\] \$\{method\} \$\{url\} - Status: \$\{response\.status\}`\, result\);
          
          let errorMsg = result\?\.message \|\| 'Request failed';"""

new_error_block = """        if (!response.ok) {
          console.error(`[API Error] ${method} ${url} - Status: ${response.status}`, result);
          
          if (response.status === 401 && typeof window !== 'undefined') {
            window.location.href = '/';
          }
          
          let errorMsg = result?.message || 'Request failed';"""

content = re.sub(old_error_block, new_error_block, content)

with open(path, 'w') as f:
    f.write(content)
