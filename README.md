This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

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