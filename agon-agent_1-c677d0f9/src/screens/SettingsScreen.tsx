import React, { useState } from 'react';
import { FlatList, TouchableOpacity, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useApp } from '../context/AppContext';
import { setOpeningCash, setPassword } from '../lib/db';
import { ROLE_META } from '../theme';
import type { Lang, ThemeMode } from '../theme';
import { Btn, Card, Chip, Confirm, IconBtn, InfoLine, Input, Row, Screen, ScreenHeader, Segmented, Sheet, Txt } from '../components/ui';

export default function SettingsScreen() {
  const nav = useNavigation<any>();
  const { db, user, theme, themeMode, setThemeMode, lang, setLang, s, run, logout, fmtMoney, cur, fmtDate, resetDemo, clearData } = useApp();
  const [cashOpen, setCashOpen] = useState(false);
  const [cashValue, setCashValue] = useState('');
  const [pwdOpen, setPwdOpen] = useState(false);
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [pwdError, setPwdError] = useState('');
  const [confirm, setConfirm] = useState<'reset' | 'clear' | 'logout' | null>(null);
  const isAdmin = user?.role === 'Admin';

  const changePassword = () => {
    if (currentPwd !== user?.password) { setPwdError(s('كلمة المرور الحالية غير صحيحة', 'Current password is incorrect')); return; }
    if (!newPwd.trim()) { setPwdError(s('أدخل كلمة المرور الجديدة', 'Enter a new password')); return; }
    const ok = run((d) => setPassword(d, user!.id, newPwd), s('تم تغيير كلمة المرور', 'Password changed'));
    if (ok) { setPwdOpen(false); setCurrentPwd(''); setNewPwd(''); setPwdError(''); }
  };

  const sections = ['appearance', 'profile', 'balances', 'links', 'data', 'about', 'logout'];

  const SettingRow = ({ icon, label, value, onPress, color }: { icon: any; label: string; value?: string; onPress?: () => void; color?: string }) => (
    <TouchableOpacity onPress={onPress} disabled={!onPress} style={{ paddingVertical: 13, borderBottomWidth: 1, borderBottomColor: theme.divider }}>
      <Row justifyContent="space-between">
        <Row gap={11} style={{ flex: 1 }}><Ionicons name={icon} size={19} color={color ?? theme.primary} /><Txt size={13} weight="s" style={{ flex: 1 }}>{label}</Txt></Row>
        <Row gap={6}>{value ? <Txt size={11} color={theme.muted}>{value}</Txt> : null}{onPress ? <Ionicons name="chevron-forward-outline" size={16} color={theme.faint} /> : null}</Row>
      </Row>
    </TouchableOpacity>
  );

  const render = (key: string) => {
    switch (key) {
      case 'appearance':
        return (
          <Card key={key} style={{ marginBottom: 14 }}>
            <Txt size={14} weight="b" style={{ marginBottom: 12 }}>{s('المظهر واللغة', 'Appearance & language')}</Txt>
            <Txt size={11.5} color={theme.muted} style={{ marginBottom: 7 }}>{s('نمط العرض', 'Theme')}</Txt>
            <Segmented value={themeMode} onChange={(v) => setThemeMode(v as ThemeMode)} options={[{ value: 'system', label: s('النظام', 'System'), icon: 'settings-outline' }, { value: 'light', label: s('فاتح', 'Light'), icon: 'sunny-outline' }, { value: 'dark', label: s('داكن', 'Dark'), icon: 'moon-outline' }]} />
            <View style={{ height: 14 }} />
            <Txt size={11.5} color={theme.muted} style={{ marginBottom: 7 }}>{s('لغة الواجهة', 'Interface language')}</Txt>
            <Segmented value={lang} onChange={(v) => setLang(v as Lang)} options={[{ value: 'ar', label: 'العربية', icon: 'text-outline' }, { value: 'en', label: 'English', icon: 'language-outline' }]} />
          </Card>
        );
      case 'profile': {
        const meta = ROLE_META[user?.role ?? 'Cashier'];
        return (
          <Card key={key} style={{ marginBottom: 14 }}>
            <Txt size={14} weight="b" style={{ marginBottom: 10 }}>{s('الحساب الحالي', 'Current account')}</Txt>
            <Row gap={11} style={{ marginBottom: 10 }}>
              <View style={{ width: 44, height: 44, borderRadius: 14, backgroundColor: `${meta.color}1A`, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={meta.icon as any} size={21} color={meta.color} /></View>
              <View style={{ flex: 1 }}><Txt size={14} weight="b">{lang === 'ar' ? user?.fullName : (user?.fullNameEn ?? user?.fullName)}</Txt><Txt size={11} color={theme.muted}>@{user?.username} · {lang === 'ar' ? meta.ar : meta.en}</Txt></View>
              <Chip label={lang === 'ar' ? meta.ar : meta.en} color={meta.color} small />
            </Row>
            <Btn label={s('تغيير كلمة المرور', 'Change password')} icon="key-outline" variant="secondary" size="sm" onPress={() => { setCurrentPwd(''); setNewPwd(''); setPwdError(''); setPwdOpen(true); }} />
          </Card>
        );
      }
      case 'balances':
        return (
          <Card key={key} style={{ marginBottom: 14 }}>
            <Txt size={14} weight="b" style={{ marginBottom: 4 }}>{s('الأرصدة الافتتاحية', 'Opening balances')}</Txt>
            <InfoLine icon="cash-outline" label={s('نقدية الدرج', 'Cash drawer')} value={`${fmtMoney(db.cashDrawer.cash)} ${cur}`} />
            <InfoLine icon="calendar-outline" label={s('آخر تحديث', 'Last updated')} value={fmtDate(db.cashDrawer.lastUpdated, true)} />
            {isAdmin ? <Btn label={s('تعديل رصيد الدرج', 'Edit cash balance')} icon="create-outline" variant="secondary" size="sm" onPress={() => { setCashValue(String(db.cashDrawer.cash)); setCashOpen(true); }} /> : <Chip label={s('للمدير فقط', 'Admin only')} color={theme.warning} icon="lock-closed-outline" />}
          </Card>
        );
      case 'links':
        return (
          <Card key={key} style={{ marginBottom: 14 }} padding={14}>
            <Txt size={14} weight="b" style={{ marginBottom: 4 }}>{s('الإدارة', 'Management')}</Txt>
            <SettingRow icon="people-outline" label={s('فريق العمل والصلاحيات', 'Team & permissions')} value={String(db.users.length)} onPress={() => nav.navigate('Users')} />
            <SettingRow icon="receipt-outline" label={s('سجل الحركات', 'Transaction log')} value={String(db.transactions.length)} onPress={() => nav.navigate('Transactions')} />
            <SettingRow icon="bar-chart-outline" label={s('التقارير والتحليلات', 'Reports & analytics')} onPress={() => nav.navigate('Reports')} color={theme.accent} />
          </Card>
        );
      case 'data':
        return (
          <Card key={key} style={{ marginBottom: 14 }} padding={14}>
            <Txt size={14} weight="b" style={{ marginBottom: 4 }}>{s('إدارة البيانات', 'Data management')}</Txt>
            <SettingRow icon="refresh-outline" label={s('استعادة البيانات التجريبية', 'Restore demo data')} onPress={() => setConfirm('reset')} color={theme.accent} />
            <SettingRow icon="trash-outline" label={s('مسح كل البيانات والبدء من الصفر', 'Clear all data & start fresh')} onPress={() => setConfirm('clear')} color={theme.danger} />
            <Txt size={10} color={theme.faint} style={{ marginTop: 10 }}>{s('جميع البيانات محفوظة محلياً على الجهاز ولا تُرسل لأي خادم.', 'All data is stored locally on this device and never sent to a server.')}</Txt>
          </Card>
        );
      case 'about':
        return (
          <Card key={key} style={{ marginBottom: 14 }}>
            <Txt size={14} weight="b" style={{ marginBottom: 8 }}>{s('عن التطبيق', 'About')}</Txt>
            <InfoLine icon="phone-portrait-outline" label={s('الإصدار', 'Version')} value="1.0.0" />
            <InfoLine icon="flash-outline" label={s('التقنية', 'Built with')} value="Expo · React Native" />
            <InfoLine icon="cloud-offline-outline" label={s('العمل بدون إنترنت', 'Offline')} value={s('مدعوم بالكامل', 'Fully supported')} color={theme.success} />
            <InfoLine icon="shield-checkmark-outline" label={s('قاعدة البيانات', 'Database')} value={s('محلية / مشفرة على الجهاز', 'On-device local storage')} />
          </Card>
        );
      default:
        return <Btn key={key} label={s('تسجيل الخروج', 'Sign out')} icon="log-out-outline" variant="danger" onPress={() => setConfirm('logout')} />;
    }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title={s('الإعدادات', 'Settings')} subtitle={s('تخصيص التطبيق وإدارة البيانات', 'Customize & manage your app')} onBack={() => nav.goBack()} />
      <FlatList data={sections} keyExtractor={(k) => k} renderItem={({ item }) => render(item)} contentContainerStyle={{ padding: 16, paddingBottom: 40 }} showsVerticalScrollIndicator={false} />

      <Sheet visible={cashOpen} onClose={() => setCashOpen(false)} title={s('الأرصدة الافتتاحية للدرج', 'Opening cash balance')} footer={<Btn label={s('حفظ الرصيد', 'Save balance')} icon="save-outline" onPress={() => { const ok = run((d) => setOpeningCash(d, Number(cashValue) || 0), s('تم تحديث رصيد الدرج', 'Cash drawer updated')); if (ok) setCashOpen(false); }} />}>
        <Input label={s('نقدية درج الكاش الفعلية', 'Actual cash in drawer')} value={cashValue} onChangeText={setCashValue} keyboardType="decimal-pad" icon="cash-outline" />
      </Sheet>

      <Sheet visible={pwdOpen} onClose={() => setPwdOpen(false)} title={s('تغيير كلمة المرور', 'Change password')} footer={<Btn label={s('حفظ', 'Save')} icon="save-outline" onPress={changePassword} />}>
        <Input label={s('كلمة المرور الحالية', 'Current password')} value={currentPwd} onChangeText={(v) => { setCurrentPwd(v); setPwdError(''); }} icon="lock-closed-outline" secure />
        <Input label={s('كلمة المرور الجديدة', 'New password')} value={newPwd} onChangeText={(v) => { setNewPwd(v); setPwdError(''); }} icon="key-outline" secure />
        {pwdError ? <Txt size={11.5} color={theme.danger}>{pwdError}</Txt> : null}
      </Sheet>

      <Confirm visible={confirm === 'reset'} onClose={() => setConfirm(null)} title={s('استعادة البيانات التجريبية', 'Restore demo data')} message={s('سيتم استبدال البيانات الحالية ببيانات تجريبية كاملة.', 'Current data will be replaced with a full demo dataset.')} confirmLabel={s('استعادة', 'Restore')} onConfirm={resetDemo} />
      <Confirm visible={confirm === 'clear'} onClose={() => setConfirm(null)} danger title={s('مسح كل البيانات', 'Clear all data')} message={s('سيتم حذف كل الأصناف والفواتير والحركات والصيانة نهائياً.', 'All products, invoices, transactions and repairs will be permanently deleted.')} confirmLabel={s('مسح الكل', 'Clear all')} onConfirm={clearData} />
      <Confirm visible={confirm === 'logout'} onClose={() => setConfirm(null)} title={s('تسجيل الخروج', 'Sign out')} message={s('ستظل بياناتك محفوظة على الجهاز.', 'Your data stays safely on this device.')} confirmLabel={s('خروج', 'Sign out')} onConfirm={() => { void logout(); }} />
    </Screen>
  );
}
