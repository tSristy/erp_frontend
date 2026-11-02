export interface LoyaltyProfileRecord {
  id: string | number;
  customerId: string | number | null;
  customerName?: string | null;
  totalPointsEarned: number | string;
  currentPointsBalance: number | string;
  loyaltyTier: string;
  customer?: { id?: string | number; name?: string } | null;
}

export interface LoyaltyProfileFormData {
  customerId: string | number | null;
  totalPointsEarned: number | string;
  currentPointsBalance: number | string;
  loyaltyTier: string;
}
