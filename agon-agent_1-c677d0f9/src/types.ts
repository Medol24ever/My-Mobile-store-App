import type { ProductCategory, RepairStatus, WalletType } from './theme';

export type { ProductCategory, RepairStatus, WalletType };

export type Role = 'Admin' | 'Cashier' | 'Technician';

export type User = {
  id: number;
  fullName: string;
  fullNameEn?: string;
  username: string;
  password: string;
  role: Role;
  createdAt: string;
};

export type Wallet = {
  id: number;
  type: WalletType;
  accountName: string;
  accountNameEn?: string;
  handle: string;
  balance: number;
};

export type TxType = 'Transfer_Out' | 'Deposit_In' | 'Sale_Payment' | 'Repair_Payment';

export type WalletTransaction = {
  id: number;
  walletId: number;
  type: TxType;
  amount: number;
  fee: number;
  shopFee: number;
  networkFee: number;
  counterparty: string;
  reference: string;
  userId: number;
  notes: string;
  createdAt: string;
};

export type Product = {
  id: number;
  name: string;
  nameEn?: string;
  category: ProductCategory;
  brand: string;
  model: string;
  purchasePrice: number;
  salePrice: number;
  stock: number;
  createdAt: string;
};

export type DeviceImei = {
  id: number;
  productId: number;
  number: string;
  status: 'In_Stock' | 'Sold';
};

export type InvoiceItem = {
  productId: number;
  name: string;
  nameEn?: string;
  category: ProductCategory;
  imei?: string;
  quantity: number;
  unitPrice: number;
  purchasePrice: number;
};

export type Invoice = {
  id: number;
  customerName: string;
  customerPhone: string;
  userId: number;
  total: number;
  profit: number;
  paymentMethod: 'Cash' | 'Wallet';
  walletId?: number;
  items: InvoiceItem[];
  createdAt: string;
};

export type RepairJob = {
  id: number;
  customerName: string;
  customerPhone: string;
  deviceModel: string;
  issue: string;
  status: RepairStatus;
  technicianId?: number;
  estimatedCost: number;
  finalCost: number;
  collected: boolean;
  createdAt: string;
  updatedAt: string;
};

export type Seq = {
  user: number;
  wallet: number;
  tx: number;
  product: number;
  imei: number;
  invoice: number;
  repair: number;
};

export type DB = {
  version: number;
  seq: Seq;
  users: User[];
  cashDrawer: { cash: number; lastUpdated: string };
  wallets: Wallet[];
  transactions: WalletTransaction[];
  products: Product[];
  imeis: DeviceImei[];
  invoices: Invoice[];
  repairs: RepairJob[];
};

export type CartItem = {
  key: string;
  productId: number;
  name: string;
  nameEn?: string;
  category: ProductCategory;
  imei?: string;
  quantity: number;
  unitPrice: number;
  purchasePrice: number;
  stock: number;
};
