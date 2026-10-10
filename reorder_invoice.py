import re

path = 'src/components/forms/sales/SalesInvoiceForm.tsx'
with open(path, 'r') as f:
    content = f.read()

old_fields = r"""    return \[
      \{ key: "invoiceNo", label: "Invoice No", type: "text", colSpan: "full" \},
      \{ key: "invoiceDate", label: "Invoice Date", type: "date" \},
      \{ key: "dueDate", label: "Due Date", type: "date" \},
      \{
        key: "status",
        label: "Status",
        type: "select",
        options: invoiceStatusOptions,
        readOnly: isCreditMemo,
      \},
      \{
        key: "salesChannel",
        label: "Sales Channel",
        type: "select",
        options: salesChannelOptions,
        readOnly: isCreditMemo,
      \},
      \{
        key: "invoiceType",
        label: "Invoice Type",
        type: "select",
        options: invoiceTypeOptions,
        readOnly: isCreditMemo && \(isEditMode \|\| isViewMode\),
      \},
      \{
        key: "deliveryNote",
        label: isCreditMemo \? "Confirmed Inbound Return Delivery" : "Delivery Note",
        type: "select", searchable: true,
        options: deliveryOptions,
        required: true,
      \},"""

new_fields = """    return [
      {
        key: "deliveryNote",
        label: isCreditMemo ? "Confirmed Inbound Return Delivery" : "Delivery Note",
        type: "select", searchable: true,
        options: deliveryOptions,
        required: true,
        colSpan: "full",
      },
      { key: "invoiceNo", label: "Invoice No", type: "text", colSpan: "full" },
      { key: "invoiceDate", label: "Invoice Date", type: "date" },
      { key: "dueDate", label: "Due Date", type: "date" },
      {
        key: "status",
        label: "Status",
        type: "select",
        options: invoiceStatusOptions,
        readOnly: isCreditMemo,
      },
      {
        key: "salesChannel",
        label: "Sales Channel",
        type: "select",
        options: salesChannelOptions,
        readOnly: isCreditMemo,
      },
      {
        key: "invoiceType",
        label: "Invoice Type",
        type: "select",
        options: invoiceTypeOptions,
        readOnly: isCreditMemo && (isEditMode || isViewMode),
      },"""

content = re.sub(old_fields, new_fields, content)

with open(path, 'w') as f:
    f.write(content)

