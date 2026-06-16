export type InvoiceStatus = 'draft' | 'paid' | 'pending';

export type Business = {
  id: number;
  name: string;
  gstin: string;
  address: string;
  mobile: string;
  tagline: string;
  state: string;
  stateCode: string;
  logoUri: string | null;
  bankName: string;
  bankAccount: string;
  ifsc: string;
  terms: string;
  jurisdiction: string;
};

export type Customer = {
  id: number;
  name: string;
  address: string;
  gstin: string;
  state: string;
  stateCode: string;
  phone: string;
  email: string;
};

export type Product = {
  id: number;
  name: string;
  hsnCode: string;
  unit: string;
  rate: number;
  taxPercent: number;
};

export type InvoiceItem = {
  id?: number;
  sNo: number;
  particulars: string;
  hsnCode: string;
  qty: number;
  unit: string;
  rate: number;
  amount: number;
};

export type Invoice = {
  id: number;
  invoiceNo: string;
  invoiceDate: string;
  customerId: number;
  transport: string;
  fromLocation: string;
  toLocation: string;
  subTotal: number;
  cgst: number;
  sgst: number;
  igst: number;
  grandTotal: number;
  amountInWords: string;
  status: InvoiceStatus;
  templateId: string;
  notes: string;
};
