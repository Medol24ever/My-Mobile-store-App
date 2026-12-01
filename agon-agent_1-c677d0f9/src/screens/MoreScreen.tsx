import React from 'react';
import { FlatList, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useApp } from '../context/AppContext';
import { getSummary } from '../lib/db';
import { cardShadow } from '../theme';
import { Card, Row, Screen, ScreenHeader, Txt } from '../components/ui';

export default function MoreScreen() {
  const nav = useNavigation<any>();
  const { db, theme, s, fmtMoney, cur } = useApp();
  const summary = getSummary(db);

  const items = [
    { key: 'transactions', icon: 'receipt-outline', label: s('سجل الحركات', 'Transaction log'), sub: s('كل حركات المحافظ', 'All wallet movements'), color: theme.primary, onPress: () => nav.navigate('Transactions') },
    { key: 'invoices', icon: 'document-text-outline', label: s('فواتير المبيعات', 'Sales invoices'), sub: s('سجل الفواتير', 'Invoice history'), color: theme.accent, onPress: () => nav.navigate('Invoices') },
    { key: 'reports', icon: 'bar-chart-outline', label: s('التقارير والتحليلات', 'Reports & analytics'), sub: s('أداء المحل بالأرقام', 'Business insights'), color: theme.purple, onPress: () => nav.navigate('Reports') },
    { key: 'users', icon: 'people-outline', label: s('فريق العمل', 'Team & roles'), sub: s('المستخدمون والصلاحيات', 'Users & permissions'), color: theme.warning, onPress: () => nav.navigate('Users') },
    { key: 'settings', icon: 'settings-outline', label: s('الإعدادات', 'Settings'), sub: s('المظهر، اللغة، البيانات', 'Theme, language, data'), color: theme.success, onPress: () => nav.navigate('Settings') },
    { key: 'repairs', icon: 'build-outline', label: s('مركز الصيانة', 'Repair center'), sub: s('أذونات الاستلام', 'Repair tickets'), color: theme.danger, onPress: () => nav.navigate('Main', { screen: 'Repairs' }) },
  ];

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title={s('المزيد', 'More')} subtitle={s('كل أدوات الإدارة في مكان واحد', 'All management tools in one place')} onBack={() => nav.goBack()} />
      <FlatList
        data={items}
        keyExtractor={(i) => i.key}
        numColumns={2}
        columnWrapperStyle={{ gap: 12 }}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <LinearGradient colors={theme.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ borderRadius: 20, padding: 18, marginBottom: 16, ...cardShadow(theme.dark, 2) }}>
            <Txt size={11} color="rgba(255,255,255,0.8)">{s('نظرة سريعة على المحل', 'Shop snapshot')}</Txt>
            <Txt size={25} weight="x" color="#fff" style={{ marginTop: 3 }}>{fmtMoney(summary.grandTotal, 0)} <Txt size={12} color="rgba(255,255,255,0.8)">{cur}</Txt></Txt>
            <Row gap={10} style={{ marginTop: 14 }}>
              <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 12, padding: 10 }}><Txt size={10} color="rgba(255,255,255,0.78)">{s('أصناف', 'Products')}</Txt><Txt size={15} weight="x" color="#fff">{summary.productCount}</Txt></View>
              <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 12, padding: 10 }}><Txt size={10} color="rgba(255,255,255,0.78)">{s('فواتير', 'Invoices')}</Txt><Txt size={15} weight="x" color="#fff">{db.invoices.length}</Txt></View>
              <View style={{ flex: 1, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: 12, padding: 10 }}><Txt size={10} color="rgba(255,255,255,0.78)">{s('صيانة', 'Repairs')}</Txt><Txt size={15} weight="x" color="#fff">{db.repairs.length}</Txt></View>
            </Row>
          </LinearGradient>
        }
        renderItem={({ item }) => (
          <TouchableOpacity onPress={item.onPress} activeOpacity={0.85} style={{ flex: 1, marginBottom: 12, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border, borderRadius: 18, padding: 15, ...cardShadow(theme.dark, 1) }}>
            <View style={{ width: 42, height: 42, borderRadius: 14, backgroundColor: `${item.color}1A`, alignItems: 'center', justifyContent: 'center', marginBottom: 12 }}><Ionicons name={item.icon as any} size={21} color={item.color} /></View>
            <Txt size={13} weight="b" line={1}>{item.label}</Txt>
            <Txt size={10} color={theme.muted} line={2} style={{ marginTop: 3, minHeight: 28 }}>{item.sub}</Txt>
            <Row gap={4} style={{ marginTop: 8 }}><Txt size={10} weight="b" color={item.color}>{s('فتح', 'Open')}</Txt><Ionicons name="arrow-forward-outline" size={12} color={item.color} /></Row>
          </TouchableOpacity>
        )}
      />
    </Screen>
  );
}
