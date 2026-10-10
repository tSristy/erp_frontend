import re

path = 'src/components/forms/sales/DeliveryNoteForm.tsx'
with open(path, 'r') as f:
    content = f.read()

old_fields = r"""    return \[
      \{ key: "deliveryNo", label: "Delivery No", type: "text", colSpan: "full" \},
      \{ key: "deliveryDate", label: "Delivery Date", type: "date" \},
      \{ key: "status", label: "Status", type: "select", options: deliveryStatusOptions, readOnly: isInboundReturn \},
      \{
        key: "salesOrder",
        label: isInboundReturn \? "Confirmed Return Sales Order" : "Sales Order",
        type: "select", searchable: true,
        options: salesOrderOptions,
      \},"""

new_fields = """    return [
      {
        key: "salesOrder",
        label: isInboundReturn ? "Confirmed Return Sales Order" : "Sales Order",
        type: "select", searchable: true,
        options: salesOrderOptions,
        colSpan: "full",
      },
      { key: "deliveryNo", label: "Delivery No", type: "text", colSpan: "full" },
      { key: "deliveryDate", label: "Delivery Date", type: "date" },
      { key: "status", label: "Status", type: "select", options: deliveryStatusOptions, readOnly: isInboundReturn },"""

content = re.sub(old_fields, new_fields, content)

with open(path, 'w') as f:
    f.write(content)
