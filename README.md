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
The Complete Service CRM Flow
1. Registration & Ticketing (The Front Desk)
Unified Intake: A customer reports an issue (in person, over the phone, or via portal). The front desk uses the "Quick Walk-in" screen to register the Customer, log the Registered Product (either an internal catalog product or a 3rd-party appliance), and create the parent Service Request (Ticket) all at once.
Smart Auto-fill: If it's an internal product, the system automatically pulls the Brand and Product Name directly from your inventory catalog.
Triage Location: The ticket captures whether the service will be IN_SHOP, ON_SITE (e.g., bulky appliances like a refrigerator), or REMOTE.
2. Estimations & Approvals
Service Estimates: Before work begins, an engineer can draft a Service Estimate linked to the parent ticket. This details the expected labor charges and necessary spare parts to give the customer a clear quote.
Approval: The ticket status transitions through PENDING_ESTIMATE -> WAITING_APPROVAL -> APPROVED.
3. Dispatch & Execution (The Engine Room)
Service Orders (1-to-Many): Once approved, the manager generates a child Service Order linked to the parent ticket. If a job requires multiple visits or different technicians (e.g., one to diagnose, one to install), multiple Service Orders can be generated for the single ticket.
Scheduling: The Service Order assigns a specific technician and sets the scheduledDate and scheduledTime for dispatch.
Execution & Parts: The technician works against the Service Order (updating it to IN_PROGRESS or DIAGNOSED). If they need spare parts, they issue a Parts Requisition directly linked to the Service Order, pulling stock from the warehouse.
4. Quality Control (QC)
Inspection: Once the technician finishes the repair and adds their technicianNotes, the Service Order enters the QC phase.
Sign-off: A QC Inspector reviews the item (or field report) and updates the Service Order's qcStatus (PASSED, FAILED, PENDING) along with their qcNotes. If it fails, it is sent back to the technician.
5. Delivery & Closure
Managerial Review: Once the Service Order passes QC, the manager sets the parent Service Request ticket to READY_FOR_DELIVERY and notifies the customer.
Handover: The customer picks up the item (or the onsite job is signed off), the invoice is finalized, and the ticket is officially marked as DELIVERED and CLOSED.
Bonus Feature (Preventative Maintenance): Alongside the break/fix flow above, the system also has a Maintenance Schedule entity, which allows you to set up recurring, planned maintenance visits for high-value registered products!