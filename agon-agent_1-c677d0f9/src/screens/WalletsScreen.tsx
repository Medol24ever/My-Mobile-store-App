import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useApp } from '../context/AppContext';
import { getSummary, joinedTransactions, setOpeningCash, updateWallet, walletTransfer, TX_META } from '../lib/db';
import { compact } from '../lib/format';
import { WALLET_META, cardShadow } from '../theme';
import type { Wallet } from '../types';
import { Btn, Card, Chip, EmptyState, IconBtn, InfoLine, Input, Money, ProgressBar, Row, Screen, ScreenHeader, SectionHeader, Sheet, Txt } from '../components/ui';

type Item = { key: string; type: 'summary' | 'cash' | 'wallets' | 'recent'; wallet?: Wallet };

export default function WalletsScreen() {
  const nav = useNavigation<any>();
  const { db, user, theme, s, lang, run, refresh, fmtMoney, fmtDate, fmtTime, cur } = useApp();
  const [refreshing, setRefreshing] = useState(false);
  const [txSheet, setTxSheet] = useState<{ wallet: Wallet; type: 'Transfer_Out' | 'Deposit_In' } | null>(null);
  const [editWallet, setEditWallet] = useState<Wallet | null>(null);
  const [cashSheet, setCashSheet] = useState(false);

  const [amount, setAmount] = useState('');
  const [shopFee, setShopFee] = useState('10');
  const [networkFee, setNetworkFee] = useState('1');
  const [counterparty, setCounterparty] = useState('');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [editName, setEditName] = useState('');
  const [editHandle, setEditHandle] = useState('');
  const [editBalance, setEditBalance] = useState('');
  const [cashValue, setCashValue] = useState('');

  const summary = useMemo(() => getSummary(db), [db]);
  const recent = useMemo(() => joinedTransactions(db).slice(0, 5), [db]);
  const isAdmin = user?.role === 'Admin';

  const openTx = (wallet: Wallet, type: 'Transfer_Out' | 'Deposit_In') => {
    setAmount(''); setShopFee('10'); setNetworkFee(type === 'Transfer_Out' ? '1' : '0');
    setCounterparty(''); setReference(''); setNotes('');
    setTxSheet({ wallet, type });
  };

  const openEdit = (w: Wallet) => {
    setEditName(w.accountName); setEditHandle(w.handle); setEditBalance(String(w.balance));
    setEditWallet(w);
  };

  const a = Number(amount) || 0;
  const sf = Number(shopFee) || 0;
  const nf = txSheet?.type === 'Transfer_Out' ? (Number(networkFee) || 0) : 0;
  const previewWallet = txSheet ? txSheet.wallet.balance + (txSheet.type === 'Transfer_Out' ? -(a + nf) : a) : 0;
  const previewCash = txSheet ? summary.cash + (txSheet.type === 'Transfer_Out' ? a + sf : -(a - sf)) : 0;

  const submitTx = () => {
    if (!txSheet || a <= 0) return;
    const ok = run(
      (d) => walletTransfer(d, {
        walletId: txSheet.wallet.id, type: txSheet.type, amount: a, shopFee: sf, networkFee: nf,
        counterparty: counterparty.trim(), reference: reference.trim(), notes: notes.trim(), userId: user?.id ?? 1,
      }),
      s('تم تسجيل العملية وتحديث الأرصدة بنجاح', 'Transaction recorded and balances updated'),
    );
    if (ok) setTxSheet(null);
  };

  const submitEdit = () => {
    if (!editWallet) return;
    const ok = run((d) => updateWallet(d, editWallet.id, { accountName: editName.trim(), handle: editHandle.trim(), balance: Number(editBalance) || 0 }), s('تم تحديث بيانات المحفظة', 'Wallet updated'));
    if (ok) setEditWallet(null);
  };

  const submitCash = () => {
    const ok = run((d) => setOpeningCash(d, Number(cashValue) || 0), s('تم تحديث رصيد الدرج', 'Cash drawer updated'));
    if (ok) setCashSheet(false);
  };

  const onRefresh = async () => { setRefreshing(true); await refresh(); setTimeout(() => setRefreshing(false), 400); };

  const data: Item[] = [
    { key: 'summary', type: 'summary' },
    { key: 'cash', type: 'cash' },
    { key: 'wallets', type: 'wallets' },
    { key: 'recent', type: 'recent' },
  ];

  const walletName = (w: Wallet) => (lang === 'ar' ? w.accountName : (w.accountNameEn ?? w.accountName));

  const render = ({ item }: { item: Item }) => {
    if (item.type === 'summary') {
      return (
        <Animated.View entering={FadeInDown.duration(350)} style={{ marginBottom: 16 }}>
          <LinearGradient colors={theme.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 22, padding: 20, ...cardShadow(theme.dark, 2) }}>
            <Txt size={12} color="rgba(255,255,255,0.8)">{s('إجمالي سيولة المحل', 'Total shop liquidity')}</Txt>
            <Txt size={31} weight="x" color="#fff" style={{ marginTop: 3 }}>{fmtMoney(summary.grandTotal)} <Txt size={14} weight="b" color="rgba(255,255,255,0.82)">{cur}</Txt></Txt>
            <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.2)', marginVertical: 16 }} />
            <Row gap={10}>
              <View style={{ flex: 1 }}><Txt size={10.5} color="rgba(255,255,255,0.78)">{s('كاش الدرج الفعلي', 'Actual cash')}</Txt><Txt size={17} weight="x" color="#FFD88A" style={{ marginTop: 3 }}>{compact(summary.cash)}</Txt></View>
              <View style={{ flex: 1 }}><Txt size={10.5} color="rgba(255,255,255,0.78)">{s('إجمالي المحافظ', 'Wallets total')}</Txt><Txt size={17} weight="x" color="#9CF3D8" style={{ marginTop: 3 }}>{compact(summary.walletTotal)}</Txt></View>
              <View style={{ flex: 1 }}><Txt size={10.5} color="rgba(255,255,255,0.78)">{s('صافي العمولات', 'Net fees')}</Txt><Txt size={17} weight="x" color="#fff" style={{ marginTop: 3 }}>{compact(summary.totalFees)}</Txt></View>
            </Row>
          </LinearGradient>
        </Animated.View>
      );
    }
    if (item.type === 'cash') {
      return (
        <Card style={{ marginBottom: 20 }} padding={15}>
          <Row justifyContent="space-between">
            <Row gap={11}>
              <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: theme.warningSoft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="cash-outline" size={21} color={theme.warning} /></View>
              <View><Txt size={14} weight="b">{s('درج الكاش / الخزنة', 'Cash drawer')}</Txt><Txt size={10.5} color={theme.muted}>{s('آخر تحديث', 'Updated')}: {fmtDate(db.cashDrawer.lastUpdated, true)}</Txt></View>
            </Row>
            {isAdmin ? <IconBtn icon="create-outline" onPress={() => { setCashValue(String(summary.cash)); setCashSheet(true); }} size={18} /> : null}
          </Row>
          <Money n={summary.cash} size={25} color={theme.warning} />
          <Txt size={10.5} color={theme.faint} style={{ marginTop: 4 }}>{s('يتم تحديثه تلقائياً مع كل عملية بيع أو تحويل', 'Auto-updated with every sale or transfer')}</Txt>
        </Card>
      );
    }
    if (item.type === 'wallets') {
      return (
        <View style={{ marginBottom: 20 }}>
          <SectionHeader title={s('المحافظ الإلكترونية وإنستاباي', 'E-wallets & InstaPay')} icon="wallet-outline" />
          {db.wallets.length === 0 ? <EmptyState icon="wallet-outline" title={s('لا توجد محافظ', 'No wallets')} /> : db.wallets.map((w, idx) => {
            const meta = WALLET_META[w.type];
            const share = summary.walletTotal > 0 ? w.balance / summary.walletTotal : 0;
            return (
              <Animated.View key={w.id} entering={FadeInDown.delay(idx * 60).duration(350)}>
                <Card style={{ marginBottom: 12 }} padding={15}>
                  <View style={{ position: 'absolute', top: 0, bottom: 0, [lang === 'ar' ? 'right' : 'left']: 0, width: 4, borderTopStartRadius: 18, borderBottomStartRadius: 18, backgroundColor: meta.color } as any} />
                  <Row justifyContent="space-between">
                    <Row gap={10} style={{ flex: 1 }}>
                      <View style={{ width: 40, height: 40, borderRadius: 13, backgroundColor: `${meta.color}1A`, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={meta.icon as any} size={20} color={meta.color} /></View>
                      <View style={{ flex: 1 }}>
                        <Row gap={6}><Txt size={14} weight="b" line={1} style={{ flex: 1 }}>{walletName(w)}</Txt>{isAdmin ? <TouchableOpacity onPress={() => openEdit(w)} hitSlop={8}><Ionicons name="create-outline" size={15} color={theme.faint} /></TouchableOpacity> : null}</Row>
                        <Txt size={10.5} color={theme.muted}>{w.handle} · {lang === 'ar' ? meta.ar : meta.en}</Txt>
                      </View>
                    </Row>
                  </Row>
                  <Row justifyContent="space-between" style={{ marginTop: 14, marginBottom: 8 }}>
                    <Txt size={10.5} color={theme.muted}>{s('الرصيد الحالي', 'Current balance')}</Txt>
                    <Money n={w.balance} size={19} color={meta.color} />
                  </Row>
                  <ProgressBar value={share} color={meta.color} height={5} />
                  <Row gap={9} style={{ marginTop: 14 }}>
                    <Btn label={s('تحويل للخارج', 'Transfer out')} icon="arrow-up-outline" variant="secondary" size="sm" onPress={() => openTx(w, 'Transfer_Out')} style={{ flex: 1 }} />
                    <Btn label={s('استقبال / سحب', 'Deposit in')} icon="arrow-down-outline" variant="success" size="sm" onPress={() => openTx(w, 'Deposit_In')} style={{ flex: 1 }} />
                  </Row>
                </Card>
              </Animated.View>
            );
          })}
        </View>
      );
    }
    return (
      <View style={{ marginBottom: 8 }}>
        <SectionHeader title={s('أحدث الحركات', 'Recent transactions')} icon="time-outline" action={s('السجل الكامل', 'Full log')} onAction={() => nav.navigate('Transactions')} />
        <Card padding={6}>
          {recent.length === 0 ? <Txt size={12} color={theme.muted} align="center" style={{ padding: 20 }}>{s('لا توجد حركات مسجلة حتى الآن', 'No transactions recorded yet')}</Txt> : recent.map((t, i) => {
            const meta = TX_META[t.type];
            return (
              <Row key={t.id} justifyContent="space-between" style={{ padding: 10, borderBottomWidth: i < recent.length - 1 ? 1 : 0, borderBottomColor: theme.divider }}>
                <Row gap={9} style={{ flex: 1 }}>
                  <View style={{ width: 32, height: 32, borderRadius: 10, backgroundColor: `${meta.color}1A`, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={meta.icon as any} size={16} color={meta.color} /></View>
                  <View style={{ flex: 1 }}><Txt size={11.5} weight="s" line={1}>{lang === 'ar' ? meta.ar : meta.en} · {t.walletName}</Txt><Txt size={9.5} color={theme.muted}>{fmtDate(t.createdAt)} · {fmtTime(t.createdAt)}</Txt></View>
                </Row>
                <Txt size={12.5} weight="b" color={meta.color}>{meta.sign > 0 ? '+' : '−'}{compact(t.amount)}</Txt>
              </Row>
            );
          })}
        </Card>
      </View>
    );
  };

  return (
    <Screen>
      <ScreenHeader
        title={s('المحافظ والخزنة', 'Wallets & cash')}
        subtitle={s('إدارة السيولة والتحويلات', 'Liquidity & transfers')}
        right={<><IconBtn icon="refresh-outline" onPress={onRefresh} size={18} />{isAdmin ? <IconBtn icon="settings-outline" onPress={() => nav.navigate('Settings')} size={18} /> : null}</>}
      />
      <FlatList data={data} keyExtractor={(i) => i.key} renderItem={render} contentContainerStyle={{ padding: 16, paddingBottom: 32 }} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />} />

      <Sheet
        visible={!!txSheet}
        onClose={() => setTxSheet(null)}
        title={txSheet ? (txSheet.type === 'Transfer_Out' ? s('تحويل من', 'Transfer from') : s('استقبال على', 'Deposit to')) + ' ' + walletName(txSheet.wallet) : ''}
        subtitle={txSheet ? (txSheet.type === 'Transfer_Out' ? s('يُخصم المبلغ ورسوم الشبكة من المحفظة ويُضاف للدرج', 'Amount + network fee leave the wallet, cash enters the drawer') : s('يُضاف المبلغ للمحفظة ويُسلّم العميل كاشاً من الدرج', 'Amount enters the wallet, cash is handed to the customer')) : ''}
        footer={<Btn label={txSheet?.type === 'Transfer_Out' ? s('تأكيد التحويل', 'Confirm transfer') : s('تأكيد الاستقبال', 'Confirm deposit')} icon="checkmark-circle-outline" variant={txSheet?.type === 'Transfer_Out' ? 'danger' : 'success'} onPress={submitTx} disabled={a <= 0} />}
      >
        <Input label={s('المبلغ (جنيه)', 'Amount (EGP)')} value={amount} onChangeText={setAmount} keyboardType="decimal-pad" icon="cash-outline" placeholder="0.00" />
        <View style={{ flexDirection: lang === 'ar' ? 'row-reverse' : 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Input label={s('عمولة المحل', 'Shop fee')} value={shopFee} onChangeText={setShopFee} keyboardType="decimal-pad" placeholder="0" /></View>
          {txSheet?.type === 'Transfer_Out' ? <View style={{ flex: 1 }}><Input label={s('رسوم الشبكة', 'Network fee')} value={networkFee} onChangeText={setNetworkFee} keyboardType="decimal-pad" placeholder="0" /></View> : null}
        </View>
        <Row gap={7} style={{ marginBottom: 16, flexWrap: 'wrap' }}>
          {[100, 500, 1000, 2000, 5000].map((v) => (
            <TouchableOpacity key={v} onPress={() => setAmount(String(v))} style={{ backgroundColor: theme.surfaceAlt, paddingHorizontal: 12, paddingVertical: 7, borderRadius: 9, borderWidth: 1, borderColor: theme.border }}>
              <Txt size={11} weight="b" color={theme.primary}>{compact(v)}</Txt>
            </TouchableOpacity>
          ))}
        </Row>
        <Input label={s('رقم العميل / عنوان إنستاباي', 'Customer number / InstaPay handle')} value={counterparty} onChangeText={setCounterparty} keyboardType="phone-pad" icon="person-outline" placeholder={s('اختياري', 'Optional')} />
        <Input label={s('رقم العملية المرجعي', 'Reference number')} value={reference} onChangeText={setReference} icon="barcode-outline" placeholder={s('اختياري', 'Optional')} />
        <Input label={s('ملاحظات', 'Notes')} value={notes} onChangeText={setNotes} icon="document-text-outline" placeholder={s('اختياري', 'Optional')} />
        <Card padding={13} flat style={{ backgroundColor: theme.surfaceAlt, marginTop: 2 }}>
          <Txt size={12} weight="b" style={{ marginBottom: 4 }}>{s('معاينة الأرصدة بعد العملية', 'Balance preview')}</Txt>
          <InfoLine icon="wallet-outline" label={s('رصيد المحفظة', 'Wallet balance')} value={`${fmtMoney(previewWallet)} ${cur}`} color={previewWallet < 0 ? theme.danger : theme.success} />
          <InfoLine icon="cash-outline" label={s('كاش الدرج', 'Cash drawer')} value={`${fmtMoney(previewCash)} ${cur}`} color={previewCash < 0 ? theme.danger : theme.success} />
          <InfoLine icon="swap-horizontal-outline" label={s('صافي عمولة المحل', 'Net shop commission')} value={`${fmtMoney(sf - nf)} ${cur}`} color={theme.purple} />
        </Card>
      </Sheet>

      <Sheet visible={!!editWallet} onClose={() => setEditWallet(null)} title={s('تعديل بيانات المحفظة', 'Edit wallet')} subtitle={s('للمدير فقط', 'Admin only')} footer={<Btn label={s('حفظ التعديلات', 'Save changes')} icon="save-outline" onPress={submitEdit} />}>
        <Input label={s('اسم المحفظة', 'Wallet name')} value={editName} onChangeText={setEditName} icon="wallet-outline" />
        <Input label={s('رقم الشريحة / إنستاباي', 'Phone / handle')} value={editHandle} onChangeText={setEditHandle} icon="call-outline" />
        <Input label={s('الرصيد الحالي', 'Current balance')} value={editBalance} onChangeText={setEditBalance} keyboardType="decimal-pad" icon="cash-outline" />
        <Chip label={s('تعديل الرصيد يُسجل كرصيد افتتاحي', 'Balance edits are treated as opening balance')} color={theme.warning} icon="information-circle-outline" />
      </Sheet>

      <Sheet visible={cashSheet} onClose={() => setCashSheet(false)} title={s('الأرصدة الافتتاحية للدرج', 'Opening cash balance')} subtitle={s('للمدير فقط', 'Admin only')} footer={<Btn label={s('حفظ الرصيد', 'Save balance')} icon="save-outline" onPress={submitCash} />}>
        <Input label={s('نقدية درج الكاش الفعلية', 'Actual cash in drawer')} value={cashValue} onChangeText={setCashValue} keyboardType="decimal-pad" icon="cash-outline" />
        <InfoLine label={s('الرصيد الحالي', 'Current balance')} value={`${fmtMoney(summary.cash)} ${cur}`} />
        <InfoLine label={s('إجمالي المحافظ', 'Wallets total')} value={`${fmtMoney(summary.walletTotal)} ${cur}`} />
      </Sheet>
    </Screen>
  );
}
