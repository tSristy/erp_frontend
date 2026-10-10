import re

path = 'src/components/forms/production/RoutingForm.tsx'
with open(path, 'r') as f:
    content = f.read()

# Replace the text input for operationName with a select box
old_input = '<input type="text" required disabled={isViewMode} value={op.operationName} onChange={(e) => updateOperation(index, "operationName", e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none transition-all focus:border-indigo-400 disabled:bg-slate-50" />'

new_input = """<select required disabled={isViewMode} value={op.operationName} onChange={(e) => updateOperation(index, "operationName", e.target.value)} className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none transition-all focus:border-indigo-400 disabled:bg-slate-50">
                            <option value="">Select Operation</option>
                            <option value="ASSEMBLY">Assembly</option>
                            <option value="MACHINING">Machining</option>
                            <option value="WELDING">Welding</option>
                            <option value="PAINTING">Painting</option>
                            <option value="INSPECTION">Inspection</option>
                            <option value="PACKAGING">Packaging</option>
                            <option value="CUTTING">Cutting</option>
                            <option value="DRILLING">Drilling</option>
                            <option value="MILLING">Milling</option>
                            <option value="POLISHING">Polishing</option>
                            <option value="OTHER">Other</option>
                          </select>"""

content = content.replace(old_input, new_input)

with open(path, 'w') as f:
    f.write(content)
