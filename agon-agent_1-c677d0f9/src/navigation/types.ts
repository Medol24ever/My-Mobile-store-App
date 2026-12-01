export type TabName = 'Dashboard' | 'Wallets' | 'POS' | 'Inventory' | 'Repairs';

export type RootStackParamList = {
  Login: undefined;
  Main: { screen?: TabName; params?: { openAdd?: boolean } } | undefined;
  Transactions: undefined;
  Invoices: undefined;
  InvoiceDetails: { id: number };
  Reports: undefined;
  Settings: undefined;
  Users: undefined;
  More: undefined;
  ProductDetails: { id: number };
};
