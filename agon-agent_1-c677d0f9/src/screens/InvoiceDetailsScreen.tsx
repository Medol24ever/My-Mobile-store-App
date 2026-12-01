import React from 'react';
import { ScrollView, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import * as Clipboard from 'expo-clipboard';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useApp } from '../context/AppContext';
import { CATEGORY_META, cardShadow } from '../theme';
import { Btn, Card, Chip, EmptyState, InfoLine, Money, Row, Screen, ScreenHeader, Txt } from '../components/ui';

export default function InvoiceDetailsScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const id: number = route.params?.id;
  const { db, theme, s, lang, fmtMoney, fmtDate, fmtTime, cur, showToast } = useApp();
  const invoice = db.invoices.find((i) => i.id === id);

  if (!invoice) {
    return <Screen edges={['top', 'bottom']}><ScreenHeader title={s('الفاتورة', 'Invoice')} onBack={() => nav.goBack()} /><EmptyState icon="alert-circle-outline" title={s('الفاتورة غير موجودة', 'Invoice not found')} actionLabel={s('رجوع', 'Go back')} onAction={() => nav.goBack()} /></Screen>;
  }

  const cashier = db.users.find((u) => u.id === invoice.userId);
  const wallet = db.wallets.find((w) => w.id === invoice.walletId);
  const itemName = (i: { name: string; nameEn?: string }) => (lang === 'ar' ? i.name : (i.nameEn ?? i.name));

  const receipt = [
    `Mobayli POS — ${s('فاتورة', 'Invoice')} #${invoice.id}`,
    `${fmtDate(invoice.createdAt, true)}`,
    `${s('العميل', 'Customer')}: ${invoice.customerName}`,
    ...invoice.items.map((i) => `- ${itemName(i)} ${i.imei ? `(IMEI ${i.imei})` : `x${i.quantity}`} : ${fmtMoney(i.unitPrice * i.quantity)} ${cur}`),
    `${s('الإجمالي', 'Total')}: ${fmtMoney(invoice.total)} ${cur}`,
    `${s('الدفع', 'Payment')}: ${invoice.paymentMethod === 'Cash' ? 'Cash' : (wallet?.accountNameEn ?? wallet?.accountName ?? 'Wallet')}`,
  ].join('\n');

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title={`${s('فاتورة', 'Invoice')} #${invoice.id}`} subtitle={fmtDate(invoice.createdAt, true)} onBack={() => nav.goBack()} />
      <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <LinearGradient colors={theme.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 20, padding: 20, marginBottom: 16, ...cardShadow(theme.dark, 2) }}>
          <Row justifyContent="space-between">
            <View><Txt size={11} color="rgba(255,255,255,0.8)">{s('إجمالي الفاتورة', 'Invoice total')}</Txt><Txt size={30} weight="x" color="#fff" style={{ marginTop: 3 }}>{fmtMoney(invoice.total)} <Txt size={13} weight="b" color="rgba(255,255,255,0.8)">{cur}</Txt></Txt></View>
            <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.18)', alignItems: 'center', justifyContent: 'center' }}><Ionicons name="checkmark-done-outline" size={26} color="#fff" /></View>
          </Row>
          <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.22)', marginVertical: 14 }} />
          <Row justifyContent="space-between"><Txt size={10.5} color="rgba(255,255,255,0.8)">{s('طريقة الدفع', 'Payment method')}</Txt><Txt size={11.5} weight="b" color="#fff">{invoice.paymentMethod === 'Cash' ? s('كاش / درج الخزنة', 'Cash drawer') : (wallet ? (lang === 'ar' ? wallet.accountName : (wallet.accountNameEn ?? wallet.accountName)) : s('محفظة', 'Wallet'))}</Txt></Row>
          <Row justifyContent="space-between" style={{ marginTop: 7 }}><Txt size={10.5} color="rgba(255,255,255,0.8)">{s('الكاشير', 'Cashier')}</Txt><Txt size={11.5} weight="b" color="#fff">{cashier ? (lang === 'ar' ? cashier.fullName : (cashier.fullNameEn ?? cashier.fullName)) : '—'}</Txt></Row>
        </LinearGradient>

        <Card style={{ marginBottom: 16 }}>
          <Txt size={14} weight="b" style={{ marginBottom: 6 }}>{s('بيانات العميل', 'Customer details')}</Txt>
          <InfoLine icon="person-outline" label={s('الاسم', 'Name')} value={invoice.customerName} />
          <InfoLine icon="call-outline" label={s('الهاتف', 'Phone')} value={invoice.customerPhone || '—'} />
          <InfoLine icon="calendar-outline" label={s('التاريخ', 'Date')} value={fmtDate(invoice.createdAt, true)} />
          <InfoLine icon="pricetag-outline" label={s('رقم الفاتورة', 'Invoice #')} value={`#${invoice.id}`} />
        </Card>

        <Card style={{ marginBottom: 16 }}>
          <Txt size={14} weight="b" style={{ marginBottom: 10 }}>{s('الأصناف', 'Items')} ({invoice.items.length})</Txt>
          {invoice.items.map((i, idx) => (
            <View key={`${i.productId}-${i.imei ?? idx}`} style={{ paddingVertical: 10, borderBottomWidth: idx < invoice.items.length - 1 ? 1 : 0, borderBottomColor: theme.divider }}>
              <Row justifyContent="space-between">
                <Row gap={9} style={{ flex: 1 }}>
                  <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: `${CATEGORY_META[i.category].color}1A`, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={CATEGORY_META[i.category].icon as any} size={16} color={CATEGORY_META[i.category].color} /></View>
                  <View style={{ flex: 1 }}><Txt size={12} weight="b" line={1}>{itemName(i)}</Txt><Txt size={10} color={theme.muted}>{i.imei ? `IMEI: ${i.imei}` : `${fmtMoney(i.unitPrice, 0)} ${cur} × ${i.quantity}`}</Txt></View>
                </Row>
                <Txt size={12.5} weight="x">{fmtMoney(i.unitPrice * i.quantity, 0)}</Txt>
              </Row>
            </View>
          ))}
          <View style={{ height: 1, backgroundColor: theme.divider, marginVertical: 10 }} />
          <InfoLine label={s('الإجمالي', 'Subtotal')} value={`${fmtMoney(invoice.total)} ${cur}`} />
          <InfoLine icon="trending-up-outline" label={s('صافي الربح', 'Net profit')} value={`${fmtMoney(invoice.profit)} ${cur}`} color={theme.success} />
          <Row justifyContent="space-between" style={{ marginTop: 8 }}><Txt size={14} weight="b">{s('المطلوب', 'Total due')}</Txt><Money n={invoice.total} size={19} color={theme.primary} /></Row>
        </Card>

        <Row gap={10}>
          <Btn label={s('نسخ الفاتورة', 'Copy receipt')} icon="copy-outline" variant="secondary" style={{ flex: 1 }} onPress={async () => { await Clipboard.setStringAsync(receipt); showToast(s('تم نسخ نص الفاتورة', 'Receipt copied to clipboard'), 'success'); }} />
          <Btn label={s('سجل الفواتير', 'All invoices')} icon="receipt-outline" style={{ flex: 1 }} onPress={() => nav.navigate('Invoices')} />
        </Row>
        <View style={{ alignItems: 'center', marginTop: 22 }}><Chip label={s('تم تحديث المخزون والخزنة تلقائياً', 'Stock & cash updated automatically')} color={theme.success} icon="checkmark-circle-outline" /></View>
      </ScrollView>
    </Screen>
  );
}
