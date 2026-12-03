In Bangladesh, tax compliance is governed by two primary laws:

VAT & Supplementary Duty Act, 2012 (governs VAT and VDS)
Income Tax Act, 2023 (governs TDS and TCS)

Here is the exact concept breakdown, a real-world numerical example, and a clear guide on where to input what in your ERP.

1. The 4 Concepts at a Glance
Concept	Law	Who Deducts / Collects?	Meaning in Simple Words
VAT (মূসক)	VAT Act 2012	Seller charges it	Added on product/service price (Standard 15%, or 5%, 7.5%, 10%, etc.). Documented on Mushak-6.3.
VDS (উৎসে মূসক কর্তন)	VAT Act 2012	Buyer withholds it	If the buyer is a designated withholding entity (Govt, Bank, NGO, Listed Company, or large firm), the buyer cuts VAT from the vendor's payment, pays it to the govt treasury, and issues Mushak-6.6.
TDS (উৎসে আয়কর কর্তন)	Income Tax Act 2023	Buyer withholds it	Advance income tax cut by the buyer from the supplier’s bill (e.g. 2%–7% for goods, 10%–12% for services) and deposited to NBR.
TCS (উৎসে আয়কর সংগ্রহ)	Income Tax Act 2023	Seller collects it	In specific transactions (auction sales, scrap sales, certain distributions/imports), the seller collects extra tax from the buyer at billing time and pays it to NBR.
2. Concrete Real-World Example (৳1,00,000 Supply)

Suppose Company A buys goods worth ৳1,00,000 from Vendor B.

Base Price: ৳1,00,000
VAT (15%): ৳15,000 (Shown on Vendor's Mushak-6.3)
Total Invoice Value: ৳1,15,000
Applicable TDS Rate (under Sec 89): 3% on base price = ৳3,000
Applicable VDS: ৳15,000 (Full VAT withheld as per SRO rules)
How the Money Moves:
Total Invoice (Mushak-6.3):            ৳ 1,15,000
Less: VDS Withheld (to Govt Treasury): - ৳  15,000
Less: TDS Withheld (to Govt Treasury): - ৳   3,000
--------------------------------------------------
Net Paid to Vendor:                    ৳  97,000
Vendor gets ৳97,000 cash/bank.
Vendor gets Mushak-6.6 certificate (proof of ৳15,000 VAT deposit).
Vendor gets TDS Certificate (proof of ৳3,000 Income Tax deposit).
Buyer deposits ৳18,000 (৳15,000 + ৳3,000) directly to Bangladesh Govt treasury via e-Challan / A-Challan.
3. Where to Input What in the ERP?

To handle this cleanly without confusing users, we divide inputs across 3 levels:

Level 1: Master Setup (One-Time Configuration)

Tax Configuration (/settings/taxes or Tax Master):

Create Tax records with their Type:
VAT: Rate 15%, 7.5%, 5%, etc. (GL Account: Input VAT / Output VAT)
VDS: Linked to VAT rules (GL Account: VDS Payable / VDS Deducted by Customers)
TDS: Rates e.g. 2%, 3%, 5%, 10% (GL Account: TDS Payable / Advance Income Tax - AIT)
TCS: Rate e.g. 3%, 5% (GL Account: TCS Payable / TCS Receivable)

Product Master (/inventory/products):

HS Code / Service Code: (Statutory 8-digit code required for Mushak).
Sales VAT Rate & Purchase VAT Rate: (e.g. 15%).
Price Includes VAT?: (Yes/No checkbox).
VDS Applicable?: (Yes/No - flags whether NBR mandates VDS for this item).

Vendor & Customer Master (/purchases/vendors & /sales/customers):

BIN (13-digit Business Identification Number) & e-TIN.
Withholding Entity?: Checkbox (Tick if this partner is a Govt / Autonomous / Bank / Listed entity required to deduct VDS/TDS).
Proof of Submission of Return (PSR) Verified?: (If No, Income Tax Act imposes a 50% higher TDS rate).
Default TDS Rate: (e.g., 3% for supply, 10% for rent/service).
Level 2: Purchase Side (Procurement / Accounts Payable)

When receiving a bill from a vendor:

Purchase Order / Vendor Bill (/purchases/bills or /purchases/purchaseorders):

Where to input Base & VAT:
On each line item, select the Product and enter Qty and Unit Price.
VAT Rate auto-fills from Product (e.g. 15%).
Subtotal = ৳1,00,000, VAT = ৳15,000, Total = ৳1,15,000.
Where to input Withholdings (TDS & VDS Section at bottom of form):
VDS Checkbox / Amount: Check Apply VDS. ERP auto-calculates VDS (e.g. ৳15,000).
TDS Section / Rate: Dropdown (e.g. Supply of Goods - 3%). ERP auto-calculates ৳3,000.
Summary Box shows:
Gross Amount: ৳1,15,000
VDS Deducted: (৳15,000)
TDS Deducted: (৳3,000)
Net Payable to Vendor: ৳97,000

Vendor Payment (/purchases/payments):

Select the Bill -> ERP defaults payment amount to ৳97,000.
Auto-generates Mushak-6.6 Certificate with a serial number to give to the vendor.
VDS (৳15,000) and TDS (৳3,000) sit in your Tax Payables ledger until you pay the Govt treasury via A-Challan.
Level 3: Sales Side (Revenue / Accounts Receivable)

When selling to customers:

Sales Invoice (/sales/salesinvoices or POS):

You issue Mushak-6.3 to the customer.
Line items: Product price (৳1,00,000) + VAT (৳15,000) = ৳1,15,000.
(If TCS applies to this sale, e.g. scrap/auction, add TCS ৳5,000 -> Total Receivable ৳1,20,000).
Note: The invoice itself is issued for the full ৳1,15,000 because under NBR rules, Mushak-6.3 must reflect the full VAT amount.

Customer Payment Collection (/sales/payments or Receive Money):

When a withholding customer (e.g. Walton, Grameenphone, Govt body) pays you, they will deposit ৳97,000 and hand you two certificates.
Where to input in the Payment Form:
Total Invoice to settle: ৳1,15,000
Bank Amount Received: ৳97,000
VDS Deducted by Customer: ৳15,000 (Input field: Mushak-6.6 Certificate No. & Date)
TDS Deducted by Customer: ৳3,000 (Input field: TDS Challan / Certificate No.)
Balance Due on Invoice: ৳0.00 (Fully settled!)
4. Summary of Reports Generated

Once these inputs exist, ERP can automatically generate:

Mushak-6.3 (VAT Invoice): For every sale.
Mushak-6.6 (VDS Certificate): Auto-printed for vendors whenever you withhold VDS.
Mushak-9.1 (Monthly VAT Return):
Output VAT from sales.
Input VAT rebate from purchases.
Increasing adjustments for VDS withheld from vendors.
Decreasing adjustments for VDS deducted by your customers (using their 6.6).
Annual / Monthly Withholding Tax Statement (TDS): For Income Tax authorities.


Field	Example Value	Description
Tax Code / Name	TDS-GOODS-89	TDS on Supply of Goods (Sec 89)
Tax Type	TDS	VAT, VDS, TDS, or TCS
Rate (%)	3.00%	Applicable percentage
Valid From	2025-07-01	Effective start date
Valid To	2026-06-30 (or null)	Expiry date (null = indefinite/active until next change)
SRO / Reference	Finance Act 2025 / SRO No. ...	Reference for legal/statutory proof