import re

path = 'src/components/forms/sales/SalesOrderForm.tsx'
with open(path, 'r') as f:
    content = f.read()

old_fields_logic = r"""    const fields: SalesOrderFieldConfig\[\] = \[
      \{ key: "orderNo", label: "Order No", type: "text", colSpan: "full" \},
      \{ key: "orderDate", label: "Order Date", type: "date" \},
      \{ key: "status", label: "Status", type: "select", options: orderStatusOptions \},
      \{ key: "salesChannel", label: "Sales Channel", type: "select", options: salesChannelOptions \},
      \{ key: "customer", label: "Customer", type: "select", searchable: true, options: selectOptions.customers \},
      \{ key: "warehouse", label: "Warehouse", type: "select", searchable: true, options: selectOptions.warehouses \},
      \{ key: "orderType", label: "Order Type", type: "select", options: orderTypeOptions \},
    \];

    if \(isReturnOrder\) \{
      fields\.push\(\{
        key: "referenceOrder",
        label: "Original Sales Order",
        type: "select", searchable: true,
        options: selectOptions\.referenceOrders,
        colSpan: "full",
      \}\);
    \} else \{
      fields\.push\(\{
        key: "salesQuotation",
        label: "Sales Quotation",
        type: "select", searchable: true,
        options: selectOptions\.salesQuotations,
        colSpan: "full",
      \}\);
    \}"""

new_fields_logic = """    const fields: SalesOrderFieldConfig[] = [];

    if (isReturnOrder) {
      fields.push({
        key: "referenceOrder",
        label: "Original Sales Order",
        type: "select", searchable: true,
        options: selectOptions.referenceOrders,
        colSpan: "full",
      });
    } else {
      fields.push({
        key: "salesQuotation",
        label: "Sales Quotation",
        type: "select", searchable: true,
        options: selectOptions.salesQuotations,
        colSpan: "full",
      });
    }

    fields.push(
      { key: "orderNo", label: "Order No", type: "text", colSpan: "full" },
      { key: "orderDate", label: "Order Date", type: "date" },
      { key: "status", label: "Status", type: "select", options: orderStatusOptions },
      { key: "salesChannel", label: "Sales Channel", type: "select", options: salesChannelOptions },
      { key: "customer", label: "Customer", type: "select", searchable: true, options: selectOptions.customers },
      { key: "warehouse", label: "Warehouse", type: "select", searchable: true, options: selectOptions.warehouses },
      { key: "orderType", label: "Order Type", type: "select", options: orderTypeOptions }
    );"""

content = re.sub(old_fields_logic, new_fields_logic, content)

with open(path, 'w') as f:
    f.write(content)
