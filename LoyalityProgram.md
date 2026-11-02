1. Backend Loyalty Engine & Event Integration
LoyaltyProfile.java:
Exposed JSON properties getCustomerId(), setCustomerId(Long), and getCustomerName() so frontend screens can read/write customerId and display customerName directly.

LoyaltyLedgerRepository.java:
Added existsByReferenceTransactionNoAndTransactionType(...) and findByProfileIdOrderByTransactionDateDesc(...) to prevent duplicate point awards/redemptions on the same transaction.

LoyaltyService.java:
Point Accrual & Auto-Tier Upgrade (awardPoints): Automatically creates a LoyaltyProfile if the customer doesn't have one yet, awards 1 point per 10 currency units of net eligible spend, records an EARNED entry in LoyaltyLedger, and automatically upgrades tiers (BRONZE 
→
→ SILVER at 300 pts 
→
→ GOLD at 1,000 pts via calculateTier).

Point Redemption (redeemPoints): Validates available point balance (1 point = 1 currency unit), deducts currentPointsBalance, and logs a negative REDEEMED entry in LoyaltyLedger.
Return / Credit Memo Point Reversal (reversePointsForReturn): Deducts previously earned points when a RETURN or CREDIT_MEMO is completed/posted.

POS Event Listener (handlePosTransactionCompleted): Listens for PosTransactionCompletedEvent from both Retail POS and Restaurant POS to automatically process LOYALTY_POINTS payments, award points on net non-loyalty spend, and reverse points on returns.

LoyaltyController.java:
Added GET /api/v1/crm/loyalty/customer/{customerId} to look up a customer's loyalty profile from POS screens.
SalesInvoiceService.java & RestaurantOrderService.java:
Wired SalesInvoiceService.postInvoice() to award points on INVOICE and reverse points on CREDIT_MEMO.
Updated RestaurantOrderService.createOrder() so orders updated to PAID from the Order Form also publish PosTransactionCompletedEvent.

2. Frontend Loyalty Module & POS Screens

Loyalty Management (/sales-crm/loyalty):
Updated loyalty.ts, loyalty-service.ts, page.tsx, and LoyaltyForm.tsx to use a searchable Customer dropdown and display Customer Name alongside the ID.

Retail POS Sales (PossalesForm.tsx):
Displays the selected customer's Loyalty Tier, Available Points, and Points to Earn under the Customer selector.
Auto-populates the redeemable amount when LOYALTY_POINTS payment mode is selected and validates that a registered customer is chosen with sufficient points balance.

Restaurant POS Order Form (OrdersForm.tsx) & POS Terminal (terminal/page.tsx):
Displays the customer's Loyalty Status badge/card (BRONZE/SILVER/GOLD, available points, and points to earn).
Added Loyalty Points (LOYALTY_POINTS) payment mode to the Restaurant Terminal settlement modal with automatic balance suggestion and validation.