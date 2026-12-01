import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useApp } from '../context/AppContext';
import { compact } from '../lib/format';
import { Btn, Card, Chip, EmptyState, IconBtn, Money, Row, Screen, ScreenHeader, SearchBar, SectionHeader, Segmented, Txt } from '../components/ui';

export default function InvoicesScreen() {
  const nav = useNavigation<any>();
  const { db, theme, s, refresh, fmtMoney, fmtDate, fmtTime, cur } = useApp();
  const [query, setQuery] = useState('');
  const [method, setMethod] = useState('all');
  const [refreshing, setRefreshing] = useState(false);

  const list = useMemo(() => db.invoices.filter((i) => {
    if (method !== 'all' && i.paymentMethod.toLowerCase() !== method) return false;
    if (query.trim()) {
      const q = query.trim().toLowerCase();
      if (!`${i.id} ${i.customerName} ${i.customerPhone}`.toLowerCase().includes(q)) return false;
    }
    return true;
  }), [db.invoices, method, query]);

  const total = list.reduce((a, b) => a + b.total, 0);
  const profit = list.reduce((a, b) => a + b.profit, 0);
  const onRefresh = async () => { setRefreshing(true); await refresh(); setTimeout(() => setRefreshing(false), 400); };

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title={s('فواتير المبيعات', 'Sales invoices')} subtitle={s('سجل كامل بجميع عمليات البيع', 'Complete sales history')} onBack={() => nav.goBack()} right={<IconBtn icon="refresh-outline" onPress={onRefresh} size={18} />} />
      <View style={{ paddingHorizontal: 16, paddingTop: 14, gap: 10 }}>
        <SearchBar value={query} onChange={setQuery} placeholder={s('ابحث برقم الفاتورة أو اسم العميل...', 'Search invoice # or customer...')} />
        <Segmented compact value={method} onChange={setMethod} options={[{ value: 'all', label: s('الكل', 'All') }, { value: 'cash', label: s('كاش', 'Cash'), icon: 'cash-outline' }, { value: 'wallet', label: s('محافظ', 'Wallets'), icon: 'wallet-outline' }]} />
      </View>
      <FlatList
        data={list}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        ListHeaderComponent={
          <View style={{ marginBottom: 14 }}>
            <Card>
              <Row gap={9} style={{ alignItems: 'stretch' }}>
                <View style={{ flex: 1 }}><Txt size={10} color={theme.muted}>{s('الفواتير', 'Invoices')}</Txt><Txt size={19} weight="x">{list.length}</Txt></View>
                <View style={{ flex: 1 }}><Txt size={10} color={theme.muted}>{s('إجمالي المبيعات', 'Total sales')}</Txt><Txt size={19} weight="x" color={theme.primary}>{compact(total)}</Txt></View>
                <View style={{ flex: 1 }}><Txt size={10} color={theme.muted}>{s('صافي الربح', 'Net profit')}</Txt><Txt size={19} weight="x" color={theme.success}>{compact(profit)}</Txt></View>
              </Row>
            </Card>
            <View style={{ marginTop: 16 }}><SectionHeader title={s('الفواتير', 'Invoices')} icon="receipt-outline" /></View>
          </View>
        }
        ListEmptyComponent={<EmptyState icon="receipt-outline" title={s('لا توجد فواتير', 'No invoices')} subtitle={s('أصدر أول فاتورة من شاشة نقطة البيع', 'Issue your first invoice from the POS screen')} actionLabel={s('نقطة البيع', 'Go to POS')} onAction={() => nav.navigate('Main', { screen: 'POS' })} />}
        renderItem={({ item, index }) => (
          <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 35).duration(280)}>
            <Card onPress={() => nav.navigate('InvoiceDetails', { id: item.id })} style={{ marginBottom: 9 }} padding={13}>
              <Row justifyContent="space-between">
                <Row gap={10} style={{ flex: 1 }}>
                  <View style={{ width: 40, height: 40, borderRadius: 12, backgroundColor: theme.primarySoft, alignItems: 'center', justifyContent: 'center' }}><Ionicons name="receipt-outline" size={20} color={theme.primary} /></View>
                  <View style={{ flex: 1 }}>
                    <Row gap={7}><Txt size={13} weight="b">#{item.id}</Txt><Chip label={item.paymentMethod === 'Cash' ? s('كاش', 'Cash') : s('محفظة', 'Wallet')} color={item.paymentMethod === 'Cash' ? theme.warning : theme.accent} small /></Row>
                    <Txt size={10.5} color={theme.muted} line={1}>{item.customerName} · {fmtDate(item.createdAt)} {fmtTime(item.createdAt)}</Txt>
                  </View>
                </Row>
                <View style={{ alignItems: 'flex-end' }}><Money n={item.total} size={14} decimals={0} /><Txt size={9.5} color={theme.muted}>{item.items.length} {s('أصناف', 'items')}</Txt></View>
              </Row>
            </Card>
          </Animated.View>
        )}
      />
    </Screen>
  );
}
