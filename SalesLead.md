1. How It Is Currently Managed (Current State)

Right now, the three screens are implemented as isolated CRUD tables with no automated workflow or conversion bridge to the Sales module:

Leads (/sales-crm/leads)

Backend: Lead.java (crm_leads), LeadController.java (/api/v1/crm/sales/leads), LeadService.java.
Frontend: LeadsForm.tsx.
Fields: firstName, lastName, email, phone, company, source, and status (NEW, CONTACTED, QUALIFIED, UNQUALIFIED, CONVERTED).
Limitation: Changing status to CONVERTED only updates the text status—it does not create a Customer (BusinessPartner) or an Opportunity.

Opportunities (/sales-crm/opportunities)

Backend: Opportunity.java (crm_opportunities), OpportunityController.java, OpportunityService.java.
Frontend: OpportunitiesForm.tsx.
Fields: name, lead (@ManyToOne), customer (@ManyToOne BusinessPartner), amount, expectedCloseDate, and stage (PROSPECTING, QUALIFICATION, PROPOSAL, NEGOTIATION, CLOSED_WON, CLOSED_LOST).
Limitations:
On OpportunitiesForm.tsx, Lead ID and Customer ID are raw numeric <input type="number"> fields instead of searchable dropdowns, and because Opportunity.java only maps @ManyToOne Lead lead and @ManyToOne BusinessPartner customer without leadId/customerId JSON setters, sending { leadId: 1, customerId: 2 } from the frontend does not even bind the foreign keys on the backend!
Marking an Opportunity as CLOSED_WON does not link to or generate a Sales Quotation or Sales Order.

Interactions (/sales-crm/interactions)

Backend: Interaction.java (crm_interactions), InteractionController.java, InteractionService.java.
Frontend: InteractionsForm.tsx.
Fields: lead, opportunity, interactionDate, type (CALL, EMAIL, MEETING, NOTE), notes.
Limitations:
Same raw numeric Lead ID / Opportunity ID inputs and missing JSON foreign-key binding on Interaction.java.
Logging a first CALL/EMAIL/MEETING on a NEW Lead does not automatically advance the Lead's status to CONTACTED.

2. How a Lead or Opportunity Becomes a Sale (Standard ERP Flow)

In a standard ERP Lead-to-Cash lifecycle, the flow works in 4 connected stages:

[1. Lead] ──(Qualify & Convert)──► [2. Business Partner (Customer) + Opportunity]
                                                  │
          ┌───────────────────────────────────────┴───────────────────────────────────────┐
          ▼ (Stage: PROPOSAL / NEGOTIATION)                                               ▼ (Stage: CLOSED_WON)

[3A. Create Sales Quotation] ──(Accepted)──► [3B. Create Sales Order] ──► [4. Delivery Note & Sales Invoice]

Stage 1 — Capture & Contact Lead (/sales-crm/leads & /sales-crm/interactions):

A prospect enters as a Lead (status = NEW).
Sales reps log Interactions (CALL, EMAIL, MEETING) against the Lead. Logging the first interaction automatically moves the Lead from NEW 
→
→ CONTACTED.

Stage 2 — Convert Lead to Customer & Opportunity:

Once the Lead shows real buying intent (QUALIFIED), the user clicks "Convert Lead" (or saves status as CONVERTED).
The system automatically:
Creates (or matches by email/phone) a Customer record in BusinessPartner (partnerType = CUSTOMER) using the Lead's name/company, email, and phone.
Creates an Opportunity linked to both the Lead and the new Customer (stage = QUALIFICATION or PROPOSAL).
Marks the Lead as CONVERTED and stores the convertedCustomerId / convertedOpportunityId.
Stage 3 — Opportunity to Quotation (/sales/salesquotation/new):
While working the Opportunity (PROPOSAL / NEGOTIATION), the sales rep can click "Create Quotation" directly from the Opportunity (or select the Opportunity dropdown on SalesQuotationForm.tsx).
SalesQuotation.java links to Opportunity (opportunity_id) and pre-fills the Customer.

Stage 4 — Quotation / Opportunity to Sales Order (/sales/salesorder/new):

When the Quotation is ACCEPTED or the Opportunity reaches CLOSED_WON:
Clicking "Create Sales Order" on the Opportunity (or selecting the Opportunity/Quotation in SalesOrderForm.tsx) pre-fills the Customer (and Quotation items, if any).
Confirming the Sales Order automatically marks the linked Opportunity as CLOSED_WON.

3. How We Can Improve & Make It Up to the Mark

We can implement the following improvements across backend and frontend:

Fix Entity Foreign-Key Binding & Searchable Dropdowns:
Update Opportunity.java and Interaction.java so leadId, customerId, and opportunityId properly serialize and deserialize (plus include leadName, customerName, and opportunityName for table display).
Replace the raw numeric ID inputs in OpportunitiesForm.tsx and InteractionsForm.tsx with searchable dropdowns (SearchableSelect) for Lead, Customer, and Opportunity, and show names instead of raw IDs on the list pages.
One-Click Lead Conversion (POST /api/v1/crm/sales/leads/{id}/convert):
Add a "Convert to Customer & Opportunity" action on LeadsForm.tsx (and automatic conversion when status is set to CONVERTED) that creates a BusinessPartner (CUSTOMER) and an initial Opportunity linked to that Lead and Customer.
Auto-Progress Lead Status on Interaction:
When an Interaction is logged against a Lead whose status is NEW, automatically update the Lead status to CONTACTED.
Link Opportunity 
→
→ Sales Quotation & Sales Order:
Add an opportunity (opportunityId) reference on SalesQuotation.java and SalesOrder.java.
Add "Create Quotation" and "Create Sales Order" action buttons on OpportunitiesForm.tsx that navigate to /sales/salesquotation/new?opportunityId=...&customerId=... or /sales/salesorder/new?opportunityId=...&customerId=... with the Customer and Opportunity pre-selected, and automatically mark the Opportunity as CLOSED_WON when a Sales Order is created from it.