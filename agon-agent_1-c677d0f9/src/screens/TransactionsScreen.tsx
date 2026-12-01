import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useApp } from '../context/AppContext';
import { joinedTransactions, setOpeningCash, TX_META } from '../lib/db';
import { compact, sameDay } from '../lib/format';
import { daysAgo } from '../lib/format';
import type { TxType } from '../types';
import { Btn, Card, EmptyState, IconBtn, InfoLine, Input, Row, Screen, ScreenHeader, SearchBar, SectionHeader, Segmented, Sheet, Txt } from '../components/ui';

type Filter = 'All' | TxType;

export default function TransactionsScreen() {
  const nav = useNavigation<any>();
  const { db, user, theme, s, lang, run, refresh, fmtMoney, fmtDate, fmtTime, cur } = useApp();
  const [filter, setFilter] = useState<Filter>('All');
  const [walletFilter, setWalletFilter] = useState<number | 'All'>('All');
  const [period, setPeriod] = useState('all');
  const [query, setQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [cashOpen, setCashOpen] = useState(false);
  const [cashValue, setCashValue] = useState('');

  const all = useMemo(() => joinedTransactions(db), [db]);
  const list = useMemo(() => all.filter((t) => {
    if (filter !== 'All' && t.type !== filter) return false;
    if (walletFilter !== 'All' && t.walletId !== walletFilter) return false;
    if (period === 'today' && !sameDay(t.createdAt, new Date())) return false;
    if (period === 'week' && new Date(t.createdAt) < daysAgo(6)) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      if (!`${t.reference} ${t.counterparty} ${t.notes} ${t.walletName} ${t.userName}`.toLowerCase().includes(q)) return false;
    }
    return true;
  }), [all, filter, walletFilter, period, query]);

  const volume = list.reduce((a, b) => a + b.amount, 0);
  const fees = list.reduce((a, b) => a + b.fee, 0);
  const onRefresh = async () => { setRefreshing(true); await refresh(); setTimeout(() => setRefreshing(false), 400); };

  const filters: Array<{ value: Filter; label: string }> = [
    { value: 'All', label: s('الكل', 'All') },
    { value: 'Transfer_Out', label: s('تحويل', 'Transfers') },
    { value: 'Deposit_In', label: s('استقبال', 'Deposits') },
    { value: 'Sale_Payment', label: s('مبيعات', 'Sales') },
    { value: 'Repair_Payment', label: s('صيانة', 'Repairs') },
  ];

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader
        title={s('سجل الحركات', 'Transaction log')}
        subtitle={s('كل حركات المحافظ والكاش', 'All wallet & cash movements')}
        onBack={() => nav.goBack()}
        right={<><IconBtn icon="refresh-outline" onPress={onRefresh} size={18} />{user?.role === 'Admin' ? <IconBtn icon="settings-outline" onPress={() => { setCashValue(String(db.cashDrawer.cash)); setCashOpen(true); }} size={18} /> : null}</>}
      />

      <View style={{ paddingHorizontal: 16, paddingTop: 14, gap: 10 }}>
        <SearchBar value={query} onChange={setQuery} placeholder={s('ابحث برقم المرجع أو رقم العميل...', 'Search reference or customer number...')} />
        <Segmented compact value={period} onChange={setPeriod} options={[{ value: 'today', label: s('اليوم', 'Today') }, { value: 'week', label: s('٧ أيام', '7 days') }, { value: 'all', label: s('الكل', 'All') }]} />
      </View>

      <View style={{ paddingTop: 12 }}>
        <FlatList
          horizontal
          data={filters}
          keyExtractor={(f) => f.value}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
          renderItem={({ item }) => {
            const active = filter === item.value;
            return (
              <TouchableOpacity onPress={() => setFilter(item.value)} style={{ paddingHorizontal: 13, paddingVertical: 8, borderRadius: 11, backgroundColor: active ? theme.primary : theme.surface, borderWidth: 1, borderColor: active ? theme.primary : theme.border }}>
                <Txt size={11} weight="b" color={active ? theme.onPrimary : theme.muted}>{item.label}</Txt>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      <FlatList
        data={list}
        keyExtractor={(t) => String(t.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        ListHeaderComponent={
          <View style={{ marginBottom: 14 }}>
            <Card>
              <Row gap={9} style={{ alignItems: 'stretch' }}>
                <View style={{ flex: 1 }}><Txt size={10} color={theme.muted}>{s('عدد الحركات', 'Transactions')}</Txt><Txt size={19} weight="x">{list.length}</Txt></View>
                <View style={{ flex: 1 }}><Txt size={10} color={theme.muted}>{s('حجم الحركات', 'Volume')}</Txt><Txt size={19} weight="x" color={theme.primary}>{compact(volume)}</Txt></View>
                <View style={{ flex: 1 }}><Txt size={10} color={theme.muted}>{s('صافي العمولات', 'Net fees')}</Txt><Txt size={19} weight="x" color={theme.success}>{compact(fees)}</Txt></View>
              </Row>
              <View style={{ height: 1, backgroundColor: theme.divider, marginVertical: 12 }} />
              <Row gap={7} style={{ flexWrap: 'wrap' }}>
                <TouchableOpacity onPress={() => setWalletFilter('All')} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9, backgroundColor: walletFilter === 'All' ? theme.accent : theme.surfaceAlt }}><Txt size={10} weight="b" color={walletFilter === 'All' ? '#fff' : theme.muted}>{s('كل المحافظ', 'All wallets')}</Txt></TouchableOpacity>
                {db.wallets.map((w) => (
                  <TouchableOpacity key={w.id} onPress={() => setWalletFilter(w.id)} style={{ paddingHorizontal: 10, paddingVertical: 6, borderRadius: 9, backgroundColor: walletFilter === w.id ? theme.accent : theme.surfaceAlt }}><Txt size={10} weight="b" color={walletFilter === w.id ? '#fff' : theme.muted}>{lang === 'ar' ? w.accountName : (w.accountNameEn ?? w.accountName)}</Txt></TouchableOpacity>
                ))}
              </Row>
            </Card>
            <View style={{ marginTop: 16 }}><SectionHeader title={s('الحركات', 'Movements')} icon="list-outline" /></View>
          </View>
        }
        ListEmptyComponent={<EmptyState icon="receipt-outline" title={s('لا توجد حركات مطابقة', 'No matching transactions')} subtitle={s('جرّب تغيير عوامل الفلترة', 'Try changing the filters')} />}
        renderItem={({ item, index }) => {
          const meta = TX_META[item.type];
          return (
            <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 35).duration(280)}>
              <Card padding={13} style={{ marginBottom: 9 }}>
                <Row justifyContent="space-between">
                  <Row gap={10} style={{ flex: 1 }}>
                    <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: `${meta.color}1A`, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={meta.icon as any} size={19} color={meta.color} /></View>
                    <View style={{ flex: 1 }}>
                      <Txt size={12.5} weight="b" line={1}>{lang === 'ar' ? meta.ar : meta.en} · {item.walletName}</Txt>
                      <Txt size={10} color={theme.muted}>{fmtDate(item.createdAt)} · {fmtTime(item.createdAt)}</Txt>
                    </View>
                  </Row>
                  <Txt size={14} weight="x" color={meta.color}>{meta.sign > 0 ? '+' : '−'}{fmtMoney(item.amount, 0)}</Txt>
                </Row>
                <View style={{ marginTop: 10, paddingTop: 9, borderTopWidth: 1, borderTopColor: theme.divider }}>
                  <Row justifyContent="space-between" style={{ marginBottom: 5 }}>
                    <Txt size={10} color={theme.muted}>{s('الطرف المقابل', 'Counterparty')}: {item.counterparty || '—'}</Txt>
                    <Txt size={10} color={theme.muted}>{s('المرجع', 'Ref')}: {item.reference || '—'}</Txt>
                  </Row>
                  <Row justifyContent="space-between">
                    <Txt size={10} color={theme.muted}>{s('بواسطة', 'By')}: {item.userName}</Txt>
                    <Txt size={10} weight="b" color={item.fee >= 0 ? theme.success : theme.danger}>{s('صافي العمولة', 'Net fee')}: {fmtMoney(item.fee, 0)} {cur}</Txt>
                  </Row>
                  {item.notes ? <Txt size={10} color={theme.faint} style={{ marginTop: 5 }}>{item.notes}</Txt> : null}
                </View>
              </Card>
            </Animated.View>
          );
        }}
      />

      <Sheet visible={cashOpen} onClose={() => setCashOpen(false)} title={s('الأرصدة الافتتاحية للدرج', 'Opening cash balance')} subtitle={s('للمدير فقط', 'Admin only')} footer={<Btn label={s('حفظ الرصيد', 'Save balance')} icon="save-outline" onPress={() => { const ok = run((d) => setOpeningCash(d, Number(cashValue) || 0), s('تم تحديث رصيد الدرج', 'Cash drawer updated')); if (ok) setCashOpen(false); }} />}>
        <Input label={s('نقدية درج الكاش الفعلية', 'Actual cash in drawer')} value={cashValue} onChangeText={setCashValue} keyboardType="decimal-pad" icon="cash-outline" />
        <InfoLine label={s('الرصيد الحالي', 'Current balance')} value={`${fmtMoney(db.cashDrawer.cash)} ${cur}`} />
      </Sheet>
    </Screen>
  );
}
