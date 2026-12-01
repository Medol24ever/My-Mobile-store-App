import React, { useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useApp } from '../context/AppContext';
import { addUser, removeUser, setPassword } from '../lib/db';
import { ROLE_META } from '../theme';
import type { Role } from '../types';
import { Btn, Card, Chip, Confirm, IconBtn, InfoLine, Input, Row, Screen, ScreenHeader, Select, Sheet, Txt } from '../components/ui';

export default function UsersScreen() {
  const nav = useNavigation<any>();
  const { db, user, theme, s, lang, run, refresh, fmtDate } = useApp();
  const [refreshing, setRefreshing] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [pwdUser, setPwdUser] = useState<number | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPasswordValue] = useState('');
  const [role, setRole] = useState<Role>('Cashier');
  const [newPwd, setNewPwd] = useState('');

  const isAdmin = user?.role === 'Admin';
  const onRefresh = async () => { setRefreshing(true); await refresh(); setTimeout(() => setRefreshing(false), 400); };

  const saveNew = () => {
    if (!fullName.trim() || !username.trim() || !password.trim()) return;
    const ok = run((d) => addUser(d, { fullName, username, password, role }), s('تم إضافة المستخدم', 'User added'));
    if (ok) { setAddOpen(false); setFullName(''); setUsername(''); setPasswordValue(''); setRole('Cashier'); }
  };

  const savePwd = () => {
    if (!pwdUser || !newPwd.trim()) return;
    const ok = run((d) => setPassword(d, pwdUser, newPwd), s('تم تغيير كلمة المرور', 'Password changed'));
    if (ok) { setPwdUser(null); setNewPwd(''); }
  };

  return (
    <Screen edges={['top', 'bottom']}>
      <ScreenHeader title={s('فريق العمل والصلاحيات', 'Team & permissions')} subtitle={`${db.users.length} ${s('مستخدم', 'users')}`} onBack={() => nav.goBack()} right={isAdmin ? <IconBtn icon="add-outline" onPress={() => setAddOpen(true)} size={19} bg={theme.primary} color={theme.onPrimary} /> : undefined} />
      <FlatList
        data={db.users}
        keyExtractor={(u) => String(u.id)}
        contentContainerStyle={{ padding: 16, paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={theme.primary} colors={[theme.primary]} />}
        renderItem={({ item, index }) => {
          const meta = ROLE_META[item.role];
          const display = lang === 'ar' ? item.fullName : (item.fullNameEn ?? item.fullName);
          return (
            <Animated.View entering={FadeInDown.delay(index * 50).duration(300)}>
              <Card style={{ marginBottom: 10 }} padding={14}>
                <Row justifyContent="space-between">
                  <Row gap={11} style={{ flex: 1 }}>
                    <View style={{ width: 42, height: 42, borderRadius: 13, backgroundColor: `${meta.color}1A`, alignItems: 'center', justifyContent: 'center' }}><Ionicons name={meta.icon as any} size={20} color={meta.color} /></View>
                    <View style={{ flex: 1 }}><Txt size={13.5} weight="b" line={1}>{display}</Txt><Txt size={10.5} color={theme.muted}>@{item.username} · {fmtDate(item.createdAt)}</Txt></View>
                  </Row>
                  <Chip label={lang === 'ar' ? meta.ar : meta.en} color={meta.color} small />
                </Row>
                {isAdmin ? (
                  <Row gap={8} style={{ marginTop: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: theme.divider }}>
                    <Btn label={s('كلمة المرور', 'Password')} icon="key-outline" variant="secondary" size="sm" full={false} style={{ flex: 1 }} onPress={() => { setPwdUser(item.id); setNewPwd(''); }} />
                    {item.id !== user?.id ? <Btn label={s('حذف', 'Remove')} icon="trash-outline" variant="danger" size="sm" full={false} style={{ flex: 1 }} onPress={() => setDeleteId(item.id)} /> : null}
                  </Row>
                ) : null}
              </Card>
            </Animated.View>
          );
        }}
      />

      <Sheet visible={addOpen} onClose={() => setAddOpen(false)} title={s('إضافة مستخدم', 'Add team member')} subtitle={s('حدد الصلاحية المناسبة', 'Assign the right role')} footer={<Btn label={s('إضافة المستخدم', 'Add user')} icon="person-add-outline" onPress={saveNew} />}>
        <Input label={s('الاسم الكامل', 'Full name')} value={fullName} onChangeText={setFullName} icon="person-outline" />
        <Input label={s('اسم المستخدم', 'Username')} value={username} onChangeText={setUsername} icon="at-outline" autoCapitalize="none" />
        <Input label={s('كلمة المرور', 'Password')} value={password} onChangeText={setPasswordValue} icon="lock-closed-outline" secure />
        <Select label={s('الصلاحية', 'Role')} value={role} onChange={(v) => setRole(v as Role)} options={(Object.keys(ROLE_META) as Role[]).map((r) => ({ value: r, label: lang === 'ar' ? ROLE_META[r].ar : ROLE_META[r].en, icon: ROLE_META[r].icon as any, color: ROLE_META[r].color }))} />
        <InfoLine icon="information-circle-outline" label={s('المدير فقط', 'Admin only')} value={s('يمكنه تعديل الأرصدة وإدارة الفريق', 'Can edit balances and manage team')} />
      </Sheet>

      <Sheet visible={pwdUser !== null} onClose={() => setPwdUser(null)} title={s('تغيير كلمة المرور', 'Change password')} footer={<Btn label={s('حفظ', 'Save')} icon="save-outline" onPress={savePwd} />}>
        <Input label={s('كلمة المرور الجديدة', 'New password')} value={newPwd} onChangeText={setNewPwd} icon="lock-closed-outline" secure />
      </Sheet>

      <Confirm visible={deleteId !== null} onClose={() => setDeleteId(null)} danger title={s('حذف المستخدم', 'Remove user')} message={s('سيتم حذف هذا المستخدم نهائياً. لا يمكن التراجع.', 'This user will be permanently removed. This cannot be undone.')} confirmLabel={s('حذف', 'Remove')} onConfirm={() => { if (deleteId) run((d) => removeUser(d, deleteId), s('تم حذف المستخدم', 'User removed')); }} />
    </Screen>
  );
}
