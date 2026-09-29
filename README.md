## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

Username: superadmin@default
Password: admin123 

# Landed Cost flow
1. Purchase Order Stage (Estimating the Cost)
What you do: You add the "Shipping Charge" to the PO line item under the costs section.
Accounting Entry: None. A PO is just a commitment; no financial entry is created yet.
2. Goods Receive Note (Receiving the Items)
What you do: You receive the items into the warehouse.
Accounting Entry:
Debit: Inventory Account (Base item value)
Credit: GRN Clearing Account (Base item value)
(Notice: The shipping charge is still not posted. It remains an estimate until finalized).
3. Purchase Invoice (Receiving the Bill from the Shipping Company)
What you do: The shipping company (e.g., FedEx) sends you their bill. You create a regular Purchase Invoice in the system, selecting the Vendor as "FedEx".
Accounting Entry:
Debit: Shipping Expense / Cost Head Clearing Account
Credit: Accounts Payable (FedEx)
(Now the expense is in your books, but it hasn't been added to the inventory value yet).
4. Landed Cost Voucher (Capitalizing the Cost)
What you do: You create the Landed Cost Voucher and select the GRN.
As we discussed, the system will auto-fill the estimated shipping charge from the PO.
In the Related Invoice dropdown, you select the FedEx Purchase Invoice you created in Step 3!
Accounting Entry:
Debit: Inventory Account (Increasing the value of your physical stock)
Credit: Shipping Expense / Cost Head Clearing Account (Neutralizing the expense account from Step 3).

---Shipping Invoice:
For the Purchase Invoice from the Shipping Company, you do NOT need to select the PO or the GRN.

Here is what you do in that step:

Open the "Create Purchase Invoice" form.
Select the Vendor (e.g., "FedEx").
Leave the Purchase Order and Goods Receipt dropdowns completely blank.
Enter the Freight amount.
Why? Because this invoice is purely a "Service Invoice" for the freight cost. It is not an invoice for the physical items you bought. The only place you link this shipping invoice to the physical goods is inside the Landed Cost Voucher (using that "Related Invoice" dropdown we talked about earlier).
#

Because LandedCostVoucher handles all post-purchase cost additions, you should strictly use the PurchaseOrderDetailCost strategy (as outlined in my previous VAT implementation guide) only for costs/deductions applied by the primary supplier on the original invoice (like VAT, VDS, and TDS).

Do not mix freight or customs duties into PurchaseOrderDetailCost. Let the PurchaseOrder reflect the net payable to the main supplier, and use LandedCostVoucher afterward to load shipping/customs costs onto the inventory valuation.

# Manufacturing Concept
Here is a practical set of example data you can use to test the new Manufacturing setup. Let's assume you are manufacturing a Wooden Chair.

1. Work Centers (Create these first)
These represent the physical locations or stations where work happens, along with their costs.

Work Center A:

Name: Cutting Station
Code: WC-001
Cost Per Hour: 15.00
Capacity Per Hour: 1
Description: Station for cutting raw lumber into chair components.
Work Center B:

Name: Assembly Line
Code: WC-002
Cost Per Hour: 20.00
Capacity Per Hour: 2
Description: Main assembly area for joining parts.
Work Center C:

Name: Painting & Finishing
Code: WC-003
Cost Per Hour: 25.00
Capacity Per Hour: 1
Description: Spray booth for varnishing and final polish.
2. Routing
The Routing acts as the "recipe" for the process, tying multiple operations together.

Name: Standard Chair Assembly
Code: RT-CHAIR-01
Description: Standard 3-step routing process for manufacturing wooden chairs.
3. Routing Operations
While creating the Routing above, you'll add these operations to define the sequence of events and link them to the Work Centers you just created.

Operation 1:
Sequence: 10 (It's standard practice to use increments of 10 in case you need to squeeze a step in between later)
Operation Name: Cut Wood Components
Work Center: Cutting Station (WC-001)
Duration (Minutes): 30
Operation 2:
Sequence: 20
Operation Name: Assemble Chair Frame
Work Center: Assembly Line (WC-002)
Duration (Minutes): 45
Operation 3:
Sequence: 30
Operation Name: Varnish and Polish
Work Center: Painting & Finishing (WC-003)
Duration (Minutes): 60
#

# Service CRM
The Service CRM module is designed to manage post-sales support, product warranties, maintenance, and repair services.

Based on the entities and architecture of your ERP system, here is the complete operational flow:

1. Product Registration (RegisteredProduct)
The process begins when a product is sold to a customer or manually added to the system for tracking.

A Registered Product record is created linking a specific Product (from Inventory) to a BusinessPartner (Customer).
It captures the serialNumber, purchaseDate, and warrantyExpiryDate.
Custom properties can be tracked in the attributes map (e.g., color, model variations).
2. Proactive Maintenance (MaintenanceSchedule)
For products that require regular servicing (like machinery, vehicles, or IT equipment):

You can create a Maintenance Schedule linked to the RegisteredProduct.
It defines a scheduledDate, the maintenanceType, and the current status (e.g., SCHEDULED, COMPLETED).
This helps your team proactively reach out to customers for recurring services.
3. Customer Issues (ServiceRequest)
When a customer faces an issue or brings a product in for scheduled maintenance, a Service Request is logged.

It captures the customer, the specific RegisteredProduct having issues, and the issueDescription.
It is assigned a priority (e.g., LOW, MEDIUM, HIGH) and tracks the lifecycle status (OPEN, IN_PROGRESS, RESOLVED, etc.).
A technician can be assigned (assignedTechnicianId), and they can log their findings in resolutionNotes.
4. Costing & Approval (ServiceEstimate)
Before performing repairs, a technician evaluates the ServiceRequest and provides an estimate.

A Service Estimate is created against the Service Request.
It breaks down the estimated costs into totalLaborAmount and totalPartsAmount.
It includes line-item details (ServiceEstimateDetail) for exactly what parts and labor are required.
The estimate can be sent to the customer for approval (tracking via status like DRAFT, APPROVED, REJECTED).
5. Inventory Requisition (ServicePartsRequisition)
Once the estimate is approved and the repair begins, the technician might need parts from the warehouse.

A Service Parts Requisition is created against the ServiceRequest.
It requests specific parts from a specific Warehouse.
It includes line-item details (ServicePartsRequisitionDetail) for the exact quantities needed.
The inventory team can fulfill this requisition (tracking via status like REQUESTED, ISSUED, CONSUMED).
6. Completion & Billing
After the parts are consumed and the labor is completed, the technician updates the ServiceRequest status to RESOLVED and fills in the resolutionNotes.
(If applicable): The parts used and labor applied are then typically converted into a Sales Invoice (in the Sales module) to bill the customer, minus any items covered by the warrantyExpiryDate.