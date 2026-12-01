import React, { useEffect, useMemo, useState } from 'react';
import { FlatList, RefreshControl, TouchableOpacity, View } from 'react-native';
import { useNavigation, useRoute } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useApp } from '../context/AppContext';
import { addImeis, addProduct, getSummary, searchProducts } from '../lib/db';
import { CATEGORY_META, cardShadow } from '../theme';
import type { ProductCategory } from '../types';
import { Btn, Card, Chip, EmptyState, IconBtn, Input, Money, Row, Screen, ScreenHeader, SearchBar, SectionHeader, Segmented, Sheet, Txt } from '../components/ui';

export default function InventoryScreen() {
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const { db, theme, s, lang, run, refresh, fmtMoney, cur } = useApp();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'All' | ProductCategory>('All');
  const [addOpen, setAddOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const [name, setName] = useState('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [buy, setBuy] = useState('');
  const [sell, setSell] = useState('');
  const [qty, setQty] = useState('1');
  const [imeis, setImeis] = useState('');
  const [newCategory, setNewCategory] = useState<ProductCategory>('Mobile');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (route.params?.openAdd) {
      setAddOpen(true);
      nav.setParams({ openAdd: false });
    }
  }, [route.params?.openAdd, nav]);

  const products = useMemo(() => searchProducts(db, query, category), [db, query, category]);
  const summary = useMemo(() => getSummary(db), [db]);
  const pName = (p: { name: string; nameEn?: string }) => (lang === 'ar' ? p.name : (p.nameEn ?? p.name));

  const resetForm = () => { setName(''); setBrand(''); setModel(''); setBuy(''); setSell(''); setQty('1'); setImeis(''); setFormError(''); setNewCategory('Mobile'); };
  const openAdd = () => { resetForm(); setAddOpen(true); };

  const save = () => {
    const buyPrice = Number(buy) || 0;
    const sellPrice = Number(sell) || 0;
    if (!name.trim() || sellPrice <= 0) { setFormError(s('أدخل اسم الصنف وسعر بيع صحيح', 'Enter a product name and valid sale price')); return; }
    const list = imeis.split('\n').map((x) => x.trim()).filter(Boolean);
    if (newCategory === 'Mobile' && list.length === 0) { setFormError(s('يجب إدخال رقم IMEI واحد على الأقل للموبايل', 'At least one IMEI is required for mobiles')); return; }
    setFormError('');
    const ok = run((d) => {
      const id = addProduct(d, { name: name.trim(), category: newCategory, brand: brand.trim(), model: model.trim(), purchasePrice: buyPrice, salePrice: sellPrice, initialStock: newCategory === 'Mobile' ? 0 : (Number(qty) || 0) });
      if (newCategory === 'Mobile') addImeis(d, id, list);
    }, s('تمت إضافة الصنف للمخزن بنجاح', 'Product added to inventory'));
    if (ok) { setAddOpen(false); resetForm(); }
  };

  const onRefresh = async () => { setRefreshing(true); await refresh(); setTimeout(() => setRefreshing(false), 400); };

  return (
    <Screen>
      <ScreenHeader title={s('إدارة المخازن', 'Inventory')} subtitle={`${summary.productCount} ${s('صنف', 'products')} · ${summary.unitsInStock} ${s('وحدة', 'units')}`} right={<><IconBtn icon="refresh-outline" onPress={onRefresh} size={18} /><IconBtn icon="add-outline" onPress={openAdd} size={19} bg={theme.primary} color={theme.onPrimary} /></>} />

      <View style={{ paddingHorizontal: 16, paddingTop: 14, gap: 10 }}>
        <SearchBar value={query} onChange={setQuery} placeholder={s('ابحث بالاسم، الماركة أو رقم IMEI...', 'Search name, brand or IMEI...')} />
        <Segmented compact value={category} onChange={(v) => setCategory(v as any)} options={[
          { value: 'All', label: s('الكل', 'All') },
          { value: 'Mobile', label: s('موبايل', 'Mobiles') },
          { value: 'Accessory', label: s('إكسسوار', 'Accessories') },
          { value: 'Spare_Part', label: s('قطع غيار', 'Parts') },
        ]} />
      </View>

      <FlatList
        data={products}
        keyExtractor={(p) => String(p.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        ListHeaderComponent={
          <View style={{ marginBottom: 14 }}>
            <Row gap={9} style={{ alignItems: 'stretch' }}>
              <Card padding={12} style={{ flex: 1 }}><Row gap={7}><Ionicons name="cube-outline" size={17} color={theme.primary} /><Txt size={10} color={theme.muted}>{s('قيمة المخزون', 'Stock value')}</Txt></Row><Money n={summary.stockValue} size={15} decimals={0} /></Card>
              <Card padding={12} style={{ flex: 1 }}><Row gap={7}><Ionicons name="alert-circle-outline" size={17} color={theme.warning} /><Txt size={10} color={theme.muted}>{s('نواقص', 'Low stock')}</Txt></Row><Txt size={15} weight="x" color={summary.lowStock.length ? theme.warning : theme.success}>{summary.lowStock.length}</Txt></Card>
            </Row>
            <View style={{ marginTop: 16 }}><SectionHeader title={s('الأصناف', 'Products')} icon="list-outline" /></View>
          </View>
        }
        ListEmptyComponent={<EmptyState icon="cube-outline" title={s('المخزن فارغ', 'Inventory is empty')} subtitle={s('اضغط على + لإضافة أول صنف', 'Tap + to add your first product')} actionLabel={s('إضافة صنف', 'Add product')} onAction={openAdd} />}
        renderItem={({ item, index }) => {
          const meta = CATEGORY_META[item.category];
          const low = item.stock <= 2;
          const margin = item.salePrice - item.purchasePrice;
          return (
            <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 40).duration(300)}>
              <Card onPress={() => nav.navigate('ProductDetails', { id: item.id })} style={{ marginBottom: 10 }} padding={14}>
                <Row justifyContent="space-between">
                  <Row gap={11} style={{ flex: 1 }}>
                    <View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: `${meta.color}1A`, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={meta.icon as any} size={21} color={meta.color} /></View>
                    <View style={{ flex: 1 }}>
                      <Txt size={13.5} weight="b" line={1}>{pName(item)}</Txt>
                      <Txt size={10.5} color={theme.muted} line={1}>{item.brand} · {item.model}</Txt>
                      <Row gap={6} style={{ marginTop: 5 }}><Chip label={lang === 'ar' ? meta.ar : meta.en} color={meta.color} small />{item.category === 'Mobile' ? <Chip label="IMEI" color={theme.purple} small /> : null}</Row>
                    </View>
                  </Row>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Money n={item.salePrice} size={14} decimals={0} />
                    <Chip label={s(`الكمية ${item.stock}`, `${item.stock} in stock`)} color={low ? theme.danger : theme.success} small />
                  </View>
                </Row>
                <Row justifyContent="space-between" style={{ marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: theme.divider }}>
                  <Txt size={10.5} color={theme.muted}>{s('سعر الشراء', 'Cost')}: {fmtMoney(item.purchasePrice, 0)} {cur}</Txt>
                  <Txt size={10.5} weight="b" color={theme.success}>{s('هامش الربح', 'Margin')}: {fmtMoney(margin, 0)} {cur}</Txt>
                </Row>
              </Card>
            </Animated.View>
          );
        }}
      />

      <TouchableOpacity onPress={openAdd} activeOpacity={0.9} style={{ position: 'absolute', bottom: 18, [lang === 'ar' ? 'left' : 'right']: 18, flexDirection: lang === 'ar' ? 'row-reverse' : 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 13, borderRadius: 16, backgroundColor: theme.primary, ...cardShadow(theme.dark, 2) } as any}>
        <Ionicons name="add-outline" size={21} color={theme.onPrimary} />
        <Txt size={13} weight="b" color={theme.onPrimary}>{s('إضافة صنف', 'Add product')}</Txt>
      </TouchableOpacity>

      <Sheet visible={addOpen} onClose={() => setAddOpen(false)} title={s('إضافة صنف جديد', 'Add new product')} subtitle={s('سيتم تحديث المخزون فوراً', 'Inventory updates instantly')} footer={<Btn label={s('حفظ في المخزن', 'Save to inventory')} icon="save-outline" onPress={save} />}>
        <Txt size={12} weight="s" color={theme.muted} style={{ marginBottom: 7 }}>{s('تصنيف الصنف', 'Category')}</Txt>
        <Segmented value={newCategory} onChange={(v) => setNewCategory(v as ProductCategory)} options={[
          { value: 'Mobile', label: s('موبايل', 'Mobile'), icon: 'phone-portrait-outline' },
          { value: 'Accessory', label: s('إكسسوار', 'Accessory'), icon: 'headset-outline' },
          { value: 'Spare_Part', label: s('قطعة غيار', 'Spare part'), icon: 'hardware-chip-outline' },
        ]} />
        <View style={{ height: 14 }} />
        <Input label={s('اسم الصنف', 'Product name')} value={name} onChangeText={(v) => { setName(v); setFormError(''); }} icon="cube-outline" placeholder={s('مثال: iPhone 15 Pro Max', 'e.g. iPhone 15 Pro Max')} />
        <View style={{ flexDirection: lang === 'ar' ? 'row-reverse' : 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Input label={s('الماركة', 'Brand')} value={brand} onChangeText={setBrand} placeholder="Apple / Samsung" /></View>
          <View style={{ flex: 1 }}><Input label={s('الموديل / السعة', 'Model / capacity')} value={model} onChangeText={setModel} placeholder="256GB" /></View>
        </View>
        <View style={{ flexDirection: lang === 'ar' ? 'row-reverse' : 'row', gap: 10 }}>
          <View style={{ flex: 1 }}><Input label={s('سعر الشراء', 'Purchase price')} value={buy} onChangeText={setBuy} keyboardType="decimal-pad" placeholder="0" /></View>
          <View style={{ flex: 1 }}><Input label={s('سعر البيع', 'Sale price')} value={sell} onChangeText={(v) => { setSell(v); setFormError(''); }} keyboardType="decimal-pad" placeholder="0" /></View>
        </View>
        {newCategory === 'Mobile' ? (
          <Input label={s('أرقام السيريال (IMEI)', 'IMEI numbers')} value={imeis} onChangeText={setImeis} multiline lines={4} icon="barcode-outline" placeholder={'354678091234561\n354678091234562'} hint={s('ضع كل رقم في سطر مستقل — كل رقم يمثل جهازاً واحداً', 'One number per line — each number is one device')} />
        ) : (
          <Input label={s('الكمية المتاحة', 'Available quantity')} value={qty} onChangeText={setQty} keyboardType="numeric" icon="layers-outline" />
        )}
        {formError ? <Row gap={6} style={{ marginBottom: 10 }}><Ionicons name="alert-circle-outline" size={14} color={theme.danger} /><Txt size={11.5} color={theme.danger}>{formError}</Txt></Row> : null}
        <Chip label={s('للموبايلات: الكمية تُحسب تلقائياً من أرقام IMEI', 'For mobiles, stock is derived from IMEI numbers')} color={theme.primary} icon="information-circle-outline" />
      </Sheet>
    </Screen>
  );
}
