import os, glob, re

services = glob.glob('src/services/production/*.ts')

for path in services:
    with open(path, 'r') as f:
        content = f.read()

    content = content.replace('/api/production/bill-of-materials', '/api/v1/production/bill-of-materials')
    content = content.replace('/api/production/manufacturing-orders', '/api/v1/production/manufacturing-orders')
    content = content.replace('/api/production-orders', '/api/v1/production/production-orders')
    content = content.replace('/api/production/reports', '/api/v1/production/reports')

    with open(path, 'w') as f:
        f.write(content)

