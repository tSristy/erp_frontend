export interface LoyaltyProfileFormData {
  id: number;
  customerId: string;
  customerName: string;
  totalPointsEarned: number;
  currentPointsBalance: number;
}

export interface LoyaltyLedgerFormData {
  id: number;
  profileId: number;
  transactionDate: string;
  transactionType: "EARNED" | "REDEEMED";
  points: number;
  referenceTransactionNo: string;
}

export const crmMockData = {
  profiles: [
    { id: 1, customerId: "C-001", customerName: "Jane Smith (VIP)", totalPointsEarned: 1500, currentPointsBalance: 1200 },
    { id: 2, customerId: "C-002", customerName: "John Doe", totalPointsEarned: 300, currentPointsBalance: 300 },
    { id: 3, customerId: "C-003", customerName: "Alice Johnson", totalPointsEarned: 450, currentPointsBalance: 0 },
  ],
  ledgers: [
    { id: 101, profileId: 1, transactionDate: "2026-06-01", transactionType: "EARNED", points: 500, referenceTransactionNo: "ORD-101" },
    { id: 102, profileId: 1, transactionDate: "2026-06-03", transactionType: "EARNED", points: 1000, referenceTransactionNo: "ORD-105" },
    { id: 103, profileId: 1, transactionDate: "2026-06-04", transactionType: "REDEEMED", points: 300, referenceTransactionNo: "ORD-108" },
    { id: 104, profileId: 2, transactionDate: "2026-06-02", transactionType: "EARNED", points: 300, referenceTransactionNo: "ORD-102" },
  ] as LoyaltyLedgerFormData[]
};

export const findLoyaltyProfile = (id: number): LoyaltyProfileFormData | undefined => {
  return crmMockData.profiles.find(p => p.id === id);
};

export const findLoyaltyLedgers = (profileId: number): LoyaltyLedgerFormData[] => {
  return crmMockData.ledgers.filter(l => l.profileId === profileId);
};
