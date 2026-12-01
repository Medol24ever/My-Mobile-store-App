import React, { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TouchableOpacity, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import Animated, { FadeInDown, FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useApp } from '../context/AppContext';
import { Btn, Card, Input, Row, Txt, IconBtn } from '../components/ui';
import { cardShadow } from '../theme';

export default function LoginScreen() {
  const { s, theme, lang, setLang, themeMode, setThemeMode, login, isRTL } = useApp();
  const insets = useSafeAreaInsets();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const submit = async () => {
    if (!username.trim() || !password.trim()) {
      setError(s('من فضلك أدخل اسم المستخدم وكلمة المرور', 'Please enter your username and password'));
      return;
    }
    setError('');
    setLoading(true);
    const ok = await login(username, password);
    setLoading(false);
    if (!ok) setError(s('بيانات الدخول غير صحيحة', 'Invalid credentials'));
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <LinearGradient colors={theme.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '52%' }} />
      <View pointerEvents="none" style={{ position: 'absolute', top: -90, right: -70, width: 260, height: 260, borderRadius: 130, backgroundColor: 'rgba(255,255,255,0.07)' }} />
      <View pointerEvents="none" style={{ position: 'absolute', top: 80, left: -110, width: 230, height: 230, borderRadius: 115, backgroundColor: 'rgba(255,255,255,0.05)' }} />
      <View pointerEvents="none" style={{ position: 'absolute', top: 160, right: 40, width: 120, height: 120, borderRadius: 60, borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)' }} />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={{ flexGrow: 1, paddingTop: insets.top + 14, paddingBottom: 28, paddingHorizontal: 22 }} keyboardShouldPersistTaps="handled">
          <Row justifyContent="space-between" style={{ marginBottom: 24 }}>
            <TouchableOpacity onPress={() => setLang(lang === 'ar' ? 'en' : 'ar')} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: 'rgba(255,255,255,0.16)', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20 }}>
              <Ionicons name="language-outline" size={16} color="#fff" />
              <Txt size={12} weight="b" color="#fff">{lang === 'ar' ? 'English' : 'العربية'}</Txt>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setThemeMode(theme.dark ? 'light' : 'dark')} style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name={theme.dark ? 'sunny-outline' : 'moon-outline'} size={17} color="#fff" />
            </TouchableOpacity>
          </Row>

          <Animated.View entering={FadeInDown.duration(500)} style={{ alignItems: 'center', marginBottom: 26 }}>
            <View style={{ width: 74, height: 74, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.18)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.35)', alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
              <Ionicons name="phone-portrait-outline" size={38} color="#FFFFFF" />
            </View>
            <Txt size={30} weight="x" color="#FFFFFF" align="center">{s('موبايلي اب', 'Mobayli')}</Txt>
            <Txt size={13} weight="m" color="rgba(255,255,255,0.82)" align="center" style={{ marginTop: 4 }}>
              {s('نظام إدارة المبيعات والمخازن والمحافظ', 'Sales, inventory & wallet management')}
            </Txt>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(120).duration(500)}>
            <Card padding={22} radius={24} style={{ ...cardShadow(theme.dark, 2) }}>
              <Txt size={19} weight="x">{s('تسجيل الدخول', 'Sign in')}</Txt>
              <Txt size={12} color={theme.muted} style={{ marginTop: 3, marginBottom: 20 }}>{s('أهلاً بك، سجل دخولك لمتابعة عمل المحل', 'Welcome back — sign in to continue')}</Txt>

              <Input
                label={s('اسم المستخدم', 'Username')}
                value={username}
                onChangeText={(v) => { setUsername(v); setError(''); }}
                placeholder={s('أدخل اسم المستخدم', 'Enter username')}
                icon="person-outline"
                autoCapitalize="none"
              />
              <Input
                label={s('كلمة المرور', 'Password')}
                value={password}
                onChangeText={(v) => { setPassword(v); setError(''); }}
                placeholder="••••••"
                icon="lock-closed-outline"
                secure
                autoCapitalize="none"
              />
              {error ? (
                <Row gap={6} style={{ marginTop: -4, marginBottom: 12 }}>
                  <Ionicons name="alert-circle-outline" size={14} color={theme.danger} />
                  <Txt size={11.5} color={theme.danger}>{error}</Txt>
                </Row>
              ) : null}

              <Btn label={s('دخول إلى لوحة التحكم', 'Sign in to dashboard')} icon="log-in-outline" onPress={submit} loading={loading} size="lg" />

              <TouchableOpacity
                onPress={() => { setUsername('admin'); setPassword('1234'); setError(''); }}
                style={{ marginTop: 16, alignSelf: 'center', flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', gap: 7, backgroundColor: theme.primarySoft, paddingHorizontal: 13, paddingVertical: 8, borderRadius: 20 }}
              >
                <Ionicons name="flash-outline" size={14} color={theme.primary} />
                <Txt size={11.5} weight="b" color={theme.primary}>{s('تجربة سريعة: admin / 1234', 'Quick demo: admin / 1234')}</Txt>
              </TouchableOpacity>
            </Card>
          </Animated.View>

          <Animated.View entering={FadeIn.delay(300).duration(500)} style={{ marginTop: 'auto', alignItems: 'center', paddingTop: 28 }}>
            <Row gap={6}>
              <Ionicons name="shield-checkmark-outline" size={13} color={theme.faint} />
              <Txt size={10.5} color={theme.muted} align="center">{s('بياناتك محفوظة بأمان على الجهاز · لا يتطلب اتصالاً بالإنترنت', 'Your data is stored securely on-device · Works offline')}</Txt>
            </Row>
            <Txt size={10} color={theme.faint} style={{ marginTop: 6 }}>Mobayli POS · v1.0.0 · {themeMode === 'system' ? 'Auto theme' : themeMode}</Txt>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
