import React, { useMemo, useState } from 'react';
import { FlatList, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useApp } from '../context/AppContext';
import { availableImeis, createSale, searchProducts } from '../lib/db';
import { CATEGORY_META, cardShadow } from '../theme';
import type { CartItem, DeviceImei, Product, ProductCategory } from '../types';
import { Btn, Card, Chip, EmptyState, IconBtn, InfoLine, Input, Money, Row, Screen, ScreenHeader, SearchBar, SectionHeader, Segmented, Sheet, Txt } from '../components/ui';

export default function PosScreen() {
  const nav = useNavigation<any>();
  const { db, user, theme, s, lang, run, fmtMoney, cur, showToast } = useApp();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | ProductCategory>('All');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [imeiPick, setImeiPick] = useState<{ product: Product; list: DeviceImei[] } | null>(null);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [payment, setPayment] = useState<'Cash' | 'Wallet'>('Cash');
  const [walletId, setWalletId] = useState<number | null>(db.wallets[0]?.id ?? null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [successId, setSuccessId] = useState<number | null>(null);

  const products = useMemo(() => searchProducts(db, query, category).filter((p) => p.stock > 0), [db, query, category]);
  const total = cart.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
  const profit = cart.reduce((sum, i) => sum + (i.unitPrice - i.purchasePrice) * i.quantity, 0);
  const productName = (p: { name: string; nameEn?: string }) => (lang === 'ar' ? p.name : (p.nameEn ?? p.name));

  const addProduct = (p: Product) => {
    if (p.category === 'Mobile') {
      const used = new Set(cart.map((c) => c.imei));
      const free = availableImeis(db, p.id).filter((i) => !used.has(i.number));
      if (!free.length) {
        showToast(s('لا توجد قطع متاحة أخرى من هذا الجهاز', 'No more units available for this device'), 'error');
        return;
      }
      setImeiPick({ product: p, list: free });
      return;
    }
    setCart((prev) => {
      const idx = prev.findIndex((c) => c.productId === p.id);
      if (idx >= 0) {
        if (prev[idx].quantity >= p.stock) {
          showToast(s('وصلت للحد الأقصى المتاح في المخزن', 'Maximum available stock reached'), 'error');
          return prev;
        }
        const copy = [...prev];
        copy[idx] = { ...copy[idx], quantity: copy[idx].quantity + 1 };
        return copy;
      }
      return [...prev, { key: `${p.id}-bulk`, productId: p.id, name: p.name, nameEn: p.nameEn, category: p.category, quantity: 1, unitPrice: p.salePrice, purchasePrice: p.purchasePrice, stock: p.stock }];
    });
  };

  const addImei = (p: Product, imei: string) => {
    setCart((prev) => [...prev, { key: `${p.id}-${imei}`, productId: p.id, name: p.name, nameEn: p.nameEn, category: p.category, imei, quantity: 1, unitPrice: p.salePrice, purchasePrice: p.purchasePrice, stock: p.stock }]);
    setImeiPick(null);
  };

  const changeQty = (key: string, delta: number) => {
    setCart((prev) => prev.map((c) => {
      if (c.key !== key) return c;
      const next = c.quantity + delta;
      if (next < 1 || next > c.stock) return c;
      return { ...c, quantity: next };
    }));
  };

  const checkout = () => {
    if (!cart.length) return;
    if (payment === 'Wallet' && !walletId) { showToast(s('اختر المحفظة', 'Choose a wallet'), 'error'); return; }
    const ok = run(
      (d) => createSale(d, {
        customerName, customerPhone, userId: user?.id ?? 1, paymentMethod: payment,
        walletId: payment === 'Wallet' ? walletId ?? undefined : undefined,
        cart,
      }),
    );
    if (ok) {
      // Retrieve the newest invoice id from a fresh draft by reading the sequence.
      const newId = db.seq.invoice + 1;
      setCart([]); setCustomerName(''); setCustomerPhone(''); setConfirmOpen(false); setSuccessId(newId);
    }
  };

  const walletOptions = db.wallets.map((w) => ({ value: w.id, label: lang === 'ar' ? w.accountName : (w.accountNameEn ?? w.accountName), icon: 'wallet-outline' as const }));
  const selectedWallet = db.wallets.find((w) => w.id === walletId);

  return (
    <Screen>
      <ScreenHeader
        title={s('نقطة البيع', 'Point of sale')}
        subtitle={s('فاتورة جديدة', 'New invoice')}
        right={<><IconBtn icon="receipt-outline" onPress={() => nav.navigate('Invoices')} size={19} /><IconBtn icon="cart-outline" badge={cart.length} onPress={() => setConfirmOpen(true)} size={19} /></>}
      />

      <View style={{ paddingHorizontal: 16, paddingTop: 14, gap: 10 }}>
        <SearchBar value={query} onChange={setQuery} placeholder={s('ابحث باسم الصنف، الماركة أو IMEI...', 'Search product, brand or IMEI...')} />
        <Segmented compact value={category} onChange={(v) => setCategory(v as any)} options={[
          { value: 'All', label: s('الكل', 'All') },
          { value: 'Mobile', label: s('موبايل', 'Mobiles') },
          { value: 'Accessory', label: s('إكسسوار', 'Accessories') },
          { value: 'Spare_Part', label: s('قطع غيار', 'Parts') },
        ]} />
      </View>

      <View style={{ marginTop: 14 }}>
        <View style={{ paddingHorizontal: 16, marginBottom: 8 }}><Txt size={12} weight="b" color={theme.muted}>{s('الأصناف المتاحة', 'Available products')} · {products.length}</Txt></View>
        {products.length === 0 ? (
          <View style={{ height: 116, alignItems: 'center', justifyContent: 'center' }}><Txt size={12} color={theme.faint}>{s('لا توجد أصناف مطابقة', 'No matching products')}</Txt></View>
        ) : (
          <FlatList
            horizontal
            data={products}
            keyExtractor={(p) => String(p.id)}
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, gap: 10 }}
            renderItem={({ item, index }) => {
              const meta = CATEGORY_META[item.category];
              return (
                <Animated.View entering={FadeInDown.delay(Math.min(index, 6) * 40).duration(300)}>
                  <TouchableOpacity onPress={() => addProduct(item)} activeOpacity={0.85} style={{ width: 148, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border, borderRadius: 16, padding: 12, ...cardShadow(theme.dark, 1) }}>
                    <Row justifyContent="space-between">
                      <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: `${meta.color}1A`, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={meta.icon as any} size={18} color={meta.color} /></View>
                      <Chip label={`${item.stock}`} color={item.stock <= 2 ? theme.danger : theme.success} small />
                    </Row>
                    <Txt size={12} weight="b" line={2} style={{ marginTop: 10, minHeight: 34 }}>{productName(item)}</Txt>
                    <Txt size={10} color={theme.muted} line={1}>{item.brand} · {item.model}</Txt>
                    <Row justifyContent="space-between" style={{ marginTop: 9 }}>
                      <Txt size={13} weight="x" color={theme.primary}>{fmtMoney(item.salePrice, 0)}</Txt>
                      <Ionicons name="add-circle" size={20} color={theme.primary} />
                    </Row>
                  </TouchableOpacity>
                </Animated.View>
              );
            }}
          />
        )}
      </View>

      <View style={{ flex: 1, marginTop: 14 }}>
        <View style={{ paddingHorizontal: 16 }}><SectionHeader title={s('سلة الفاتورة', 'Cart')} icon="cart-outline" action={cart.length ? s('إفراغ', 'Clear') : undefined} onAction={() => setCart([])} /></View>
        {cart.length === 0 ? (
          <EmptyState icon="cart-outline" title={s('السلة فارغة', 'Your cart is empty')} subtitle={s('اضغط على أي صنف بالأعلى لإضافته للفاتورة', 'Tap a product above to add it to the invoice')} />
        ) : (
          <FlatList
            data={cart}
            keyExtractor={(c) => c.key}
            contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 8 }}
            showsVerticalScrollIndicator={false}
            renderItem={({ item, index }) => (
              <Animated.View entering={FadeInDown.delay(Math.min(index, 5) * 40).duration(250)}>
                <Card padding={12} style={{ marginBottom: 9 }}>
                  <Row justifyContent="space-between">
                    <Row gap={10} style={{ flex: 1 }}>
                      <View style={{ width: 36, height: 36, borderRadius: 11, backgroundColor: theme.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={CATEGORY_META[item.category].icon as any} size={18} color={theme.primary} /></View>
                      <View style={{ flex: 1 }}>
                        <Txt size={12.5} weight="b" line={1}>{productName(item)}</Txt>
                        <Txt size={10} color={theme.muted}>{item.imei ? `IMEI: ${item.imei}` : `${fmtMoney(item.unitPrice, 0)} ${cur} × ${item.quantity}`}</Txt>
                      </View>
                    </Row>
                    <Row gap={8}>
                      <Txt size={13} weight="x">{fmtMoney(item.unitPrice * item.quantity, 0)}</Txt>
                      <IconBtn icon="trash-outline" onPress={() => setCart((prev) => prev.filter((c) => c.key !== item.key))} size={16} bg={theme.dangerSoft} color={theme.danger} style={{ width: 30, height: 30, borderRadius: 9 }} />
                    </Row>
                  </Row>
                  {!item.imei ? (
                    <Row gap={8} style={{ marginTop: 10, justifyContent: 'flex-end' }}>
                      <IconBtn icon="remove-outline" onPress={() => changeQty(item.key, -1)} size={15} style={{ width: 28, height: 28, borderRadius: 8 }} />
                      <Txt size={12} weight="b">{item.quantity}</Txt>
                      <IconBtn icon="add-outline" onPress={() => changeQty(item.key, 1)} size={15} style={{ width: 28, height: 28, borderRadius: 8 }} />
                    </Row>
                  ) : null}
                </Card>
              </Animated.View>
            )}
          />
        )}
      </View>

      <View style={{ backgroundColor: theme.surface, borderTopWidth: 1, borderTopColor: theme.border, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14, borderTopStartRadius: 22, borderTopEndRadius: 22, ...cardShadow(theme.dark, 2) }}>
        <View style={{ flexDirection: lang === 'ar' ? 'row-reverse' : 'row', gap: 9, marginBottom: 10 }}>
          <View style={{ flex: 1 }}><Input label="" value={customerName} onChangeText={setCustomerName} placeholder={s('اسم العميل (اختياري)', 'Customer (optional)')} icon="person-outline" /></View>
          <View style={{ flex: 1 }}><Input label="" value={customerPhone} onChangeText={setCustomerPhone} placeholder={s('رقم الهاتف', 'Phone')} icon="call-outline" keyboardType="phone-pad" /></View>
        </View>
        <Segmented compact value={payment} onChange={(v) => setPayment(v as any)} options={[{ value: 'Cash', label: s('كاش', 'Cash'), icon: 'cash-outline' }, { value: 'Wallet', label: s('محفظة', 'Wallet'), icon: 'wallet-outline' }]} />
        {payment === 'Wallet' ? (
          <View style={{ marginTop: 9 }}>
            <Row gap={7} style={{ flexWrap: 'wrap' }}>
              {db.wallets.map((w) => (
                <TouchableOpacity key={w.id} onPress={() => setWalletId(w.id)} style={{ paddingHorizontal: 11, paddingVertical: 7, borderRadius: 10, backgroundColor: walletId === w.id ? theme.primary : theme.surfaceAlt, borderWidth: 1, borderColor: walletId === w.id ? theme.primary : theme.border }}>
                  <Txt size={10.5} weight="b" color={walletId === w.id ? theme.onPrimary : theme.muted}>{lang === 'ar' ? w.accountName : (w.accountNameEn ?? w.accountName)}</Txt>
                </TouchableOpacity>
              ))}
            </Row>
          </View>
        ) : null}
        <Row justifyContent="space-between" style={{ marginTop: 12 }}>
          <View><Txt size={10.5} color={theme.muted}>{s('الإجمالي المطلوب', 'Total due')}</Txt><Money n={total} size={22} color={theme.primary} /></View>
          <Btn label={s('إتمام البيع', 'Checkout')} icon="checkmark-circle-outline" onPress={() => cart.length ? setConfirmOpen(true) : undefined} disabled={!cart.length} full={false} style={{ minWidth: 150 }} />
        </Row>
      </View>

      <Sheet visible={!!imeiPick} onClose={() => setImeiPick(null)} title={s('اختر رقم IMEI', 'Select IMEI')} subtitle={imeiPick ? productName(imeiPick.product) : ''}>
        {imeiPick?.list.map((i) => (
          <TouchableOpacity key={i.id} onPress={() => addImei(imeiPick.product, i.number)} style={{ flexDirection: lang === 'ar' ? 'row-reverse' : 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: theme.divider }}>
            <Ionicons name="barcode-outline" size={20} color={theme.primary} />
            <View style={{ flex: 1 }}><Txt size={13} weight="b">{i.number}</Txt><Txt size={10} color={theme.success}>{s('متاح للبيع', 'Available')}</Txt></View>
            <Ionicons name="add-circle-outline" size={20} color={theme.primary} />
          </TouchableOpacity>
        ))}
      </Sheet>

      <Sheet visible={confirmOpen} onClose={() => setConfirmOpen(false)} title={s('تأكيد الفاتورة', 'Confirm invoice')} subtitle={`${cart.length} ${s('أصناف', 'items')}`} footer={<Btn label={s('إصدار الفاتورة', 'Issue invoice')} icon="checkmark-done-outline" variant="success" onPress={checkout} />}>
        {cart.map((c) => <InfoLine key={c.key} label={`${productName(c)} ${c.imei ? `· ${c.imei}` : `× ${c.quantity}`}`} value={`${fmtMoney(c.unitPrice * c.quantity, 0)} ${cur}`} />)}
        <View style={{ height: 1, backgroundColor: theme.divider, marginVertical: 8 }} />
        <InfoLine icon="person-outline" label={s('العميل', 'Customer')} value={customerName.trim() || s('عميل نقدي', 'Walk-in customer')} />
        <InfoLine icon="card-outline" label={s('طريقة الدفع', 'Payment')} value={payment === 'Cash' ? s('كاش / درج الخزنة', 'Cash drawer') : (selectedWallet ? (lang === 'ar' ? selectedWallet.accountName : (selectedWallet.accountNameEn ?? selectedWallet.accountName)) : '—')} />
        <InfoLine icon="trending-up-outline" label={s('الربح المتوقع', 'Expected profit')} value={`${fmtMoney(profit, 0)} ${cur}`} color={theme.success} />
        <View style={{ height: 1, backgroundColor: theme.divider, marginVertical: 8 }} />
        <Row justifyContent="space-between"><Txt size={14} weight="b">{s('الإجمالي', 'Total')}</Txt><Money n={total} size={20} color={theme.primary} /></Row>
      </Sheet>

      <Sheet visible={successId !== null} onClose={() => setSuccessId(null)} title={s('تم إصدار الفاتورة', 'Invoice created')} subtitle={`#${successId}`} footer={
        <Row gap={10}>
          <Btn label={s('فاتورة جديدة', 'New sale')} variant="secondary" onPress={() => setSuccessId(null)} style={{ flex: 1 }} />
          <Btn label={s('عرض الفاتورة', 'View invoice')} icon="receipt-outline" onPress={() => { const id = successId; setSuccessId(null); nav.navigate('InvoiceDetails', { id }); }} style={{ flex: 1 }} />
        </Row>
      }>
        <View style={{ alignItems: 'center', paddingVertical: 12 }}>
          <View style={{ width: 72, height: 72, borderRadius: 24, backgroundColor: theme.successSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}><Ionicons name="checkmark-done-outline" size={38} color={theme.success} /></View>
          <Txt size={17} weight="x" align="center">{s('تم تحديث المخزون والخزنة تلقائياً', 'Stock and cash updated automatically')}</Txt>
          <Txt size={12} color={theme.muted} align="center" style={{ marginTop: 6 }}>{s('رقم الفاتورة', 'Invoice number')} #{successId}</Txt>
        </View>
      </Sheet>
    </Screen>
  );
}
