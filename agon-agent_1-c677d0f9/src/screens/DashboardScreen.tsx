import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useApp } from '../context/AppContext';
import { getCategorySplit, getPaymentSplit, getSeries, getSummary, joinedTransactions, TX_META } from '../lib/db';
import { compact } from '../lib/format';
import { CATEGORY_META, cardShadow } from '../theme';
import { BarChart, DonutChart, Legend, Sparkline } from '../components/charts';
import { Avatar, Card, Chip, IconBtn, LoadingBlock, Money, Row, Screen, SectionHeader, Segmented, Txt } from '../components/ui';

export default function DashboardScreen() {
  const nav = useNavigation<any>();
  const { db, user, theme, s, lang, ready, refresh, fmtMoney, cur, fmtDate, fmtTime, setThemeMode } = useApp();
  const [period, setPeriod] = useState('7');
  const [refreshing, setRefreshing] = useState(false);

  const summary = useMemo(() => getSummary(db), [db]);
  const series = useMemo(() => getSeries(db, Number(period), lang), [db, period, lang]);
  const split = useMemo(() => getPaymentSplit(db), [db]);
  const categories = useMemo(() => getCategorySplit(db), [db]);
  const recent = useMemo(() => joinedTransactions(db).slice(0, 4), [db]);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? s('صباح الخير', 'Good morning') : hour < 17 ? s('مساء الخير', 'Good afternoon') : s('مساء الخير', 'Good evening');
  const userName = lang === 'ar' ? (user?.fullName ?? '') : (user?.fullNameEn ?? user?.fullName ?? '');
  const initials = (userName || 'M').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('');

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setTimeout(() => setRefreshing(false), 450);
  };

  const quick = [
    { icon: 'cart-outline' as const, label: s('بيع جديد', 'New sale'), color: theme.primary, onPress: () => nav.navigate('Main', { screen: 'POS' }) },
    { icon: 'swap-horizontal-outline' as const, label: s('تحويل رصيد', 'Transfer'), color: theme.accent, onPress: () => nav.navigate('Main', { screen: 'Wallets' }) },
    { icon: 'add-circle-outline' as const, label: s('إضافة صنف', 'Add product'), color: theme.warning, onPress: () => nav.navigate('Main', { screen: 'Inventory', params: { openAdd: true } }) },
    { icon: 'build-outline' as const, label: s('استلام صيانة', 'New repair'), color: theme.purple, onPress: () => nav.navigate('Main', { screen: 'Repairs' }) },
  ];

  const sections = ['hero', 'quick', 'kpis', 'chart', 'split', 'alerts', 'activity'];

  const renderSection = (key: string) => {
    switch (key) {
      case 'hero':
        return (
          <Animated.View entering={FadeInDown.duration(400)} style={{ marginBottom: 18 }}>
            <LinearGradient colors={theme.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 24, padding: 18, overflow: 'hidden', ...cardShadow(theme.dark, 2) }}>
              <View pointerEvents="none" style={{ position: 'absolute', top: -70, right: -50, width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,255,255,0.07)' }} />
              <Row justifyContent="space-between">
                <Row gap={11} style={{ flex: 1 }}>
                  <Avatar label={initials} color="#FFFFFF" size={42} radius={14} />
                  <View style={{ flex: 1 }}>
                    <Txt size={11.5} color="rgba(255,255,255,0.78)">{greeting} 👋</Txt>
                    <Txt size={16} weight="x" color="#FFFFFF" line={1}>{userName}</Txt>
                  </View>
                </Row>
                <Row gap={7}>
                  <IconBtn icon="grid-outline" onPress={() => nav.navigate('More')} bg="rgba(255,255,255,0.16)" color="#fff" size={19} />
                  <IconBtn icon={theme.dark ? 'sunny-outline' : 'moon-outline'} onPress={() => setThemeMode(theme.dark ? 'light' : 'dark')} bg="rgba(255,255,255,0.16)" color="#fff" size={19} />
                </Row>
              </Row>

              <View style={{ marginTop: 20 }}>
                <Txt size={12} color="rgba(255,255,255,0.8)">{s('إجمالي سيولة المحل (كاش + محافظ)', 'Total liquidity (cash + wallets)')}</Txt>
                <Txt size={33} weight="x" color="#FFFFFF" style={{ marginTop: 2 }}>
                  {fmtMoney(summary.grandTotal)} <Txt size={14} weight="b" color="rgba(255,255,255,0.82)">{cur}</Txt>
                </Txt>
              </View>

              <Row gap={10} style={{ marginTop: 16 }}>
                <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 14, padding: 11 }}>
                  <Row gap={6}><Ionicons name="cash-outline" size={14} color="#FFD88A" /><Txt size={10.5} color="rgba(255,255,255,0.82)">{s('كاش الدرج', 'Cash drawer')}</Txt></Row>
                  <Txt size={15} weight="x" color="#FFD88A" style={{ marginTop: 3 }}>{compact(summary.cash)}</Txt>
                </View>
                <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 14, padding: 11 }}>
                  <Row gap={6}><Ionicons name="wallet-outline" size={14} color="#9CF3D8" /><Txt size={10.5} color="rgba(255,255,255,0.82)">{s('المحافظ', 'Wallets')}</Txt></Row>
                  <Txt size={15} weight="x" color="#9CF3D8" style={{ marginTop: 3 }}>{compact(summary.walletTotal)}</Txt>
                </View>
              </Row>

              <View style={{ marginTop: 14, opacity: 0.95 }}>
                <Sparkline values={series.map((x) => x.value)} height={46} color="#8FD3FF" />
              </View>
              <Txt size={9.5} color="rgba(255,255,255,0.65)" style={{ marginTop: 2 }}>
                {s('آخر تحديث', 'Updated')}: {fmtDate(db.cashDrawer.lastUpdated, true)}
              </Txt>
            </LinearGradient>
          </Animated.View>
        );
      case 'quick':
        return (
          <View style={{ marginBottom: 20 }}>
            <SectionHeader title={s('إجراءات سريعة', 'Quick actions')} icon="flash-outline" />
            <Row gap={9}>
              {quick.map((q) => (
                <TouchableOpacity key={q.label} onPress={q.onPress} activeOpacity={0.85} style={{ flex: 1, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border, borderRadius: 16, paddingVertical: 13, alignItems: 'center', ...cardShadow(theme.dark, 1) }}>
                  <View style={{ width: 36, height: 36, borderRadius: 12, backgroundColor: `${q.color}1A`, alignItems: 'center', justifyContent: 'center', marginBottom: 7 }}>
                    <Ionicons name={q.icon} size={19} color={q.color} />
                  </View>
                  <Txt size={10} weight="b" align="center" line={1}>{q.label}</Txt>
                </TouchableOpacity>
              ))}
            </Row>
          </View>
        );
      case 'kpis':
        return (
          <View style={{ marginBottom: 20 }}>
            <SectionHeader title={s('ملخص اليوم', 'Today at a glance')} icon="stats-chart-outline" action={s('التقارير', 'Reports')} onAction={() => nav.navigate('Reports')} />
            <Row gap={10} style={{ marginBottom: 10, alignItems: 'stretch' }}>
              <View style={{ flex: 1 }}><Kpi icon="cash-outline" label={s('مبيعات اليوم', "Today's sales")} value={fmtMoney(summary.todaySales, 0)} color={theme.primary} /></View>
              <View style={{ flex: 1 }}><Kpi icon="receipt-outline" label={s('فواتير اليوم', "Today's invoices")} value={String(summary.todayCount)} color={theme.accent} /></View>
            </Row>
            <Row gap={10} style={{ alignItems: 'stretch' }}>
              <View style={{ flex: 1 }}><Kpi icon="trending-up-outline" label={s('صافي الربح', 'Net profit')} value={fmtMoney(summary.todayProfit, 0)} color={theme.success} /></View>
              <View style={{ flex: 1 }}><Kpi icon="swap-horizontal-outline" label={s('عمولات المحافظ', 'Wallet fees')} value={fmtMoney(summary.totalFees, 0)} color={theme.purple} /></View>
            </Row>
          </View>
        );
      case 'chart': {
        const total = series.reduce((a, b) => a + b.value, 0);
        return (
          <Card style={{ marginBottom: 20 }}>
            <SectionHeader title={s('اتجاه المبيعات', 'Sales trend')} icon="bar-chart-outline" />
            <Segmented
              compact
              value={period}
              onChange={setPeriod}
              options={[{ value: '7', label: s('٧ أيام', '7 days') }, { value: '30', label: s('٣٠ يوم', '30 days') }, { value: '90', label: s('٩٠ يوم', '90 days') }]}
            />
            <View style={{ marginTop: 16 }}>
              <BarChart data={series.map((x) => ({ label: x.label, value: x.value }))} height={168} />
            </View>
            <Row justifyContent="space-between" style={{ marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: theme.divider }}>
              <View><Txt size={10} color={theme.muted}>{s('إجمالي الفترة', 'Period revenue')}</Txt><Money n={total} size={15} decimals={0} /></View>
              <View><Txt size={10} color={theme.muted}>{s('عدد الفواتير', 'Invoices')}</Txt><Txt size={15} weight="x">{series.reduce((a, b) => a + b.count, 0)}</Txt></View>
              <View><Txt size={10} color={theme.muted}>{s('متوسط الفاتورة', 'Avg. invoice')}</Txt><Money n={total / Math.max(1, series.reduce((a, b) => a + b.count, 0))} size={15} decimals={0} /></View>
            </Row>
          </Card>
        );
      }
      case 'split': {
        const total = split.cash + split.wallet;
        const catTotal = Object.values(categories).reduce((a, b) => a + b, 0);
        return (
          <Card style={{ marginBottom: 20 }}>
            <SectionHeader title={s('توزيع الإيرادات', 'Revenue mix')} icon="pie-chart-outline" />
            <Row gap={14} style={{ alignItems: 'center' }}>
              <DonutChart
                size={132}
                thickness={15}
                segments={[{ value: split.cash, color: theme.primary, label: 'cash' }, { value: split.wallet, color: theme.accent, label: 'wallet' }]}
                centerValue={compact(total)}
                centerLabel={s('إجمالي', 'Total')}
              />
              <Legend items={[
                { label: s('كاش / درج', 'Cash drawer'), value: `${total ? Math.round((split.cash / total) * 100) : 0}%`, color: theme.primary },
                { label: s('محافظ إلكترونية', 'E-wallets'), value: `${total ? Math.round((split.wallet / total) * 100) : 0}%`, color: theme.accent },
                { label: s('موبايلات', 'Mobiles'), value: `${catTotal ? Math.round((categories.Mobile / catTotal) * 100) : 0}%`, color: CATEGORY_META.Mobile.color },
                { label: s('إكسسوارات وقطع', 'Accessories'), value: `${catTotal ? Math.round(((categories.Accessory + categories.Spare_Part) / catTotal) * 100) : 0}%`, color: CATEGORY_META.Accessory.color },
              ]} />
            </Row>
          </Card>
        );
      }
      case 'alerts':
        return (
          <View style={{ marginBottom: 20 }}>
            <SectionHeader title={s('تنبيهات المخزون', 'Stock alerts')} icon="alert-circle-outline" action={s('المخزون', 'Inventory')} onAction={() => nav.navigate('Main', { screen: 'Inventory' })} />
            {summary.lowStock.length === 0 ? (
              <Card padding={14}><Row gap={10}><Ionicons name="checkmark-circle" size={20} color={theme.success} /><Txt size={12.5} color={theme.muted} style={{ flex: 1 }}>{s('كل الأصناف متوفرة بكميات جيدة', 'All products are well stocked')}</Txt></Row></Card>
            ) : (
              <Card padding={6}>
                {summary.lowStock.slice(0, 3).map((p, i) => (
                  <TouchableOpacity key={p.id} onPress={() => nav.navigate('ProductDetails', { id: p.id })} style={{ padding: 10, borderBottomWidth: i < Math.min(3, summary.lowStock.length) - 1 ? 1 : 0, borderBottomColor: theme.divider }}>
                    <Row justifyContent="space-between">
                      <Row gap={9} style={{ flex: 1 }}>
                        <Ionicons name={CATEGORY_META[p.category].icon as any} size={18} color={theme.warning} />
                        <View style={{ flex: 1 }}><Txt size={12.5} weight="s" line={1}>{lang === 'ar' ? p.name : (p.nameEn ?? p.name)}</Txt><Txt size={10} color={theme.muted}>{p.brand} · {p.model}</Txt></View>
                      </Row>
                      <Chip label={s(`متبقي ${p.stock}`, `${p.stock} left`)} color={p.stock === 0 ? theme.danger : theme.warning} small />
                    </Row>
                  </TouchableOpacity>
                ))}
              </Card>
            )}
          </View>
        );
      case 'activity':
        return (
          <View style={{ marginBottom: 8 }}>
            <SectionHeader title={s('أحدث الحركات', 'Recent activity')} icon="time-outline" action={s('عرض الكل', 'View all')} onAction={() => nav.navigate('Transactions')} />
            <Card padding={6}>
              {recent.length === 0 ? (
                <Txt size={12} color={theme.muted} align="center" style={{ padding: 20 }}>{s('لا توجد حركات بعد', 'No transactions yet')}</Txt>
              ) : recent.map((t, i) => {
                const meta = TX_META[t.type];
                return (
                  <TouchableOpacity key={t.id} onPress={() => nav.navigate('Transactions')} style={{ paddingVertical: 10, paddingHorizontal: 10, borderBottomWidth: i < recent.length - 1 ? 1 : 0, borderBottomColor: theme.divider }}>
                    <Row justifyContent="space-between">
                      <Row gap={10} style={{ flex: 1 }}>
                        <View style={{ width: 34, height: 34, borderRadius: 11, backgroundColor: `${meta.color}1A`, alignItems: 'center', justifyContent: 'center' }}>
                          <Ionicons name={meta.icon as any} size={17} color={meta.color} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Txt size={12.5} weight="s" line={1}>{lang === 'ar' ? meta.ar : meta.en} · {t.walletName}</Txt>
                          <Txt size={10} color={theme.muted}>{fmtDate(t.createdAt)} · {fmtTime(t.createdAt)}</Txt>
                        </View>
                      </Row>
                      <Txt size={13} weight="b" color={meta.color}>{meta.sign > 0 ? '+' : '−'}{compact(t.amount)}</Txt>
                    </Row>
                  </TouchableOpacity>
                );
              })}
            </Card>
          </View>
        );
      default:
        return null;
    }
  };

  if (!ready) return <Screen><LoadingBlock /></Screen>;

  return (
    <Screen>
      <FlatList
        data={sections}
        keyExtractor={(item) => item}
        renderItem={({ item }) => renderSection(item)}
        contentContainerStyle={{ padding: 16, paddingBottom: 32 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
      />
    </Screen>
  );
}

function Kpi({ icon, label, value, color }: { icon: any; label: string; value: string; color: string }) {
  const { theme, cur } = useApp();
  return (
    <Card padding={13} radius={16} style={{ minHeight: 92 }}>
      <Row justifyContent="space-between">
        <View style={{ width: 31, height: 31, borderRadius: 10, backgroundColor: `${color}1A`, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={icon} size={16} color={color} />
        </View>
        <Ionicons name="trending-up-outline" size={14} color={theme.faint} />
      </Row>
      <Txt size={17} weight="x" style={{ marginTop: 10 }} line={1}>{value}</Txt>
      <Row gap={3} style={{ marginTop: 1 }}><Txt size={10} color={theme.muted} line={1}>{label}</Txt></Row>
    </Card>
  );
}
