import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useApp } from '../context/AppContext';
import { addImeis, updateProduct } from '../lib/db';
import { CATEGORY_META } from '../theme';
import { Btn, Card, Chip, EmptyState, IconBtn, InfoLine, Input, Money, ProgressBar, Row, Screen, ScreenHeader, SectionHeader, Sheet, Txt } from '../components/ui';

export default function ProductDetailsScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const id: number = route.params?.id;
  const { db, theme, s, lang, run, refresh, fmtMoney, cur } = useApp();
  const product = db.products.find((p) => p.id === id);
  const [editOpen, setEditOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [name, setName] = useState('');
  const [buy, setBuy] = useState('');
  const [sell, setSell] = useState('');
  const [addStock, setAddStock] = useState('');
  const [newImeis, setNewImeis] = useState('');

  const imeis = useMemo(() => db.imeis.filter((i) => i.productId === id), [db.imeis, id]);
  const available = imeis.filter((i) => i.status === 'In_Stock');
  const sold = imeis.filter((i) => i.status === 'Sold');

  if (!product) {
    return (
      <Screen edges={['top', 'bottom']}>
        <ScreenHeader title={s('تفاصيل الصنف', 'Product details')} onBack={() => nav.goBack()} />
        <EmptyState icon="alert-circle-outline" title={s('الصنف غير موجود', 'Product not found')} actionLabel={s('رجوع', 'Go back')} onAction={() => nav.goBack()} />
      </Screen>
    );
  }

  const meta = CATEGORY_META[product.category];
  const title = lang === 'ar' ? product.name : (product.nameEn ?? product.name);
  const margin = product.salePrice - product.purchasePrice;
  const marginPct = product.purchasePrice > 0 ? (margin / product.purchasePrice) * 100 : 0;

  const openEdit = () => {
    setName(product.name); setBuy(String(product.purchasePrice)); setSell(String(product.salePrice)); setAddStock(''); setNewImeis(''); setEditOpen(true);
  };

  const save = () => {
    const list = newImeis.split('\n').map((x) => x.trim()).filter(Boolean);
    const ok = run((d) => {
      updateProduct(d, product.id, { name: name.trim(), purchasePrice: Number(buy) || 0, salePrice: Number(sell) || 0, addStock: product.category === 'Mobile' ? 0 : (Number(addStock) || 0) });
      if (product.category === 'Mobile' && list.length) addImeis(d, product.id, list);
    }, s('تم تحديث بيانات الصنف', 'Product updated'));
    if (ok) setEditOpen(false);
  };

  const onRefresh = async () => { setRefreshing(true); await refresh(); setTimeout(() => setRefreshing(false), 400); };

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title={title} subtitle={lang === 'ar' ? meta.ar : meta.en} onBack={() => nav.goBack()} right={<IconBtn icon="create-outline" onPress={openEdit} size={19} />} />
      <FlatList
        data={imeis}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        ListHeaderComponent={
          <View style={{ marginBottom: 16 }}>
            <Card>
              <Row gap={13}>
                <View style={{ width: 54, height: 54, borderRadius: 17, backgroundColor: `${meta.color}1A`, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={meta.icon as any} size={27} color={meta.color} /></View>
                <View style={{ flex: 1 }}>
                  <Txt size={17} weight="x">{title}</Txt>
                  <Txt size={11} color={theme.muted}>{product.brand} · {product.model}</Txt>
                  <Row gap={6} style={{ marginTop: 6 }}><Chip label={lang === 'ar' ? meta.ar : meta.en} color={meta.color} small /><Chip label={`#${product.id}`} color={theme.muted} small /></Row>
                </View>
              </Row>
              <View style={{ height: 1, backgroundColor: theme.divider, marginVertical: 14 }} />
              <Row gap={10} style={{ alignItems: 'stretch' }}>
                <View style={{ flex: 1, backgroundColor: theme.surfaceAlt, borderRadius: 13, padding: 11 }}><Txt size={10} color={theme.muted}>{s('سعر البيع', 'Sale price')}</Txt><Money n={product.salePrice} size={16} decimals={0} /></View>
                <View style={{ flex: 1, backgroundColor: theme.surfaceAlt, borderRadius: 13, padding: 11 }}><Txt size={10} color={theme.muted}>{s('سعر الشراء', 'Cost')}</Txt><Money n={product.purchasePrice} size={16} decimals={0} /></View>
                <View style={{ flex: 1, backgroundColor: theme.surfaceAlt, borderRadius: 13, padding: 11 }}><Txt size={10} color={theme.muted}>{s('المتوفر', 'In stock')}</Txt><Txt size={16} weight="x" color={product.stock <= 2 ? theme.danger : theme.success}>{product.stock}</Txt></View>
              </Row>
              <View style={{ marginTop: 14 }}>
                <Row justifyContent="space-between" style={{ marginBottom: 6 }}><Txt size={11} color={theme.muted}>{s('هامش الربح للوحدة', 'Unit margin')}</Txt><Txt size={11} weight="b" color={theme.success}>{fmtMoney(margin, 0)} {cur} · {marginPct.toFixed(1)}%</Txt></Row>
                <ProgressBar value={Math.min(1, marginPct / 100)} color={theme.success} />
              </View>
              <InfoLine icon="cube-outline" label={s('قيمة المخزون من هذا الصنف', 'Stock value')} value={`${fmtMoney(product.stock * product.purchasePrice, 0)} ${cur}`} />
            </Card>

            {product.category === 'Mobile' ? (
              <View style={{ marginTop: 18 }}>
                <SectionHeader title={s('أرقام IMEI', 'IMEI numbers')} icon="barcode-outline" />
                <Row gap={9} style={{ marginBottom: 12 }}>
                  <Card padding={11} style={{ flex: 1 }}><Txt size={10} color={theme.muted}>{s('متاح للبيع', 'Available')}</Txt><Txt size={17} weight="x" color={theme.success}>{available.length}</Txt></Card>
                  <Card padding={11} style={{ flex: 1 }}><Txt size={10} color={theme.muted}>{s('تم بيعه', 'Sold')}</Txt><Txt size={17} weight="x" color={theme.muted}>{sold.length}</Txt></Card>
                </Row>
              </View>
            ) : (
              <View style={{ marginTop: 18 }}><SectionHeader title={s('سجل الصنف', 'Product record')} icon="document-text-outline" /></View>
            )}
          </View>
        }
        ListEmptyComponent={<EmptyState icon="barcode-outline" title={s('لا توجد أرقام مسجلة', 'No IMEI numbers')} subtitle={s('أضف أرقاماً من زر التعديل', 'Add numbers using the edit button')} />}
        renderItem={({ item }) => (
          <Card padding={12} style={{ marginBottom: 8 }} flat>
            <Row justifyContent="space-between">
              <Row gap={10} style={{ flex: 1 }}><Ionicons name="barcode-outline" size={19} color={item.status === 'In_Stock' ? theme.primary : theme.faint} /><View style={{ flex: 1 }}><Txt size={12.5} weight="b">{item.number}</Txt><Txt size={10} color={theme.muted}>{item.status === 'In_Stock' ? s('متاح للبيع', 'Available') : s('تم البيع', 'Sold')}</Txt></View></Row>
              <Chip label={item.status === 'In_Stock' ? s('متاح', 'In stock') : s('مباع', 'Sold')} color={item.status === 'In_Stock' ? theme.success : theme.muted} small />
            </Row>
          </Card>
        )}
      />

      <Sheet visible={editOpen} onClose={() => setEditOpen(false)} title={s('تعديل الصنف', 'Edit product')} subtitle={title} footer={<Btn label={s('حفظ التعديلات', 'Save changes')} icon="save-outline" onPress={save} />}>
        <Input label={s('اسم الصنف', 'Product name')} value={name} onChangeText={setName} icon="cube-outline" />
        <View style={{ flexDirection: lang === 'ar' ? 'row-reverse' : 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Input label={s('سعر الشراء', 'Cost')} value={buy} onChangeText={setBuy} keyboardType="decimal-pad" /></View>
          <View style={{ flex: 1 }}><Input label={s('سعر البيع', 'Sale price')} value={sell} onChangeText={setSell} keyboardType="decimal-pad" /></View>
        </View>
        {product.category === 'Mobile' ? (
          <Input label={s('إضافة أرقام IMEI جديدة', 'Add new IMEI numbers')} value={newImeis} onChangeText={setNewImeis} multiline lines={4} icon="barcode-outline" hint={s('رقم في كل سطر', 'One per line')} />
        ) : (
          <Input label={s('إضافة كمية للمخزون', 'Add stock quantity')} value={addStock} onChangeText={setAddStock} keyboardType="numeric" icon="layers-outline" hint={s('اتركه فارغاً لعدم التغيير', 'Leave empty to keep unchanged')} />
        )}
      </Sheet>
    </Screen>
  );
}
