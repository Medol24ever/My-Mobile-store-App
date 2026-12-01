import React, { useMemo, useState } from 'react';
import { FlatList, RefreshControl, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useApp } from '../context/AppContext';
import { createRepair, getSummary, updateRepair } from '../lib/db';
import { REPAIR_META, cardShadow } from '../theme';
import type { RepairJob, RepairStatus } from '../types';
import { Btn, Card, Chip, EmptyState, IconBtn, InfoLine, Input, Money, Row, Screen, ScreenHeader, SectionHeader, Select, Sheet, Txt } from '../components/ui';

const STATUSES: RepairStatus[] = ['Received', 'Under_Inspection', 'Fixing', 'Ready', 'Delivered'];

export default function RepairsScreen() {
  const nav = useNavigation<any>();
  const { db, user, theme, s, lang, run, refresh, fmtMoney, fmtDate, cur } = useApp();
  const [filter, setFilter] = useState<'All' | RepairStatus>('All');
  const [addOpen, setAddOpen] = useState(false);
  const [updateJob, setUpdateJob] = useState<RepairJob | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [model, setModel] = useState('');
  const [issue, setIssue] = useState('');
  const [cost, setCost] = useState('');
  const [formError, setFormError] = useState('');

  const [status, setStatus] = useState<RepairStatus>('Received');
  const [finalCost, setFinalCost] = useState('');
  const [payment, setPayment] = useState<'Cash' | 'Wallet'>('Cash');
  const [walletId, setWalletId] = useState<number | null>(db.wallets[0]?.id ?? null);

  const summary = useMemo(() => getSummary(db), [db]);
  const jobs = useMemo(() => db.repairs.filter((r) => filter === 'All' || r.status === filter), [db.repairs, filter]);
  const deliveredRevenue = db.repairs.filter((r) => r.collected).reduce((a, b) => a + b.finalCost, 0);

  const resetAdd = () => { setName(''); setPhone(''); setModel(''); setIssue(''); setCost(''); setFormError(''); };
  const openAdd = () => { resetAdd(); setAddOpen(true); };

  const saveNew = () => {
    if (!name.trim() || !model.trim()) { setFormError(s('أدخل اسم العميل وموديل الجهاز', 'Enter customer name and device model')); return; }
    setFormError('');
    const ok = run((d) => createRepair(d, { customerName: name, customerPhone: phone, deviceModel: model, issue, estimatedCost: Number(cost) || 0, technicianId: user?.id }), s('تم تسجيل إيصال الاستلام', 'Repair ticket created'));
    if (ok) { setAddOpen(false); resetAdd(); }
  };

  const openUpdate = (job: RepairJob) => {
    setStatus(job.status); setFinalCost(String(job.finalCost)); setPayment('Cash'); setWalletId(db.wallets[0]?.id ?? null); setUpdateJob(job);
  };

  const saveUpdate = () => {
    if (!updateJob) return;
    const ok = run((d) => updateRepair(d, {
      repairId: updateJob.id, status, finalCost: Number(finalCost) || 0,
      paymentMethod: payment, walletId: payment === 'Wallet' ? walletId ?? undefined : undefined, userId: user?.id ?? 1,
    }), s('تم تحديث حالة الصيانة', 'Repair status updated'));
    if (ok) setUpdateJob(null);
  };

  const onRefresh = async () => { setRefreshing(true); await refresh(); setTimeout(() => setRefreshing(false), 400); };

  const statusLabel = (st: RepairStatus) => (lang === 'ar' ? REPAIR_META[st].ar : REPAIR_META[st].en);

  return (
    <Screen>
      <ScreenHeader title={s('مركز الصيانة', 'Repair center')} subtitle={`${summary.pendingRepairs} ${s('أجهزة قيد العمل', 'devices in progress')}`} right={<><IconBtn icon="refresh-outline" onPress={onRefresh} size={18} /><IconBtn icon="add-outline" onPress={openAdd} size={19} bg={theme.primary} color={theme.onPrimary} /></>} />

      <View style={{ paddingTop: 12, paddingBottom: 4 }}>
        <FlatList
          horizontal
          data={['All', ...STATUSES] as Array<'All' | RepairStatus>}
          keyExtractor={(x) => x}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, gap: 8 }}
          renderItem={({ item }) => {
            const active = filter === item;
            const color = item === 'All' ? theme.primary : REPAIR_META[item as RepairStatus].color;
            return (
              <TouchableOpacity onPress={() => setFilter(item)} style={{ paddingHorizontal: 13, paddingVertical: 9, borderRadius: 12, backgroundColor: active ? color : theme.surface, borderWidth: 1, borderColor: active ? color : theme.border }}>
                <Txt size={11} weight="b" color={active ? '#fff' : theme.muted}>{item === 'All' ? s('الكل', 'All') : statusLabel(item as RepairStatus)}</Txt>
              </TouchableOpacity>
            );
          }}
        />
      </View>

      <FlatList
        data={jobs}
        keyExtractor={(r) => String(r.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        ListHeaderComponent={
          <View style={{ marginBottom: 14 }}>
            <Row gap={9} style={{ alignItems: 'stretch' }}>
              <Card padding={12} style={{ flex: 1 }}><Row gap={7}><Ionicons name="build-outline" size={17} color={theme.primary} /><Txt size={10} color={theme.muted}>{s('قيد العمل', 'In progress')}</Txt></Row><Txt size={17} weight="x">{summary.pendingRepairs}</Txt></Card>
              <Card padding={12} style={{ flex: 1 }}><Row gap={7}><Ionicons name="cash-outline" size={17} color={theme.success} /><Txt size={10} color={theme.muted}>{s('إيراد الصيانة', 'Repair revenue')}</Txt></Row><Money n={deliveredRevenue} size={15} decimals={0} /></Card>
            </Row>
            <View style={{ marginTop: 16 }}><SectionHeader title={s('أذونات الصيانة', 'Repair tickets')} icon="list-outline" /></View>
          </View>
        }
        ListEmptyComponent={<EmptyState icon="build-outline" title={s('لا توجد أجهزة في هذه الحالة', 'No devices in this status')} subtitle={s('سجّل استلام جهاز جديد من الزر +', 'Register a new device with the + button')} actionLabel={s('استلام جهاز', 'New repair')} onAction={openAdd} />}
        renderItem={({ item, index }) => {
          const meta = REPAIR_META[item.status];
          return (
            <Animated.View entering={FadeInDown.delay(Math.min(index, 8) * 40).duration(300)}>
              <Card onPress={() => item.status !== 'Delivered' ? openUpdate(item) : undefined} style={{ marginBottom: 10 }} padding={14}>
                <Row justifyContent="space-between">
                  <Row gap={11} style={{ flex: 1 }}>
                    <View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: `${meta.color}1A`, alignItems: 'center', justifyContent: 'center' }}><Txt size={13} weight="b" color={meta.color}>#{item.id}</Txt></View>
                    <View style={{ flex: 1 }}>
                      <Txt size={13.5} weight="b" line={1}>{item.deviceModel}</Txt>
                      <Txt size={10.5} color={theme.muted} line={1}>{item.customerName} · {item.customerPhone || '—'}</Txt>
                    </View>
                  </Row>
                  <Chip label={statusLabel(item.status)} color={meta.color} icon={meta.icon as any} small />
                </Row>
                <View style={{ marginTop: 11, paddingTop: 10, borderTopWidth: 1, borderTopColor: theme.divider }}>
                  <Txt size={11} color={theme.muted} line={2}>{s('العطل', 'Issue')}: {item.issue || '—'}</Txt>
                  <Row justifyContent="space-between" style={{ marginTop: 8 }}>
                    <Txt size={10} color={theme.faint}>{fmtDate(item.createdAt)}</Txt>
                    <Row gap={6}><Txt size={10} color={theme.muted}>{s('التكلفة', 'Cost')}</Txt><Txt size={12} weight="b" color={theme.primary}>{fmtMoney(item.finalCost, 0)} {cur}</Txt></Row>
                  </Row>
                </View>
                {item.status !== 'Delivered' ? <Row gap={5} style={{ marginTop: 10 }}><Ionicons name="create-outline" size={13} color={theme.primary} /><Txt size={10.5} weight="b" color={theme.primary}>{s('اضغط لتحديث الحالة', 'Tap to update status')}</Txt></Row> : null}
              </Card>
            </Animated.View>
          );
        }}
      />

      <TouchableOpacity onPress={openAdd} activeOpacity={0.9} style={{ position: 'absolute', bottom: 18, [lang === 'ar' ? 'left' : 'right']: 18, flexDirection: lang === 'ar' ? 'row-reverse' : 'row', alignItems: 'center', gap: 8, paddingHorizontal: 16, paddingVertical: 13, borderRadius: 16, backgroundColor: theme.primary, ...cardShadow(theme.dark, 2) } as any}>
        <Ionicons name="build-outline" size={20} color={theme.onPrimary} />
        <Txt size={13} weight="b" color={theme.onPrimary}>{s('استلام جهاز', 'New repair')}</Txt>
      </TouchableOpacity>

      <Sheet visible={addOpen} onClose={() => setAddOpen(false)} title={s('استلام جهاز صيانة', 'New repair ticket')} subtitle={s('إيصال استلام جديد', 'New intake receipt')} footer={<Btn label={s('تسجيل إيصال الاستلام', 'Create ticket')} icon="save-outline" onPress={saveNew} />}>
        <Input label={s('اسم العميل', 'Customer name')} value={name} onChangeText={(v) => { setName(v); setFormError(''); }} icon="person-outline" />
        <Input label={s('رقم هاتف العميل', 'Customer phone')} value={phone} onChangeText={setPhone} keyboardType="phone-pad" icon="call-outline" />
        <Input label={s('نوع وموديل الجهاز', 'Device model')} value={model} onChangeText={(v) => { setModel(v); setFormError(''); }} icon="phone-portrait-outline" placeholder={s('مثال: Samsung A54', 'e.g. Samsung A54')} />
        <Input label={s('وصف العطل', 'Issue description')} value={issue} onChangeText={setIssue} multiline lines={3} icon="alert-circle-outline" placeholder={s('تغيير شاشة / سوكيت شحن...', 'Screen replacement / charging port...')} />
        <Input label={s('التكلفة التقديرية', 'Estimated cost')} value={cost} onChangeText={setCost} keyboardType="decimal-pad" icon="cash-outline" />
        {formError ? <Row gap={6} style={{ marginBottom: 10 }}><Ionicons name="alert-circle-outline" size={14} color={theme.danger} /><Txt size={11.5} color={theme.danger}>{formError}</Txt></Row> : null}
      </Sheet>

      <Sheet visible={!!updateJob} onClose={() => setUpdateJob(null)} title={s('تحديث الصيانة', 'Update repair')} subtitle={updateJob ? `#${updateJob.id} · ${updateJob.deviceModel}` : ''} footer={<Btn label={s('حفظ التحديث', 'Save update')} icon="save-outline" onPress={saveUpdate} />}>
        <Select label={s('حالة الجهاز', 'Device status')} value={status} onChange={(v) => setStatus(v as RepairStatus)} options={STATUSES.map((st) => ({ value: st, label: statusLabel(st), icon: REPAIR_META[st].icon as any, color: REPAIR_META[st].color }))} />
        <Input label={s('التكلفة النهائية', 'Final cost')} value={finalCost} onChangeText={setFinalCost} keyboardType="decimal-pad" icon="cash-outline" />
        {status === 'Delivered' && !updateJob?.collected ? (
          <Card padding={13} flat style={{ backgroundColor: theme.surfaceAlt, marginBottom: 12 }}>
            <Txt size={12} weight="b" style={{ marginBottom: 8 }}>{s('طريقة التحصيل', 'Collection method')}</Txt>
            <Row gap={8} style={{ marginBottom: 10 }}>
              {(['Cash', 'Wallet'] as const).map((m) => (
                <TouchableOpacity key={m} onPress={() => setPayment(m)} style={{ flex: 1, paddingVertical: 9, borderRadius: 10, alignItems: 'center', backgroundColor: payment === m ? theme.primary : theme.surface, borderWidth: 1, borderColor: payment === m ? theme.primary : theme.border }}>
                  <Txt size={11} weight="b" color={payment === m ? theme.onPrimary : theme.muted}>{m === 'Cash' ? s('كاش / الدرج', 'Cash drawer') : s('محفظة', 'Wallet')}</Txt>
                </TouchableOpacity>
              ))}
            </Row>
            {payment === 'Wallet' ? (
              <Row gap={7} style={{ flexWrap: 'wrap' }}>
                {db.wallets.map((w) => (
                  <TouchableOpacity key={w.id} onPress={() => setWalletId(w.id)} style={{ paddingHorizontal: 10, paddingVertical: 7, borderRadius: 9, backgroundColor: walletId === w.id ? theme.accent : theme.surface, borderWidth: 1, borderColor: walletId === w.id ? theme.accent : theme.border }}>
                    <Txt size={10} weight="b" color={walletId === w.id ? '#fff' : theme.muted}>{lang === 'ar' ? w.accountName : (w.accountNameEn ?? w.accountName)}</Txt>
                  </TouchableOpacity>
                ))}
              </Row>
            ) : null}
            <InfoLine icon="information-circle-outline" label={s('سيُضاف المبلغ للخزنة تلقائياً', 'Amount is added to cash automatically')} value={`${fmtMoney(Number(finalCost) || 0, 0)} ${cur}`} color={theme.success} />
          </Card>
        ) : null}
        {updateJob?.collected ? <Chip label={s('تم التحصيل مسبقاً', 'Already collected')} color={theme.success} icon="checkmark-circle-outline" /> : null}
      </Sheet>
    </Screen>
  );
}
