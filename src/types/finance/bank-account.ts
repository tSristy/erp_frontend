import { AccountRecord } from "./account";

export interface BankAccountRecord {
  id?: number;
  accountName: string;
  bankName: string;
  branchName?: string;
  accountNumber: string;
  routingNumber?: string;
  currencyCode?: string;
  account?: AccountRecord;
  active: boolean;
}
