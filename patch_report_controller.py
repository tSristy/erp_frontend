import re

path = '/Volumes/Backup/my-team/erp_backend/src/main/java/org/enterprise/reportengine/controller/ReportController.java'
with open(path, 'r') as f:
    content = f.read()

if 'import jakarta.validation.Valid;' not in content:
    content = content.replace('import org.springframework.web.bind.annotation.*;', 'import jakarta.validation.Valid;\nimport org.springframework.web.bind.annotation.*;')

content = re.sub(r'@RequestBody\s+DropdownRequestDto', '@Valid @RequestBody DropdownRequestDto', content)
content = re.sub(r'@RequestBody\s+GenerateReportRequestDto', '@Valid @RequestBody GenerateReportRequestDto', content)

with open(path, 'w') as f:
    f.write(content)

