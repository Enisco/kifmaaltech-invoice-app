// Lightweight persistence for recent invoices, using the browser's
// localStorage. Per-device only (no backend) — good enough for an
// internal tool. All access is guarded so it never throws during SSR.

const KEY = "kifmaal.invoices.v1";

export interface InvoiceItem {
  id: number;
  description: string;
  qty: string;
  unitPrice: number;
  unitPriceInput?: string;
  amount: number;
  amountInput?: string;
}

// Free-form extra section shown under the totals (e.g. "Warranty coverage",
// "Payment terms"). Title and content are typed by the user.
export interface InvoiceNote {
  id: number;
  title: string;
  content: string;
}

// Bank details printed at the bottom of the invoice. Every field is optional;
// the block only shows when at least one is filled in.
export interface AccountDetails {
  bankName: string;
  accountName: string;
  accountNumber: string;
  vatNumber: string;
}

export const emptyAccount = (): AccountDetails => ({
  bankName: "",
  accountName: "",
  accountNumber: "",
  vatNumber: "",
});

export interface InvoiceData {
  invoiceNumber: string;
  date: string;
  title: string;
  customerName: string;
  customerAddress: string;
  items: InvoiceItem[];
  // Optional so invoices saved before this field existed still load.
  notes?: InvoiceNote[];
  account?: AccountDetails;
  // Hide the account block on this invoice without forgetting the details.
  // Undefined (older saved invoices) counts as shown.
  showAccount?: boolean;
  // Adds the "Customer acceptance & approval" signature/date lines.
  showAcceptance?: boolean;
}

export interface InvoiceRecord extends InvoiceData {
  savedAt: string;
}

function safeParse(raw: string): InvoiceRecord[] {
  try {
    const data = JSON.parse(raw);
    return Array.isArray(data) ? data : [];
  } catch {
    return [];
  }
}

export function loadInvoices(): InvoiceRecord[] {
  if (typeof window === "undefined") return [];
  return safeParse(window.localStorage.getItem(KEY) || "[]");
}

export function saveInvoice(invoice: InvoiceData): InvoiceRecord[] {
  if (typeof window === "undefined") return [];
  const all = loadInvoices();
  const record: InvoiceRecord = { ...invoice, savedAt: new Date().toISOString() };
  const next = [record, ...all].slice(0, 50);
  window.localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

export function deleteInvoice(savedAt: string): InvoiceRecord[] {
  if (typeof window === "undefined") return [];
  const next = loadInvoices().filter((i) => i.savedAt !== savedAt);
  window.localStorage.setItem(KEY, JSON.stringify(next));
  return next;
}

// Account details rarely change, so the last ones entered are remembered on
// this device and pre-filled on every new invoice.
const ACCOUNT_KEY = "kifmaal.account.v1";

export function loadAccountDetails(): AccountDetails {
  if (typeof window === "undefined") return emptyAccount();
  try {
    const raw = JSON.parse(window.localStorage.getItem(ACCOUNT_KEY) || "{}");
    return { ...emptyAccount(), ...(raw && typeof raw === "object" ? raw : {}) };
  } catch {
    return emptyAccount();
  }
}

export function saveAccountDetails(account: AccountDetails): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));
}
