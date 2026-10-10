import re

path = 'src/components/forms/hr/LeaveApplicationForm.tsx'
with open(path, 'r') as f:
    content = f.read()

old_status_block = r"""              <Field label="Status \*">
                <SelectField
                  disabled=\{isViewMode \|\| saving\}
                  required
                  value=\{formData\.status\}
                  onChange=\{\(value\) => updateForm\("status", value\)\}
                  options=\{hrSelectOptions\.leaveApplicationStatuses\}
                  placeholder="Select Status"
                />
              </Field>"""

new_status_block = """              <Field label="Status *">
                <SelectField
                  disabled={true}
                  required
                  value={formData.status}
                  onChange={(value) => updateForm("status", value)}
                  options={hrSelectOptions.leaveApplicationStatuses}
                  placeholder="Select Status"
                />
                <p className="mt-1.5 text-xs text-slate-400">
                  Status is managed automatically via the approval workflow.
                </p>
              </Field>"""

content = re.sub(old_status_block, new_status_block, content)

with open(path, 'w') as f:
    f.write(content)
