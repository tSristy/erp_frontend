Generic Warranty Management Module — Implementation Plan

This plan defines a 100% generic, industry-agnostic Warranty Management Module for NexERP (erp_frontend) with Buffer Warranty Days calculation, a unified Generic Claim Lifecycle, Advance Replacement support, and Financial / GL Integration.

1. Module Structure & Navigation
Sidebar & Launcher Integration
Control Center (ControlCenterClient.tsx): Adds the Warranty Management module tile (url: "warranty-management", icon: "ShieldCheck").
Module Sidebar (ModuleSidebar.tsx):
Dashboard (/warranty-management)
Warranty Policies (/warranty-management/policies)
Warranty Registrations (/warranty-management/registrations)
Warranty Claims (/warranty-management/claims)
Replacements & RMA (/warranty-management/replacements)
Reports (/warranty-management/reports)

2. Core Functional Design
A. Warranty Deadline Calculation (with Buffer Warranty Days)

Every product warranty registration computes two dates from the Warranty Start Date (Invoice / Sale / Installation Date) and the assigned Warranty Policy: 
Standard Expiry Date
=
Start Date
+
Warranty Duration (Months)
Standard Expiry Date=Start Date+Warranty Duration (Months) 
Final Claim Deadline
=
Standard Expiry Date
+
Buffer Warranty Days
Final Claim Deadline=Standard Expiry Date+Buffer Warranty Days

When a claim is created on Claim Date, the system automatically determines entitlement:

WITHIN_STANDARD_WARRANTY: 
Claim Date
≤
Standard Expiry Date
Claim Date≤Standard Expiry Date
WITHIN_BUFFER_PERIOD: 
Standard Expiry Date
<
Claim Date
≤
Final Claim Deadline
Standard Expiry Date<Claim Date≤Final Claim Deadline (grace period; highlights buffer usage for manager review)
OUT_OF_WARRANTY: 
Claim Date
>
Final Claim Deadline
Claim Date>Final Claim Deadline (requires commercial override or converts to billable)

B. Unified Generic Claim Lifecycle

Instead of splitting a single claim across many disconnected menus, a Warranty Claim follows a clean, generic state machine managed directly from the Warranty Claims workbench:

Supported Claim Resolution Types:

FREE_REPLACEMENT — Issue a replacement item at zero charge to the customer.
ADVANCE_REPLACEMENT — Dispatch replacement item immediately before receiving the defective item; tracks defectiveReturnStatus (PENDING_RETURN 
→
→ RETURNED / OVERDUE_BILLABLE).
REPAIR — Repair the item (tracks spare parts cost + service/labor cost covered under warranty).
PRORATED_REPLACEMENT — Replace item with a customer co-pay/depreciation deduction; remaining cost is absorbed as warranty expense.
CREDIT_NOTE_REFUND — Issue a financial credit note or refund against the customer's account.
C. Financial Integration & GL Impact

Each Warranty Policy links directly to Finance Chart of Accounts (fetchAccounts):

Accounting Method:
DIRECT_EXPENSE: Recognizes cost directly in Warranty Expense GL when a claim is settled.
PROVISION_OFFSET: Offsets the cost against an accrued Warranty Provision Liability GL.
Automated Financial Impact Calculation & Preview per Claim:
Claim Event / Resolution	Debit (Dr)	Credit (Cr)	Financial Impact
Free / Advance Replacement	Warranty Expense GL (or Provision GL)	Inventory Asset GL	Recognizes inventory cost of replacement unit; Customer AR = 0.00
Pro-Rated Replacement	1. Warranty Expense GL (Net Covered)

2. Customer Receivable / Cash (Co-Pay)	Inventory Asset GL	Splits replacement cost between Warranty Expense and Customer Co-Pay
In-House Repair	Warranty Expense GL (or Provision GL)	Spare Parts Inventory / Service Absorption GL	Captures parts + labor cost absorbed under warranty
Credit Note / Refund	Warranty Expense GL (or Provision GL)	Accounts Receivable / Refund Payable GL	Credits customer for approved claim value
Defective Return / Salvage	Quarantine (0.00 value) 
→
→ Salvage GL (if recoverable)	Warranty Expense Recovery GL	Prevents inflating inventory with broken goods; records salvage recovery if any

3. Data Models (src/types/warranty-management/warranty-management.ts)

WarrantyPolicyRecord:

id, code, name, warrantyType (STANDARD | EXTENDED | LIMITED | VENDOR_BACKED)
productId, productName, categoryId, categoryName
durationMonths, bufferDays, startTrigger (SALE_DATE | DELIVERY_DATE | INSTALLATION_DATE)
coverageScope (FULL_REPLACEMENT | PARTS_AND_LABOR | PARTS_ONLY | PRORATED)
allowAdvanceReplacement: boolean
replacementWarrantyRule: REMAINING_ORIGINAL | NEW_FULL_WARRANTY
accountingMethod: DIRECT_EXPENSE | PROVISION_OFFSET
warrantyExpenseAccountId, warrantyProvisionAccountId, inventoryAccountId, salvageAccountId
active: boolean

WarrantyRegistrationRecord:

id, registrationNumber, serialNumber, batchNumber
productId, productCode, productName, customerId, customerName, customerPhone, salesInvoiceNo
policyId, policyName, startDate, durationMonths, bufferDays
standardExpiryDate, finalClaimDeadline
status: ACTIVE | IN_CLAIM | REPLACED | EXPIRED | VOIDED
replacesSerialNumber, replacedBySerialNumber, notes

WarrantyClaimRecord:

id, claimNumber, claimDate, registrationId, serialNumber, productId, productName, customerId, customerName, customerPhone
Entitlement Snapshot: startDate, standardExpiryDate, finalClaimDeadline, eligibilityStatus (WITHIN_STANDARD_WARRANTY | WITHIN_BUFFER_PERIOD | OUT_OF_WARRANTY), isCommercialException
Diagnosis & Lifecycle: issueCategory, issueDescription, inspectionNotes, failureCause (MANUFACTURING_DEFECT | WEAR_AND_TEAR | EXTERNAL_DAMAGE | NO_FAULT_FOUND), status (SUBMITTED | UNDER_INSPECTION | APPROVED | REJECTED | ADVANCE_REPLACED | IN_REPAIR | SETTLED | CLOSED), rejectionReason
Resolution & Advance Replacement: resolutionType (FREE_REPLACEMENT | ADVANCE_REPLACEMENT | REPAIR | PRORATED_REPLACEMENT | CREDIT_NOTE_REFUND), isAdvanceReplacement: boolean, defectiveReturnDueDate, defectiveReturnStatus (NOT_REQUIRED | PENDING_RETURN | RETURNED_TO_QUARANTINE | OVERDUE), replacementSerialNumber, returnWarehouseId, dispatchWarehouseId
Financial Impact: partsOrUnitCost, laborCost, customerCopayAmount, salvageRecoveryAmount, netWarrantyExpense, accountingMethod, debitAccountLabel, creditAccountLabel, glPosted: boolean, journalReference

4. Screens & Components to Create
File Path	Purpose
src/types/warranty-management/warranty-management.ts	TypeScript interfaces for Policies, Registrations, Claims, RMA/Replacements, and Financial summaries.
src/services/warranty-management/warranty-management-service.ts	REST API client (/api/v1/warranty-management/...) with localStorage fallback, Buffer Day date calculator, Serial Entitlement lookup, and Auto-GL impact calculator.
src/components/forms/warranty-management/WarrantyFormLayout.tsx	Shared badges (WITHIN_STANDARD_WARRANTY, WITHIN_BUFFER_PERIOD, OUT_OF_WARRANTY, claim lifecycle badges), financial impact preview card, and form wrappers.
src/components/forms/warranty-management/WarrantyListPage.tsx	Reusable searchable table page with DataTable and ListToolbar.
src/app/(modules)/warranty-management/layout.tsx	Module layout with ModuleSidebar.
src/app/(modules)/warranty-management/page.tsx	Dashboard: Quick Serial Entitlement Lookup bar, KPI cards (Active Warranties, Open Claims, Buffer Period Claims, Pending Advance Returns, Net Warranty Expense), and recent claims.
src/app/(modules)/warranty-management/policies/page.tsx & manage/page.tsx	Warranty Policies & GL Setup: Configure duration months, buffer days, advance replacement eligibility, and Finance GL accounts.
src/app/(modules)/warranty-management/registrations/page.tsx & manage/page.tsx	Product Warranty Registrations: Link serial/batch numbers to products, customers, and invoices; auto-compute Standard Expiry & Final Claim Deadline (with Buffer Days).
src/app/(modules)/warranty-management/claims/page.tsx & manage/page.tsx	Warranty Claims Workbench: Unified claim lifecycle form with automatic entitlement & buffer check, inspection & approval stage controls, resolution selector (including Advance Replacement), and live Financial & GL Posting Preview.
src/app/(modules)/warranty-management/replacements/page.tsx	Replacements, Advance Returns & Quarantine Tracker: Dedicated view to track replacement serial dispatches, receive pending defective items from Advance Replacements, and record salvage/scrap disposition.
src/app/(modules)/warranty-management/reports/page.tsx	Warranty Reports:

1. Active & Expiring Warranties (with Buffer Deadline)
2. Claims Lifecycle & Aging Report
3. Warranty Financial Impact & GL Expense Report
4. Advance Replacement Pending Return Report
5. Product Failure & Defect Analysis