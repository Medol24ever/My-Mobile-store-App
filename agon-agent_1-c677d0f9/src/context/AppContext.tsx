import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useColorScheme } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { DB, User } from '../types';
import { buildInitialDB, buildSeedDB, draftOf, errorText, loadDB, PREFS_KEY, saveDB, SESSION_KEY } from '../lib/db';
import { currency, dateLabel, money, moneyFull, timeLabel } from '../lib/format';
import { getTheme, type Lang, type Theme, type ThemeMode } from '../theme';
import { haptic } from '../lib/haptics';

export type ToastKind = 'success' | 'error' | 'info';
export type ToastState = { id: number; text: string; kind: ToastKind } | null;

type Prefs = { theme: ThemeMode; lang: Lang };

type AppValue = {
  ready: boolean;
  db: DB;
  user: User | null;
  theme: Theme;
  themeMode: ThemeMode;
  lang: Lang;
  isRTL: boolean;
  toast: ToastState;
  s: (ar: string, en: string) => string;
  pick: (value: { ar?: string; en?: string } | string) => string;
  row: (style?: any) => any;
  showToast: (text: string, kind?: ToastKind) => void;
  run: (fn: (draft: DB) => void, successText?: string) => boolean;
  refresh: () => Promise<void>;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  setThemeMode: (mode: ThemeMode) => void;
  setLang: (lang: Lang) => void;
  resetDemo: () => void;
  clearData: () => void;
  fmtMoney: (n: number, decimals?: number) => string;
  fmtFull: (n: number, decimals?: number) => string;
  fmtDate: (iso: string, withTime?: boolean) => string;
  fmtTime: (iso: string) => string;
  cur: string;
};

const fallbackDB = buildInitialDB();
const AppContext = createContext<AppValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const systemDark = useColorScheme() === 'dark';
  const [db, setDb] = useState<DB>(fallbackDB);
  const [user, setUser] = useState<User | null>(null);
  const [prefs, setPrefs] = useState<Prefs>({ theme: 'system', lang: 'ar' });
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [loaded, session, savedPrefs] = await Promise.all([
        loadDB(),
        AsyncStorage.getItem(SESSION_KEY),
        AsyncStorage.getItem(PREFS_KEY),
      ]);
      if (!alive) return;
      setDb(loaded);
      if (savedPrefs) {
        try {
          setPrefs({ theme: 'system', lang: 'ar', ...JSON.parse(savedPrefs) });
        } catch { /* keep defaults */ }
      }
      if (session) {
        try {
          const parsed = JSON.parse(session) as { id: number };
          const found = loaded.users.find((u) => u.id === parsed.id);
          if (found) setUser(found);
        } catch { /* ignore corrupt session */ }
      }
      setReady(true);
    })();
    return () => { alive = false; };
  }, []);

  const lang = prefs.lang;
  const isRTL = lang === 'ar';
  const theme = useMemo(() => getTheme(prefs.theme, systemDark), [prefs.theme, systemDark]);

  const showToast = useCallback((text: string, kind: ToastKind = 'info') => {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ id: Date.now(), text, kind });
    toastTimer.current = setTimeout(() => setToast(null), 3200);
  }, []);

  const persistPrefs = useCallback((next: Prefs) => {
    setPrefs(next);
    void AsyncStorage.setItem(PREFS_KEY, JSON.stringify(next));
  }, []);

  const run = useCallback((fn: (draft: DB) => void, successText?: string): boolean => {
    try {
      const draft = draftOf(db);
      fn(draft);
      setDb(draft);
      void saveDB(draft);
      if (successText) showToast(successText, 'success');
      haptic('success');
      return true;
    } catch (e) {
      const code = e instanceof Error ? e.message : 'ERR_UNKNOWN';
      showToast(errorText(code, lang), 'error');
      haptic('error');
      return false;
    }
  }, [db, lang, showToast]);

  const refresh = useCallback(async () => {
    const fresh = await loadDB();
    setDb(fresh);
  }, []);

  const login = useCallback(async (username: string, password: string): Promise<boolean> => {
    const found = db.users.find((u) => u.username.toLowerCase() === username.trim().toLowerCase() && u.password === password.trim());
    if (!found) {
      showToast(lang === 'ar' ? 'اسم المستخدم أو كلمة المرور غير صحيحة' : 'Invalid username or password', 'error');
      haptic('error');
      return false;
    }
    setUser(found);
    await AsyncStorage.setItem(SESSION_KEY, JSON.stringify({ id: found.id }));
    haptic('success');
    showToast(lang === 'ar' ? `أهلاً بعودتك، ${found.fullName}` : `Welcome back, ${found.fullNameEn ?? found.fullName}`, 'success');
    return true;
  }, [db.users, lang, showToast]);

  const logout = useCallback(async () => {
    await AsyncStorage.removeItem(SESSION_KEY);
    setUser(null);
    haptic('light');
  }, []);

  const setThemeMode = useCallback((mode: ThemeMode) => {
    persistPrefs({ ...prefs, theme: mode });
    haptic('light');
  }, [persistPrefs, prefs]);

  const setLang = useCallback((next: Lang) => {
    persistPrefs({ ...prefs, lang: next });
    haptic('light');
  }, [persistPrefs, prefs]);

  const resetDemo = useCallback(() => {
    const seeded = buildSeedDB();
    setDb(seeded);
    void saveDB(seeded);
    showToast(lang === 'ar' ? 'تمت استعادة البيانات التجريبية بنجاح' : 'Demo data restored', 'success');
    haptic('success');
  }, [lang, showToast]);

  const clearData = useCallback(() => {
    const initial = buildInitialDB();
    setDb(initial);
    void saveDB(initial);
    showToast(lang === 'ar' ? 'تم مسح جميع البيانات' : 'All data cleared', 'success');
    haptic('success');
  }, [lang, showToast]);

  const value: AppValue = {
    ready,
    db,
    user,
    theme,
    themeMode: prefs.theme,
    lang,
    isRTL,
    toast,
    s: (ar, en) => (lang === 'ar' ? ar : en),
    pick: (v) => {
      if (typeof v === 'string') return v;
      return lang === 'ar' ? (v.ar ?? v.en ?? '') : (v.en ?? v.ar ?? '');
    },
    row: (style?: any) => [{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center' }, style],
    showToast,
    run,
    refresh,
    login,
    logout,
    setThemeMode,
    setLang,
    resetDemo,
    clearData,
    fmtMoney: (n, decimals = 2) => money(n, decimals),
    fmtFull: (n, decimals = 2) => moneyFull(n, lang, decimals),
    fmtDate: (iso, withTime = false) => dateLabel(iso, lang, withTime),
    fmtTime: (iso) => timeLabel(iso, lang),
    cur: currency(lang),
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
