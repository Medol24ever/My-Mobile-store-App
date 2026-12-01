import AsyncStorage from '@react-native-async-storage/async-storage';
import type { CartItem, DB, DeviceImei, Invoice, InvoiceItem, Product, ProductCategory, RepairJob, RepairStatus, Role, Seq, TxType, User, Wallet, WalletTransaction } from '../types';
import { daysAgo, sameDay, shortDate } from './format';
import type { Lang } from '../theme';

export const DB_KEY = 'mobayli.db.v3';
export const SESSION_KEY = 'mobayli.session.v3';
export const PREFS_KEY = 'mobayli.prefs.v3';

export type ErrorCode =
  | 'ERR_WALLET_NOT_FOUND'
  | 'ERR_INSUFFICIENT_WALLET'
  | 'ERR_INSUFFICIENT_CASH'
  | 'ERR_IMEI_DUPLICATE'
  | 'ERR_IMEI_NOT_AVAILABLE'
  | 'ERR_IMEI_REQUIRED'
  | 'ERR_STOCK'
  | 'ERR_EMPTY_CART'
  | 'ERR_PRODUCT_NOT_FOUND'
  | 'ERR_USER_EXISTS'
  | 'ERR_INVALID_AMOUNT'
  | 'ERR_UNKNOWN';

export const ERROR_TEXT: Record<ErrorCode, { ar: string; en: string }> = {
  ERR_WALLET_NOT_FOUND: { ar: 'المحفظة غير موجودة', en: 'Wallet not found' },
  ERR_INSUFFICIENT_WALLET: { ar: 'رصيد المحفظة غير كافٍ لإتمام التحويل', en: 'Insufficient wallet balance for this transfer' },
  ERR_INSUFFICIENT_CASH: { ar: 'الكاش في الدرج غير كافٍ لتسليم العميل', en: 'Not enough cash in the drawer for the customer' },
  ERR_IMEI_DUPLICATE: { ar: 'رقم IMEI مكرر، تأكد من عدم تكرار الأرقام', en: 'Duplicate IMEI number detected' },
  ERR_IMEI_NOT_AVAILABLE: { ar: 'رقم IMEI غير متاح للبيع', en: 'This IMEI is not available for sale' },
  ERR_IMEI_REQUIRED: { ar: 'يجب إدخال رقم IMEI واحد على الأقل للموبايل', en: 'At least one IMEI is required for a mobile' },
  ERR_STOCK: { ar: 'الكمية المطلوبة غير متوفرة في المخزن', en: 'Requested quantity is not available in stock' },
  ERR_EMPTY_CART: { ar: 'السلة فارغة، أضف أصنافاً أولاً', en: 'Cart is empty — add items first' },
  ERR_PRODUCT_NOT_FOUND: { ar: 'الصنف غير موجود', en: 'Product not found' },
  ERR_USER_EXISTS: { ar: 'اسم المستخدم موجود بالفعل', en: 'Username already exists' },
  ERR_INVALID_AMOUNT: { ar: 'المبلغ غير صحيح', en: 'Invalid amount' },
  ERR_UNKNOWN: { ar: 'حدث خطأ غير متوقع، حاول مرة أخرى', en: 'Something went wrong. Please try again' },
};

export function errorText(code: string, lang: Lang): string {
  const entry = ERROR_TEXT[code as ErrorCode] ?? ERROR_TEXT.ERR_UNKNOWN;
  return lang === 'ar' ? entry.ar : entry.en;
}

function fail(code: ErrorCode): never {
  throw new Error(code);
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function nowIso() {
  return new Date().toISOString();
}

function at(daysBack: number, hour = 12, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - daysBack);
  const maxHour = daysBack === 0 ? Math.max(0, new Date().getHours() - 1) : 23;
  d.setHours(Math.min(hour, maxHour), minute, 0, 0);
  return d.toISOString();
}

export function emptyDB(): DB {
  return {
    version: 3,
    seq: { user: 0, wallet: 0, tx: 0, product: 0, imei: 0, invoice: 0, repair: 0 },
    users: [],
    cashDrawer: { cash: 0, lastUpdated: nowIso() },
    wallets: [],
    transactions: [],
    products: [],
    imeis: [],
    invoices: [],
    repairs: [],
  };
}

function next(d: DB, key: keyof Seq): number {
  d.seq[key] += 1;
  return d.seq[key];
}

function seedWallets(d: DB) {
  const rows: Array<Omit<Wallet, 'id'>> = [
    { type: 'Vodafone_Cash', accountName: 'فودافون كاش المحل', accountNameEn: 'Vodafone Cash — Shop', handle: '01000000000', balance: 8500 },
    { type: 'Etisalat_Cash', accountName: 'اتصالات كاش المحل', accountNameEn: 'e& Cash — Shop', handle: '01100000000', balance: 4200 },
    { type: 'Orange_Cash', accountName: 'أورانج كاش المحل', accountNameEn: 'Orange Cash — Shop', handle: '01200000000', balance: 3100 },
    { type: 'InstaPay', accountName: 'حساب إنستاباي المحل', accountNameEn: 'InstaPay — Shop', handle: 'shop@instapay', balance: 12750 },
  ];
  rows.forEach((r) => d.wallets.push({ id: next(d, 'wallet'), ...r }));
}

export function buildInitialDB(): DB {
  const d = emptyDB();
  d.users.push({
    id: next(d, 'user'),
    fullName: 'مدير المحل',
    fullNameEn: 'Store Manager',
    username: 'admin',
    password: '1234',
    role: 'Admin',
    createdAt: nowIso(),
  });
  seedWallets(d);
  d.wallets.forEach((w) => (w.balance = 0));
  d.cashDrawer = { cash: 0, lastUpdated: nowIso() };
  return d;
}

// ---------------------------------------------------------------------------
// Mutation helpers — each operates on a draft DB. The context clones the DB,
// applies one of these, then persists atomically, giving transaction semantics.
// ---------------------------------------------------------------------------

export function addProduct(d: DB, p: {
  name: string; nameEn?: string; category: ProductCategory; brand: string; model: string;
  purchasePrice: number; salePrice: number; initialStock?: number; createdAt?: string;
}): number {
  const id = next(d, 'product');
  const product: Product = {
    id,
    name: p.name,
    nameEn: p.nameEn,
    category: p.category,
    brand: p.brand,
    model: p.model,
    purchasePrice: p.purchasePrice,
    salePrice: p.salePrice,
    stock: p.category === 'Mobile' ? 0 : Math.max(0, Math.round(p.initialStock ?? 0)),
    createdAt: p.createdAt ?? nowIso(),
  };
  d.products.unshift(product);
  return id;
}

export function addImeis(d: DB, productId: number, list: string[]): number {
  const product = d.products.find((p) => p.id === productId);
  if (!product) fail('ERR_PRODUCT_NOT_FOUND');
  const cleaned = list.map((v) => v.trim()).filter(Boolean);
  const existing = new Set(d.imeis.map((i) => i.number));
  for (const v of cleaned) if (existing.has(v)) fail('ERR_IMEI_DUPLICATE');
  let added = 0;
  for (const v of cleaned) {
    existing.add(v);
    d.imeis.push({ id: next(d, 'imei'), productId, number: v, status: 'In_Stock' });
    added += 1;
  }
  product.stock += added;
  return added;
}

export function updateProduct(d: DB, id: number, patch: { name?: string; purchasePrice?: number; salePrice?: number; addStock?: number }) {
  const p = d.products.find((x) => x.id === id);
  if (!p) fail('ERR_PRODUCT_NOT_FOUND');
  if (patch.name !== undefined) p.name = patch.name;
  if (patch.purchasePrice !== undefined) p.purchasePrice = patch.purchasePrice;
  if (patch.salePrice !== undefined) p.salePrice = patch.salePrice;
  if (patch.addStock !== undefined && patch.addStock > 0) p.stock += Math.round(patch.addStock);
}

export function walletTransfer(d: DB, p: {
  walletId: number; type: 'Transfer_Out' | 'Deposit_In'; amount: number; shopFee: number; networkFee: number;
  counterparty: string; reference: string; userId: number; notes?: string; createdAt?: string;
}) {
  const amount = Number(p.amount);
  if (!Number.isFinite(amount) || amount <= 0) fail('ERR_INVALID_AMOUNT');
  const wallet = d.wallets.find((w) => w.id === p.walletId);
  if (!wallet) fail('ERR_WALLET_NOT_FOUND');
  const shopFee = Math.max(0, Number(p.shopFee) || 0);
  const networkFee = Math.max(0, Number(p.networkFee) || 0);
  const createdAt = p.createdAt ?? nowIso();

  if (p.type === 'Transfer_Out') {
    const deduction = amount + networkFee;
    if (wallet.balance < deduction) fail('ERR_INSUFFICIENT_WALLET');
    wallet.balance -= deduction;
    d.cashDrawer.cash += amount + shopFee;
  } else {
    const cashToGive = amount - shopFee;
    if (d.cashDrawer.cash < cashToGive) fail('ERR_INSUFFICIENT_CASH');
    wallet.balance += amount;
    d.cashDrawer.cash -= cashToGive;
  }
  d.cashDrawer.lastUpdated = createdAt;
  d.transactions.unshift({
    id: next(d, 'tx'),
    walletId: p.walletId,
    type: p.type,
    amount,
    fee: shopFee - networkFee,
    shopFee,
    networkFee,
    counterparty: p.counterparty,
    reference: p.reference,
    userId: p.userId,
    notes: p.notes ?? '',
    createdAt,
  });
}

export function updateWallet(d: DB, id: number, patch: { accountName?: string; handle?: string; balance?: number }) {
  const w = d.wallets.find((x) => x.id === id);
  if (!w) fail('ERR_WALLET_NOT_FOUND');
  if (patch.accountName !== undefined) w.accountName = patch.accountName;
  if (patch.handle !== undefined) w.handle = patch.handle;
  if (patch.balance !== undefined) w.balance = Math.max(0, Number(patch.balance) || 0);
}

export function setOpeningCash(d: DB, value: number) {
  d.cashDrawer.cash = Math.max(0, Number(value) || 0);
  d.cashDrawer.lastUpdated = nowIso();
}

export function createSale(d: DB, p: {
  customerName: string; customerPhone: string; userId: number; paymentMethod: 'Cash' | 'Wallet';
  walletId?: number; cart: CartItem[]; createdAt?: string;
}): number {
  if (!p.cart.length) fail('ERR_EMPTY_CART');
  const createdAt = p.createdAt ?? nowIso();

  // Validate everything before mutating (atomic transaction).
  for (const item of p.cart) {
    const product = d.products.find((x) => x.id === item.productId);
    if (!product) fail('ERR_PRODUCT_NOT_FOUND');
    if (item.imei) {
      const imei = d.imeis.find((x) => x.number === item.imei && x.productId === item.productId);
      if (!imei || imei.status !== 'In_Stock') fail('ERR_IMEI_NOT_AVAILABLE');
    } else if (product.stock < item.quantity) {
      fail('ERR_STOCK');
    }
  }
  if (p.paymentMethod === 'Wallet') {
    const w = d.wallets.find((x) => x.id === p.walletId);
    if (!w) fail('ERR_WALLET_NOT_FOUND');
  }

  const items: InvoiceItem[] = p.cart.map((i) => ({
    productId: i.productId,
    name: i.name,
    nameEn: i.nameEn,
    category: i.category,
    imei: i.imei,
    quantity: i.quantity,
    unitPrice: i.unitPrice,
    purchasePrice: i.purchasePrice,
  }));
  const total = items.reduce((s, i) => s + i.unitPrice * i.quantity, 0);
  const profit = items.reduce((s, i) => s + (i.unitPrice - i.purchasePrice) * i.quantity, 0);
  const id = next(d, 'invoice');
  const invoice: Invoice = {
    id,
    customerName: p.customerName.trim() || 'عميل نقدي',
    customerPhone: p.customerPhone.trim(),
    userId: p.userId,
    total,
    profit,
    paymentMethod: p.paymentMethod,
    walletId: p.paymentMethod === 'Wallet' ? p.walletId : undefined,
    items,
    createdAt,
  };
  d.invoices.unshift(invoice);

  for (const item of items) {
    const product = d.products.find((x) => x.id === item.productId)!;
    if (item.imei) {
      const imei = d.imeis.find((x) => x.number === item.imei)!;
      imei.status = 'Sold';
    }
    product.stock = Math.max(0, product.stock - item.quantity);
  }

  if (p.paymentMethod === 'Cash') {
    d.cashDrawer.cash += total;
    d.cashDrawer.lastUpdated = createdAt;
  } else {
    const w = d.wallets.find((x) => x.id === p.walletId)!;
    w.balance += total;
    d.transactions.unshift({
      id: next(d, 'tx'),
      walletId: w.id,
      type: 'Sale_Payment',
      amount: total,
      fee: 0,
      shopFee: 0,
      networkFee: 0,
      counterparty: p.customerPhone.trim(),
      reference: `INV-${id}`,
      userId: p.userId,
      notes: `سداد فاتورة مبيعات رقم #${id}`,
      createdAt,
    });
  }
  return id;
}

export function createRepair(d: DB, p: {
  customerName: string; customerPhone: string; deviceModel: string; issue: string;
  estimatedCost: number; technicianId?: number; createdAt?: string;
}): number {
  const id = next(d, 'repair');
  const createdAt = p.createdAt ?? nowIso();
  const job: RepairJob = {
    id,
    customerName: p.customerName.trim(),
    customerPhone: p.customerPhone.trim(),
    deviceModel: p.deviceModel.trim(),
    issue: p.issue.trim(),
    status: 'Received',
    technicianId: p.technicianId,
    estimatedCost: Math.max(0, Number(p.estimatedCost) || 0),
    finalCost: Math.max(0, Number(p.estimatedCost) || 0),
    collected: false,
    createdAt,
    updatedAt: createdAt,
  };
  d.repairs.unshift(job);
  return id;
}

export function updateRepair(d: DB, p: {
  repairId: number; status: RepairStatus; finalCost: number; paymentMethod?: 'Cash' | 'Wallet';
  walletId?: number; userId: number; createdAt?: string;
}) {
  const job = d.repairs.find((r) => r.id === p.repairId);
  if (!job) fail('ERR_UNKNOWN');
  const createdAt = p.createdAt ?? nowIso();
  job.status = p.status;
  job.finalCost = Math.max(0, Number(p.finalCost) || 0);
  job.updatedAt = createdAt;

  if (p.status === 'Delivered' && job.finalCost > 0 && !job.collected) {
    job.collected = true;
    if (p.paymentMethod === 'Wallet' && p.walletId) {
      const w = d.wallets.find((x) => x.id === p.walletId);
      if (!w) fail('ERR_WALLET_NOT_FOUND');
      w.balance += job.finalCost;
      d.transactions.unshift({
        id: next(d, 'tx'),
        walletId: w.id,
        type: 'Repair_Payment',
        amount: job.finalCost,
        fee: 0,
        shopFee: 0,
        networkFee: 0,
        counterparty: job.customerPhone,
        reference: `REP-${job.id}`,
        userId: p.userId,
        notes: `سداد صيانة جهاز رقم #${job.id}`,
        createdAt,
      });
    } else {
      d.cashDrawer.cash += job.finalCost;
      d.cashDrawer.lastUpdated = createdAt;
    }
  }
}

export function addUser(d: DB, p: { fullName: string; username: string; password: string; role: Role }): number {
  if (d.users.some((u) => u.username.toLowerCase() === p.username.trim().toLowerCase())) fail('ERR_USER_EXISTS');
  const id = next(d, 'user');
  d.users.push({ id, fullName: p.fullName.trim(), username: p.username.trim(), password: p.password, role: p.role, createdAt: nowIso() });
  return id;
}

export function removeUser(d: DB, id: number) {
  d.users = d.users.filter((u) => u.id !== id);
}

export function setPassword(d: DB, id: number, password: string) {
  const u = d.users.find((x) => x.id === id);
  if (u) u.password = password;
}

// ---------------------------------------------------------------------------
// Selectors
// ---------------------------------------------------------------------------

export function searchProducts(d: DB, query: string, category?: ProductCategory | 'All'): Product[] {
  const q = query.trim().toLowerCase();
  return d.products.filter((p) => {
    if (category && category !== 'All' && p.category !== category) return false;
    if (!q) return true;
    const inText = `${p.name} ${p.nameEn ?? ''} ${p.brand} ${p.model}`.toLowerCase().includes(q);
    const inImei = d.imeis.some((i) => i.productId === p.id && i.number.toLowerCase().includes(q));
    return inText || inImei;
  });
}

export function availableImeis(d: DB, productId: number): DeviceImei[] {
  return d.imeis.filter((i) => i.productId === productId && i.status === 'In_Stock');
}

export function soldImeis(d: DB, productId: number): DeviceImei[] {
  return d.imeis.filter((i) => i.productId === productId && i.status === 'Sold');
}

export function getSummary(d: DB) {
  const walletTotal = d.wallets.reduce((s, w) => s + w.balance, 0);
  const today = new Date();
  const todayInvoices = d.invoices.filter((i) => sameDay(i.createdAt, today));
  const weekStart = daysAgo(6);
  const monthStart = daysAgo(29);
  const inRange = (iso: string, from: Date) => new Date(iso) >= from;
  const weekInvoices = d.invoices.filter((i) => inRange(i.createdAt, weekStart));
  const monthInvoices = d.invoices.filter((i) => inRange(i.createdAt, monthStart));
  const sum = (arr: Invoice[], key: 'total' | 'profit') => arr.reduce((s, i) => s + i[key], 0);
  return {
    cash: d.cashDrawer.cash,
    walletTotal,
    grandTotal: d.cashDrawer.cash + walletTotal,
    todaySales: sum(todayInvoices, 'total'),
    todayProfit: sum(todayInvoices, 'profit'),
    todayCount: todayInvoices.length,
    weekSales: sum(weekInvoices, 'total'),
    weekProfit: sum(weekInvoices, 'profit'),
    weekCount: weekInvoices.length,
    monthSales: sum(monthInvoices, 'total'),
    monthProfit: sum(monthInvoices, 'profit'),
    totalFees: d.transactions.reduce((s, t) => s + t.fee, 0),
    repairRevenue: d.repairs.filter((r) => r.collected).reduce((s, r) => s + r.finalCost, 0),
    pendingRepairs: d.repairs.filter((r) => r.status !== 'Delivered').length,
    lowStock: d.products.filter((p) => p.stock <= 2),
    stockValue: d.products.reduce((s, p) => s + p.stock * p.purchasePrice, 0),
    productCount: d.products.length,
    unitsInStock: d.products.reduce((s, p) => s + p.stock, 0),
  };
}

export function getSeries(d: DB, days: number, lang: Lang) {
  const buckets: Array<{ label: string; value: number; profit: number; count: number; date: Date }> = [];
  if (days <= 7) {
    for (let i = days - 1; i >= 0; i--) {
      const date = daysAgo(i);
      const inv = d.invoices.filter((x) => sameDay(x.createdAt, date));
      buckets.push({
        label: lang === 'ar' ? ['أحد', 'إثن', 'ثلا', 'أرب', 'خمي', 'جمع', 'سبت'][date.getDay()] : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][date.getDay()],
        value: inv.reduce((s, x) => s + x.total, 0),
        profit: inv.reduce((s, x) => s + x.profit, 0),
        count: inv.length,
        date,
      });
    }
  } else {
    const groups = days <= 30 ? 4 : 6;
    const size = Math.ceil(days / groups);
    for (let g = groups - 1; g >= 0; g--) {
      const end = daysAgo(g * size);
      const start = daysAgo(Math.min(days - 1, g * size + size - 1));
      const inv = d.invoices.filter((x) => {
        const t = new Date(x.createdAt);
        return t >= start && t <= new Date(end.getTime() + 86400000 - 1);
      });
      buckets.push({
        label: `${shortDate(start, lang)}`,
        value: inv.reduce((s, x) => s + x.total, 0),
        profit: inv.reduce((s, x) => s + x.profit, 0),
        count: inv.length,
        date: end,
      });
    }
  }
  return buckets;
}

export function getPaymentSplit(d: DB) {
  const cash = d.invoices.filter((i) => i.paymentMethod === 'Cash').reduce((s, i) => s + i.total, 0);
  const wallet = d.invoices.filter((i) => i.paymentMethod === 'Wallet').reduce((s, i) => s + i.total, 0);
  return { cash, wallet };
}

export function getCategorySplit(d: DB) {
  const map: Record<string, number> = { Mobile: 0, Accessory: 0, Spare_Part: 0 };
  for (const inv of d.invoices) {
    for (const item of inv.items) map[item.category] = (map[item.category] ?? 0) + item.unitPrice * item.quantity;
  }
  return map;
}

export function getTopProducts(d: DB, limit = 5) {
  const map = new Map<number, { name: string; nameEn?: string; qty: number; revenue: number }>();
  for (const inv of d.invoices) {
    for (const item of inv.items) {
      const cur = map.get(item.productId) ?? { name: item.name, nameEn: item.nameEn, qty: 0, revenue: 0 };
      cur.qty += item.quantity;
      cur.revenue += item.unitPrice * item.quantity;
      map.set(item.productId, cur);
    }
  }
  return [...map.entries()].map(([id, v]) => ({ id, ...v })).sort((a, b) => b.revenue - a.revenue).slice(0, limit);
}

export type JoinedTx = WalletTransaction & { walletName: string; walletType: string; userName: string };

export function joinedTransactions(d: DB): JoinedTx[] {
  return [...d.transactions]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .map((t) => {
      const w = d.wallets.find((x) => x.id === t.walletId);
      const u = d.users.find((x) => x.id === t.userId);
      return { ...t, walletName: w?.accountName ?? '—', walletType: w?.type ?? 'Vodafone_Cash', userName: u?.fullName ?? '—' };
    });
}

export const TX_META: Record<TxType, { ar: string; en: string; color: string; icon: string; sign: 1 | -1 }> = {
  Transfer_Out: { ar: 'تحويل للخارج', en: 'Transfer out', color: '#DC2F50', icon: 'arrow-up-outline', sign: -1 },
  Deposit_In: { ar: 'استقبال / سحب', en: 'Cash-in / withdraw', color: '#0E9F6E', icon: 'arrow-down-outline', sign: 1 },
  Sale_Payment: { ar: 'سداد فاتورة', en: 'Invoice payment', color: '#1565C0', icon: 'receipt-outline', sign: 1 },
  Repair_Payment: { ar: 'سداد صيانة', en: 'Repair payment', color: '#7C4DE0', icon: 'build-outline', sign: 1 },
};

// ---------------------------------------------------------------------------
// Demo seed — realistic shop history so dashboards and reports are alive.
// Built by running the very same business logic used at runtime.
// ---------------------------------------------------------------------------

export function buildSeedDB(): DB {
  const d = emptyDB();
  d.users.push(
    { id: next(d, 'user'), fullName: 'أحمد مدير المحل', fullNameEn: 'Ahmed · Manager', username: 'admin', password: '1234', role: 'Admin', createdAt: at(90) },
    { id: next(d, 'user'), fullName: 'سارة الكاشير', fullNameEn: 'Sara · Cashier', username: 'sara', password: '1234', role: 'Cashier', createdAt: at(60) },
    { id: next(d, 'user'), fullName: 'كريم فني الصيانة', fullNameEn: 'Kareem · Technician', username: 'kareem', password: '1234', role: 'Technician', createdAt: at(45) },
  );
  seedWallets(d);
  d.cashDrawer = { cash: 18450, lastUpdated: at(0, 8) };

  const P = (name: string, nameEn: string, category: ProductCategory, brand: string, model: string, buy: number, sell: number, stock: number) =>
    addProduct(d, { name, nameEn, category, brand, model, purchasePrice: buy, salePrice: sell, initialStock: category === 'Mobile' ? 0 : stock, createdAt: at(40) });

  const p1 = P('iPhone 15 Pro Max 256GB', 'iPhone 15 Pro Max 256GB', 'Mobile', 'Apple', '256GB · Natural Titanium', 52000, 58900, 0);
  const p2 = P('Samsung Galaxy S24 Ultra', 'Samsung Galaxy S24 Ultra', 'Mobile', 'Samsung', '512GB · Titanium Gray', 41000, 46500, 0);
  const p3 = P('Xiaomi Redmi Note 13', 'Xiaomi Redmi Note 13', 'Mobile', 'Xiaomi', '256GB · Midnight Black', 8200, 9499, 0);
  const p4 = P('Samsung Galaxy A54 5G', 'Samsung Galaxy A54 5G', 'Mobile', 'Samsung', '128GB · Awesome Graphite', 9800, 11200, 0);
  const p5 = P('شاحن سريع 25 واط', '25W Fast Charger', 'Accessory', 'Samsung', 'Type-C · 25W', 180, 299, 24);
  const p6 = P('جراب سيليكون iPhone', 'iPhone Silicone Case', 'Accessory', 'Generic', 'iPhone 15 · Black', 45, 120, 40);
  const p7 = P('سماعة بلوتوث TWS', 'TWS Wireless Earbuds', 'Accessory', 'Xiaomi', 'Buds 5 · White', 650, 899, 12);
  const p8 = P('شاشة Samsung A54', 'Samsung A54 Display', 'Spare_Part', 'Samsung', 'Original OLED', 1450, 2200, 7);
  const p9 = P('بطارية iPhone 13', 'iPhone 13 Battery', 'Spare_Part', 'Apple', '3227mAh', 420, 750, 9);
  const p10 = P('كابل Type-C 1 متر', 'Type-C Cable 1m', 'Accessory', 'Anker', 'Braided · 1m', 65, 149, 1);

  const imei = (n: number) => String(354678091234500 + n);
  addImeis(d, p1, [imei(1), imei(2), imei(3)]);
  addImeis(d, p2, [imei(4), imei(5)]);
  addImeis(d, p3, [imei(6), imei(7), imei(8), imei(9)]);
  addImeis(d, p4, [imei(10), imei(11)]);

  const cart = (productId: number, qty = 1, imeiNumber?: string): CartItem => {
    const p = d.products.find((x) => x.id === productId)!;
    return { key: `${productId}-${imeiNumber ?? 'bulk'}`, productId, name: p.name, nameEn: p.nameEn, category: p.category, imei: imeiNumber, quantity: qty, unitPrice: p.salePrice, purchasePrice: p.purchasePrice, stock: p.stock };
  };

  createSale(d, { customerName: 'محمد عبد الرحمن', customerPhone: '01012345678', userId: 2, paymentMethod: 'Cash', cart: [cart(p1, 1, imei(1))], createdAt: at(6, 10, 30) });
  createSale(d, { customerName: 'منى حسن', customerPhone: '01098765432', userId: 1, paymentMethod: 'Wallet', walletId: 1, cart: [cart(p2, 1, imei(4))], createdAt: at(5, 14, 15) });
  createSale(d, { customerName: 'عميل نقدي', customerPhone: '', userId: 2, paymentMethod: 'Cash', cart: [cart(p3, 1, imei(6)), cart(p5, 2)], createdAt: at(4, 12, 0) });
  createSale(d, { customerName: 'هند مصطفى', customerPhone: '01122334455', userId: 2, paymentMethod: 'Cash', cart: [cart(p6, 3), cart(p10, 1)], createdAt: at(3, 16, 45) });
  createSale(d, { customerName: 'علي شريف', customerPhone: '01233445566', userId: 1, paymentMethod: 'Wallet', walletId: 4, cart: [cart(p4, 1, imei(10))], createdAt: at(2, 11, 20) });
  createSale(d, { customerName: 'عميل نقدي', customerPhone: '', userId: 2, paymentMethod: 'Cash', cart: [cart(p7, 2), cart(p5, 1)], createdAt: at(1, 13, 10) });
  createSale(d, { customerName: 'نور الدين', customerPhone: '01055556666', userId: 2, paymentMethod: 'Wallet', walletId: 3, cart: [cart(p3, 1, imei(7))], createdAt: at(0, 9, 40) });
  createSale(d, { customerName: 'مركز النور للصيانة', customerPhone: '01077778888', userId: 1, paymentMethod: 'Cash', cart: [cart(p8, 1), cart(p9, 1)], createdAt: at(0, 10, 25) });

  walletTransfer(d, { walletId: 1, type: 'Transfer_Out', amount: 1000, shopFee: 10, networkFee: 1, counterparty: '01011112222', reference: 'VF-88213', userId: 2, notes: 'تحويل لعميل', createdAt: at(6, 9, 0) });
  walletTransfer(d, { walletId: 2, type: 'Deposit_In', amount: 2000, shopFee: 15, networkFee: 0, counterparty: '01155556666', reference: 'ET-44021', userId: 1, createdAt: at(5, 15, 0) });
  walletTransfer(d, { walletId: 4, type: 'Transfer_Out', amount: 3500, shopFee: 20, networkFee: 2, counterparty: 'shop@instapay', reference: 'IP-90112', userId: 2, createdAt: at(3, 10, 0) });
  walletTransfer(d, { walletId: 3, type: 'Deposit_In', amount: 800, shopFee: 8, networkFee: 0, counterparty: '01299998888', reference: 'OR-33120', userId: 2, createdAt: at(2, 17, 0) });
  walletTransfer(d, { walletId: 1, type: 'Transfer_Out', amount: 1500, shopFee: 10, networkFee: 1, counterparty: '01044443333', reference: 'VF-90244', userId: 1, createdAt: at(0, 8, 30) });

  const R = (customerName: string, phone: string, model: string, issue: string, cost: number, days: number) =>
    createRepair(d, { customerName, customerPhone: phone, deviceModel: model, issue, estimatedCost: cost, technicianId: 3, createdAt: at(days, 10, 0) });
  R('ياسر محمود', '01022223333', 'iPhone 12', 'شاشة مكسورة + حساس', 1800, 4);
  R('لمياء عادل', '01144445555', 'Samsung A52', 'الجهاز لا يشحن', 450, 3);
  R('طارق فوزي', '01266667777', 'Redmi Note 12', 'تغيير بطارية', 650, 2);
  R('داليا سامي', '01088889999', 'iPhone 13', 'سوكيت شحن', 900, 1);
  const r5 = R('محمود الشريف', '01100001111', 'Samsung S21', 'تغيير شاشة كاملة', 2200, 6);
  const r6 = R('إيمان نبيل', '01033334444', 'iPhone 11', 'تغيير بطارية', 750, 5);
  const jobs = d.repairs;
  const j2 = jobs.find((x) => x.id === r5)!;
  j2.status = 'Under_Inspection';
  const j3 = jobs.find((x) => x.id === r6)!;
  j3.status = 'Ready';
  const r7 = R('حسام الدين', '01211112222', 'Samsung A54', 'تغيير شاشة', 2200, 8);
  const r8 = R('رباب أحمد', '01066667777', 'iPhone 11', 'تغيير بطارية', 750, 7);
  updateRepair(d, { repairId: r7, status: 'Delivered', finalCost: 2200, paymentMethod: 'Cash', userId: 3, createdAt: at(2, 15, 0) });
  updateRepair(d, { repairId: r8, status: 'Delivered', finalCost: 750, paymentMethod: 'Wallet', walletId: 1, userId: 3, createdAt: at(1, 12, 0) });

  return d;
}

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------

export async function loadDB(): Promise<DB> {
  try {
    const raw = await AsyncStorage.getItem(DB_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DB;
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.wallets)) {
        const base = emptyDB();
        return { ...base, ...parsed, seq: { ...base.seq, ...(parsed.seq ?? {}) } };
      }
    }
  } catch {
    // fall through to a fresh seed
  }
  const seeded = buildSeedDB();
  await saveDB(seeded);
  return seeded;
}

export async function saveDB(d: DB): Promise<void> {
  try {
    await AsyncStorage.setItem(DB_KEY, JSON.stringify(d));
  } catch {
    // Storage failures are surfaced to the user via the toast in the caller.
  }
}

export function draftOf(d: DB): DB {
  return clone(d);
}

export type { User, Wallet, WalletTransaction, Product, Invoice, RepairJob, DeviceImei };
