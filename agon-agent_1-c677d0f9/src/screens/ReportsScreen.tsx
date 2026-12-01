import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useApp } from '../context/AppContext';
import { getCategorySplit, getPaymentSplit, getSeries, getSummary, getTopProducts } from '../lib/db';
import { compact, daysAgo } from '../lib/format';
import { CATEGORY_META } from '../theme';
import { BarChart, DonutChart, Legend } from '../components/charts';
import { Card, IconBtn, Money, ProgressBar, Row, Screen, ScreenHeader, SectionHeader, Segmented, StatTile, Txt } from '../components/ui';

export default function ReportsScreen() {
  const nav = useNavigation<any>();
  const { db, theme, s, lang, refresh, fmtMoney, cur } = useApp();
  const [period, setPeriod] = useState('7');
  const [refreshing, setRefreshing] = useState(false);
  const days = Number(period);

  const from = daysAgo(days - 1);
  const invoices = useMemo(() => db.invoices.filter((i) => new Date(i.createdAt) >= from), [db.invoices, from]);
  const revenue = invoices.reduce((a, b) => a + b.total, 0);
  const profit = invoices.reduce((a, b) => a + b.profit, 0);
  const avg = revenue / Math.max(1, invoices.length);
  const series = useMemo(() => getSeries(db, days, lang), [db, days, lang]);
  const split = useMemo(() => getPaymentSplit(db), [db]);
  const categories = useMemo(() => getCategorySplit(db), [db]);
  const top = useMemo(() => getTopProducts(db, 5), [db]);
  const summary = useMemo(() => getSummary(db), [db]);
  const best = series.reduce((a, b) => (b.value > a.value ? b : a), series[0] ?? { label: '—', value: 0, date: new Date() });
  const catTotal = Object.values(categories).reduce((a, b) => a + b, 0);
  const splitTotal = split.cash + split.wallet;
  const maxTop = Math.max(1, ...top.map((t) => t.revenue));

  const onRefresh = async () => { setRefreshing(true); await refresh(); setTimeout(() => setRefreshing(false), 400); };
  const sections = ['period', 'kpis', 'chart', 'mix', 'top', 'extra'];

  const render = (key: string) => {
    switch (key) {
      case 'period':
        return <Segmented value={period} onChange={setPeriod} options={[{ value: '7', label: s('٧ أيام', '7 days') }, { value: '30', label: s('٣٠ يوم', '30 days') }, { value: '90', label: s('٩٠ يوم', '90 days') }]} />;
      case 'kpis':
        return (
          <View style={{ marginTop: 16, gap: 10 }}>
            <Row gap={10} style={{ alignItems: 'stretch' }}>
              <StatTile icon="cash-outline" label={s('إجمالي المبيعات', 'Revenue')} value={compact(revenue)} color={theme.primary} />
              <StatTile icon="trending-up-outline" label={s('صافي الربح', 'Net profit')} value={compact(profit)} color={theme.success} />
            </Row>
            <Row gap={10} style={{ alignItems: 'stretch' }}>
              <StatTile icon="receipt-outline" label={s('عدد الفواتير', 'Invoices')} value={String(invoices.length)} color={theme.accent} />
              <StatTile icon="analytics-outline" label={s('متوسط الفاتورة', 'Avg. invoice')} value={compact(avg)} color={theme.purple} />
            </Row>
          </View>
        );
      case 'chart':
        return (
          <Card style={{ marginTop: 18 }}>
            <SectionHeader title={s('الإيرادات خلال الفترة', 'Revenue over time')} icon="bar-chart-outline" />
            <BarChart data={series.map((x) => ({ label: x.label, value: x.value }))} height={180} />
            <Row justifyContent="space-between" style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: theme.divider }}>
              <View><Txt size={10} color={theme.muted}>{s('أفضل يوم', 'Best day')}</Txt><Txt size={13} weight="b">{best.label} · {compact(best.value)}</Txt></View>
              <View><Txt size={10} color={theme.muted}>{s('هامش الربح', 'Profit margin')}</Txt><Txt size={13} weight="b" color={theme.success}>{revenue ? ((profit / revenue) * 100).toFixed(1) : '0.0'}%</Txt></View>
            </Row>
          </Card>
        );
      case 'mix':
        return (
          <Card style={{ marginTop: 16 }}>
            <SectionHeader title={s('توزيع المبيعات', 'Sales breakdown')} icon="pie-chart-outline" />
            <Row gap={12} style={{ alignItems: 'center' }}>
              <DonutChart size={130} thickness={15} segments={[
                { value: categories.Mobile, color: CATEGORY_META.Mobile.color, label: 'mobiles' },
                { value: categories.Accessory, color: CATEGORY_META.Accessory.color, label: 'accessories' },
                { value: categories.Spare_Part, color: CATEGORY_META.Spare_Part.color, label: 'parts' },
              ]} centerValue={compact(catTotal)} centerLabel={s('الإجمالي', 'Total')} />
              <Legend items={[
                { label: lang === 'ar' ? CATEGORY_META.Mobile.ar : CATEGORY_META.Mobile.en, value: `${catTotal ? Math.round((categories.Mobile / catTotal) * 100) : 0}%`, color: CATEGORY_META.Mobile.color },
                { label: lang === 'ar' ? CATEGORY_META.Accessory.ar : CATEGORY_META.Accessory.en, value: `${catTotal ? Math.round((categories.Accessory / catTotal) * 100) : 0}%`, color: CATEGORY_META.Accessory.color },
                { label: lang === 'ar' ? CATEGORY_META.Spare_Part.ar : CATEGORY_META.Spare_Part.en, value: `${catTotal ? Math.round((categories.Spare_Part / catTotal) * 100) : 0}%`, color: CATEGORY_META.Spare_Part.color },
              ]} />
            </Row>
            <View style={{ height: 1, backgroundColor: theme.divider, marginVertical: 14 }} />
            <Txt size={12} weight="b" style={{ marginBottom: 10 }}>{s('وسائل الدفع', 'Payment methods')}</Txt>
            <View style={{ gap: 12 }}>
              <View><Row justifyContent="space-between" style={{ marginBottom: 5 }}><Txt size={11} color={theme.muted}>{s('كاش / درج', 'Cash drawer')}</Txt><Txt size={11} weight="b">{fmtMoney(split.cash, 0)} {cur}</Txt></Row><ProgressBar value={splitTotal ? split.cash / splitTotal : 0} color={theme.primary} /></View>
              <View><Row justifyContent="space-between" style={{ marginBottom: 5 }}><Txt size={11} color={theme.muted}>{s('محافظ إلكترونية', 'E-wallets')}</Txt><Txt size={11} weight="b">{fmtMoney(split.wallet, 0)} {cur}</Txt></Row><ProgressBar value={splitTotal ? split.wallet / splitTotal : 0} color={theme.accent} /></View>
            </View>
          </Card>
        );
      case 'top':
        return (
          <Card style={{ marginTop: 16 }}>
            <SectionHeader title={s('الأصناف الأكثر مبيعاً', 'Top selling products')} icon="trophy-outline" />
            {top.length === 0 ? <Txt size={12} color={theme.muted} align="center" style={{ paddingVertical: 18 }}>{s('لا توجد مبيعات بعد', 'No sales yet')}</Txt> : top.map((t, i) => (
              <View key={t.id} style={{ marginBottom: 13 }}>
                <Row justifyContent="space-between" style={{ marginBottom: 5 }}>
                  <Row gap={8} style={{ flex: 1 }}><Txt size={11} weight="b" color={theme.primary}>#{i + 1}</Txt><Txt size={11.5} weight="s" line={1} style={{ flex: 1 }}>{lang === 'ar' ? t.name : (t.nameEn ?? t.name)}</Txt></Row>
                  <Txt size={11} weight="b">{compact(t.revenue)} {cur}</Txt>
                </Row>
                <ProgressBar value={t.revenue / maxTop} color={theme.chart[i % theme.chart.length]} height={6} />
                <Txt size={9.5} color={theme.faint} style={{ marginTop: 3 }}>{t.qty} {s('وحدة مباعة', 'units sold')}</Txt>
              </View>
            ))}
          </Card>
        );
      default:
        return (
          <Card style={{ marginTop: 16, marginBottom: 8 }}>
            <SectionHeader title={s('مؤشرات إضافية', 'More metrics')} icon="stats-chart-outline" />
            <Row gap={10} style={{ alignItems: 'stretch' }}>
              <StatTile icon="swap-horizontal-outline" label={s('عمولات المحافظ', 'Wallet fees')} value={compact(summary.totalFees)} color={theme.purple} />
              <StatTile icon="build-outline" label={s('إيراد الصيانة', 'Repair revenue')} value={compact(summary.repairRevenue)} color={theme.warning} />
            </Row>
            <View style={{ marginTop: 10 }}><Row gap={10} style={{ alignItems: 'stretch' }}><StatTile icon="cube-outline" label={s('قيمة المخزون', 'Stock value')} value={compact(summary.stockValue)} color={theme.accent} /><StatTile icon="alert-circle-outline" label={s('أصناف منخفضة', 'Low stock items')} value={String(summary.lowStock.length)} color={theme.danger} /></Row></View>
          </Card>
        );
    }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title={s('التقارير والتحليلات', 'Reports & analytics')} subtitle={s('رؤى أداء المحل', 'Business performance insights')} onBack={() => nav.goBack()} right={<IconBtn icon="refresh-outline" onPress={onRefresh} size={18} />} />
      <FlatList data={sections} keyExtractor={(k) => k} renderItem={({ item }) => render(item)} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} showsVerticalScrollIndicator={false} refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />} />
    </Screen>
  );
}
