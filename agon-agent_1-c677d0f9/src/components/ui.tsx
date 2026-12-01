import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, TouchableOpacity, View, type StyleProp, type TextProps,
  type TextStyle, type ViewStyle, type DimensionValue,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import Ionicons from '@expo/vector-icons/Ionicons';
import Animated, {
  FadeInDown, FadeOut, useAnimatedStyle, useSharedValue, withRepeat, withSpring, withTiming,
} from 'react-native-reanimated';
import { useApp } from '../context/AppContext';
import { cardShadow, F, R } from '../theme';
import { haptic } from '../lib/haptics';

export type IconName = React.ComponentProps<typeof Ionicons>['name'];
type Weight = 'r' | 'm' | 's' | 'b' | 'x' | 'k';
const FONT: Record<Weight, string> = { r: F.regular, m: F.medium, s: F.semi, b: F.bold, x: F.extra, k: F.black };

type TxtProps = Omit<TextProps, 'style'> & {
  weight?: Weight;
  size?: number;
  color?: string;
  align?: 'auto' | 'left' | 'right' | 'center';
  style?: StyleProp<TextStyle>;
  line?: number;
  children?: React.ReactNode;
};

export function Txt({ weight = 'r', size = 14, color, align = 'auto', style, line, children, ...rest }: TxtProps) {
  const { theme, isRTL } = useApp();
  return (
    <Text
      {...rest}
      numberOfLines={line}
      style={[
        { fontFamily: FONT[weight], fontSize: size, color: color ?? theme.text, textAlign: align === 'auto' ? (isRTL ? 'right' : 'left') : align, lineHeight: size * 1.55, writingDirection: isRTL ? 'rtl' : 'ltr' },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function Row({ children, style, ...rest }: { children?: React.ReactNode; style?: StyleProp<ViewStyle> } & ViewStyle) {
  const { isRTL } = useApp();
  const { flexDirection, alignItems, justifyContent, flexWrap, gap, ...flat } = rest;
  return (
    <View style={[{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: alignItems ?? 'center', justifyContent, flexWrap, gap }, flat, style]}>
      {children}
    </View>
  );
}

export function Screen({ children, edges = ['top'], style }: { children: React.ReactNode; edges?: Array<'top' | 'bottom' | 'left' | 'right'>; style?: StyleProp<ViewStyle> }) {
  const { theme } = useApp();
  return (
    <SafeAreaView edges={edges} style={[{ flex: 1, backgroundColor: theme.bg }, style]}>
      {children}
    </SafeAreaView>
  );
}

export function Card({ children, style, padding = 16, radius = 18, onPress, flat = false }: {
  children: React.ReactNode; style?: StyleProp<ViewStyle>; padding?: number; radius?: number; onPress?: () => void; flat?: boolean;
}) {
  const { theme } = useApp();
  const body = (
    <View style={[
      { backgroundColor: theme.surface, borderRadius: radius, padding, borderWidth: 1, borderColor: theme.border },
      !flat ? cardShadow(theme.dark, 1) : null,
      style,
    ]}>
      {children}
    </View>
  );
  if (!onPress) return body;
  return <PressableScale onPress={onPress}>{body}</PressableScale>;
}

export function PressableScale({ children, onPress, style, containerStyle, disabled, scale = 0.975 }: {
  children: React.ReactNode; onPress?: () => void; style?: StyleProp<ViewStyle>; containerStyle?: StyleProp<ViewStyle>; disabled?: boolean; scale?: number;
}) {
  const sv = useSharedValue(1);
  const anim = useAnimatedStyle(() => ({ transform: [{ scale: sv.value }] }));
  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      onPressIn={() => { sv.value = withSpring(scale, { damping: 20, stiffness: 380 }); }}
      onPressOut={() => { sv.value = withSpring(1, { damping: 20, stiffness: 380 }); }}
      style={[{ opacity: disabled ? 0.5 : 1 }, containerStyle]}
    >
      <Animated.View style={[style, anim]}>{children}</Animated.View>
    </Pressable>
  );
}

export function Btn({ label, onPress, variant = 'primary', icon, loading, disabled, style, size = 'md', full = true }: {
  label: string; onPress?: () => void; variant?: 'primary' | 'secondary' | 'danger' | 'success' | 'ghost'; icon?: IconName;
  loading?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle>; size?: 'sm' | 'md' | 'lg'; full?: boolean;
}) {
  const { theme } = useApp();
  const height = size === 'sm' ? 38 : size === 'lg' ? 56 : 48;
  const fontSize = size === 'sm' ? 12 : size === 'lg' ? 16 : 14;
  const bg = variant === 'danger' ? theme.danger : variant === 'success' ? theme.success : variant === 'secondary' ? theme.surfaceAlt : variant === 'ghost' ? 'transparent' : theme.primary;
  const fg = variant === 'secondary' || variant === 'ghost' ? theme.primary : theme.onPrimary;
  const flattened = StyleSheet.flatten(style) as ViewStyle | undefined;
  const hasFlex = !!flattened && (flattened.flex !== undefined || flattened.flexBasis !== undefined);
  const content = (
    <Row justifyContent="center" gap={8} style={{ height, paddingHorizontal: 18, borderRadius: 14, backgroundColor: variant === 'primary' ? 'transparent' : bg, borderWidth: variant === 'ghost' || variant === 'secondary' ? 1 : 0, borderColor: theme.border }}>
      {loading ? <ActivityIndicator color={fg} size="small" /> : icon ? <Ionicons name={icon} size={fontSize + 3} color={fg} /> : null}
      <Txt weight="b" size={fontSize} color={fg}>{label}</Txt>
    </Row>
  );
  return (
    <PressableScale onPress={() => { if (!loading && !disabled && onPress) { haptic('light'); onPress(); } }} disabled={disabled || loading} containerStyle={[{ width: full && !hasFlex ? '100%' : undefined }, style]} style={{ borderRadius: 14, overflow: 'hidden' }}>
      {variant === 'primary' ? (
        <LinearGradient colors={theme.gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ borderRadius: 14 }}>
          {content}
        </LinearGradient>
      ) : content}
    </PressableScale>
  );
}

export function IconBtn({ icon, onPress, color, bg, size = 20, badge, style }: {
  icon: IconName; onPress?: () => void; color?: string; bg?: string; size?: number; badge?: number; style?: StyleProp<ViewStyle>;
}) {
  const { theme } = useApp();
  return (
    <TouchableOpacity onPress={() => { if (onPress) { haptic('light'); onPress(); } }} activeOpacity={0.75} style={[{ width: 40, height: 40, borderRadius: 13, alignItems: 'center', justifyContent: 'center', backgroundColor: bg ?? theme.surfaceAlt }, style]}>
      <Ionicons name={icon} size={size} color={color ?? theme.text} />
      {badge ? <View style={{ position: 'absolute', top: 4, right: 4, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: theme.danger, alignItems: 'center', justifyContent: 'center' }}><Txt size={9} weight="b" color="#fff" align="center">{badge > 9 ? '9+' : badge}</Txt></View> : null}
    </TouchableOpacity>
  );
}

export function Input({ label, value, onChangeText, placeholder, icon, keyboardType = 'default', multiline, lines = 3, secure, error, suffix, editable = true, autoCapitalize = 'sentences', hint }: {
  label?: string; value: string; onChangeText: (v: string) => void; placeholder?: string; icon?: IconName;
  keyboardType?: 'default' | 'numeric' | 'decimal-pad' | 'phone-pad' | 'email-address'; multiline?: boolean; lines?: number;
  secure?: boolean; error?: string; suffix?: React.ReactNode; editable?: boolean; autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters'; hint?: string;
}) {
  const { theme, isRTL } = useApp();
  const [hidden, setHidden] = useState(true);
  const isSecure = secure && hidden;
  return (
    <View style={{ marginBottom: R.md }}>
      {label ? <Txt size={12} weight="s" color={theme.muted} style={{ marginBottom: 7 }}>{label}</Txt> : null}
      <View style={[{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: multiline ? 'flex-start' : 'center', backgroundColor: theme.surfaceAlt, borderWidth: 1, borderColor: error ? theme.danger : theme.border, borderRadius: 13, minHeight: multiline ? lines * 26 + 24 : 48, paddingHorizontal: 12 }]}>
        {icon ? <Ionicons name={icon} size={18} color={theme.faint} style={{ marginEnd: 9, marginTop: multiline ? 13 : 0 }} /> : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={theme.faint}
          keyboardType={keyboardType}
          multiline={multiline}
          numberOfLines={multiline ? lines : 1}
          secureTextEntry={isSecure}
          editable={editable}
          autoCapitalize={autoCapitalize}
          style={{ flex: 1, fontFamily: F.medium, fontSize: 14, color: theme.text, textAlign: isRTL ? 'right' : 'left', writingDirection: isRTL ? 'rtl' : 'ltr', paddingVertical: multiline ? 10 : 0, minHeight: multiline ? lines * 24 : 46 }}
        />
        {secure ? (
          <TouchableOpacity onPress={() => setHidden((v) => !v)} style={{ paddingStart: 8, paddingTop: multiline ? 12 : 0 }}>
            <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={19} color={theme.faint} />
          </TouchableOpacity>
        ) : suffix}
      </View>
      {hint ? <Txt size={11} color={theme.faint} style={{ marginTop: 5 }}>{hint}</Txt> : null}
      {error ? <Txt size={11} color={theme.danger} style={{ marginTop: 5 }}>{error}</Txt> : null}
    </View>
  );
}

export type SelectOption = { value: string | number; label: string; icon?: IconName; color?: string };

export function Select({ label, value, options, onChange, placeholder, icon }: {
  label?: string; value: string | number | null; options: SelectOption[]; onChange: (v: any) => void; placeholder?: string; icon?: IconName;
}) {
  const { theme, isRTL, s } = useApp();
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);
  return (
    <>
      <View style={{ marginBottom: R.md }}>
        {label ? <Txt size={12} weight="s" color={theme.muted} style={{ marginBottom: 7 }}>{label}</Txt> : null}
        <TouchableOpacity activeOpacity={0.8} onPress={() => { haptic('light'); setOpen(true); }} style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', minHeight: 48, backgroundColor: theme.surfaceAlt, borderWidth: 1, borderColor: theme.border, borderRadius: 13, paddingHorizontal: 12 }}>
          {icon ? <Ionicons name={icon} size={18} color={theme.faint} style={{ marginEnd: 9 }} /> : null}
          <Txt size={14} weight="m" color={selected ? theme.text : theme.faint} style={{ flex: 1 }}>{selected?.label ?? placeholder ?? s('اختر...', 'Select...')}</Txt>
          <Ionicons name="chevron-down-outline" size={17} color={theme.faint} />
        </TouchableOpacity>
      </View>
      <Sheet visible={open} onClose={() => setOpen(false)} title={label ?? s('اختر', 'Choose')}>
        {options.map((o) => (
          <PressableScale key={String(o.value)} onPress={() => { onChange(o.value); setOpen(false); haptic('light'); }}>
            <Row justifyContent="space-between" style={{ paddingVertical: 13, paddingHorizontal: 4, borderBottomWidth: 1, borderBottomColor: theme.divider }}>
              <Row gap={10}>
                {o.icon ? <Ionicons name={o.icon} size={19} color={o.color ?? theme.primary} /> : null}
                <Txt size={14} weight={o.value === value ? 'b' : 'm'} color={o.value === value ? theme.primary : theme.text}>{o.label}</Txt>
              </Row>
              {o.value === value ? <Ionicons name="checkmark-circle" size={20} color={theme.primary} /> : null}
            </Row>
          </PressableScale>
        ))}
      </Sheet>
    </>
  );
}

export function Segmented({ options, value, onChange, compact = false }: {
  options: Array<{ value: string; label: string; icon?: IconName }>; value: string; onChange: (v: string) => void; compact?: boolean;
}) {
  const { theme, isRTL } = useApp();
  return (
    <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', backgroundColor: theme.surfaceAlt, borderRadius: 13, padding: 4, borderWidth: 1, borderColor: theme.border }}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <PressableScale key={o.value} onPress={() => { haptic('light'); onChange(o.value); }} containerStyle={{ flex: 1, minWidth: 0 }} style={{ minWidth: 0 }}>
            <View style={{ minHeight: compact ? 34 : 38, borderRadius: 10, alignItems: 'center', justifyContent: 'center', flexDirection: 'row', gap: 4, paddingHorizontal: 2, backgroundColor: active ? theme.surface : 'transparent', ...(active ? cardShadow(theme.dark, 1) : {}) }}>
              {o.icon ? <Ionicons name={o.icon} size={13} color={active ? theme.primary : theme.muted} /> : null}
              <Txt size={compact ? 10 : 11} weight={active ? 'b' : 'm'} color={active ? theme.primary : theme.muted} align="center" line={1}>{o.label}</Txt>
            </View>
          </PressableScale>
        );
      })}
    </View>
  );
}

export function Chip({ label, color, soft, icon, small = false }: { label: string; color: string; soft?: string; icon?: IconName; small?: boolean }) {
  return (
    <Row gap={5} style={{ alignSelf: 'flex-start', paddingHorizontal: small ? 8 : 10, paddingVertical: small ? 4 : 6, borderRadius: 9, backgroundColor: soft ?? `${color}1A` }}>
      {icon ? <Ionicons name={icon} size={small ? 11 : 13} color={color} /> : null}
      <Txt size={small ? 10 : 11} weight="b" color={color}>{label}</Txt>
    </Row>
  );
}

export function Divider({ vertical = false, space = 12 }: { vertical?: boolean; space?: number }) {
  const { theme } = useApp();
  return <View style={vertical ? { width: 1, alignSelf: 'stretch', backgroundColor: theme.divider, marginHorizontal: space } : { height: 1, backgroundColor: theme.divider, marginVertical: space }} />;
}

export function SectionHeader({ title, action, onAction, icon }: { title: string; action?: string; onAction?: () => void; icon?: IconName }) {
  const { theme } = useApp();
  return (
    <Row justifyContent="space-between" style={{ marginBottom: 12, marginTop: 4 }}>
      <Row gap={8}>
        {icon ? <Ionicons name={icon} size={17} color={theme.primary} /> : null}
        <Txt size={16} weight="b">{title}</Txt>
      </Row>
      {action && onAction ? (
        <TouchableOpacity onPress={onAction} hitSlop={8}>
          <Txt size={12} weight="b" color={theme.primary}>{action}</Txt>
        </TouchableOpacity>
      ) : null}
    </Row>
  );
}

export function ScreenHeader({ title, subtitle, onBack, right, gradient = false }: {
  title: string; subtitle?: string; onBack?: () => void; right?: React.ReactNode; gradient?: boolean;
}) {
  const { theme } = useApp();
  const content = (
    <Row justifyContent="space-between" style={{ paddingHorizontal: 18, paddingTop: 8, paddingBottom: 16, minHeight: 66 }}>
      <Row gap={12} style={{ flex: 1 }}>
        {onBack ? <IconBtn icon="arrow-back-outline" onPress={onBack} bg={gradient ? 'rgba(255,255,255,0.16)' : theme.surfaceAlt} color={gradient ? '#fff' : theme.text} /> : null}
        <View style={{ flex: 1 }}>
          <Txt size={19} weight="x" color={gradient ? '#FFFFFF' : theme.text} line={1}>{title}</Txt>
          {subtitle ? <Txt size={11} weight="m" color={gradient ? 'rgba(255,255,255,0.78)' : theme.muted} line={1}>{subtitle}</Txt> : null}
        </View>
      </Row>
      {right ? <Row gap={8}>{right}</Row> : null}
    </Row>
  );
  if (!gradient) {
    return <View style={{ backgroundColor: theme.surface, borderBottomWidth: 1, borderBottomColor: theme.border }}>{content}</View>;
  }
  return <LinearGradient colors={theme.hero} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}>{content}</LinearGradient>;
}

export function StatTile({ icon, label, value, color, soft, onPress }: {
  icon: IconName; label: string; value: string; color: string; soft?: string; onPress?: () => void;
}) {
  const { theme } = useApp();
  return (
    <Card onPress={onPress} padding={13} radius={16} style={{ flex: 1, minWidth: 100 }}>
      <Row justifyContent="space-between" style={{ marginBottom: 10 }}>
        <View style={{ width: 32, height: 32, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: soft ?? `${color}1A` }}>
          <Ionicons name={icon} size={17} color={color} />
        </View>
        {onPress ? <Ionicons name="chevron-forward-outline" size={15} color={theme.faint} /> : null}
      </Row>
      <Txt size={17} weight="x" color={theme.text} line={1}>{value}</Txt>
      <Txt size={10.5} weight="m" color={theme.muted} line={1} style={{ marginTop: 2 }}>{label}</Txt>
    </Card>
  );
}

export function Money({ n, size = 18, color, weight = 'x', decimals = 2, showCurrency = true }: {
  n: number; size?: number; color?: string; weight?: Weight; decimals?: number; showCurrency?: boolean;
}) {
  const { theme, fmtMoney, cur } = useApp();
  return (
    <Txt size={size} weight={weight} color={color ?? theme.text}>
      {fmtMoney(n, decimals)}{showCurrency ? <Txt size={Math.max(10, size * 0.55)} weight="m" color={theme.muted}> {cur}</Txt> : null}
    </Txt>
  );
}

export function ProgressBar({ value, color, height = 7 }: { value: number; color: string; height?: number }) {
  const { theme, isRTL } = useApp();
  return (
    <View style={{ height, borderRadius: height / 2, backgroundColor: theme.surfaceAlt, overflow: 'hidden', alignItems: isRTL ? 'flex-end' : 'flex-start' }}>
      <View style={{ width: `${Math.max(2, Math.min(100, value * 100))}%`, height: '100%', borderRadius: height / 2, backgroundColor: color }} />
    </View>
  );
}

export function Avatar({ label, color, size = 40, radius = 13 }: { label: string; color: string; size?: number; radius?: number }) {
  return (
    <View style={{ width: size, height: size, borderRadius: radius, backgroundColor: `${color}1F`, alignItems: 'center', justifyContent: 'center' }}>
      <Txt size={size * 0.34} weight="b" color={color} align="center">{label}</Txt>
    </View>
  );
}

export function EmptyState({ icon, title, subtitle, actionLabel, onAction }: {
  icon: IconName; title: string; subtitle?: string; actionLabel?: string; onAction?: () => void;
}) {
  const { theme } = useApp();
  return (
    <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 48, paddingHorizontal: 24 }}>
      <View style={{ width: 76, height: 76, borderRadius: 26, backgroundColor: theme.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 16 }}>
        <Ionicons name={icon} size={34} color={theme.primary} />
      </View>
      <Txt size={16} weight="b" align="center">{title}</Txt>
      {subtitle ? <Txt size={12} color={theme.muted} align="center" style={{ marginTop: 6, marginBottom: 16 }}>{subtitle}</Txt> : <View style={{ height: 16 }} />}
      {actionLabel && onAction ? <Btn label={actionLabel} onPress={onAction} icon="add-outline" size="sm" full={false} /> : null}
    </View>
  );
}

export function Skeleton({ width = '100%', height = 14, radius = 8, style }: { width?: DimensionValue; height?: number; radius?: number; style?: StyleProp<ViewStyle> }) {
  const { theme } = useApp();
  const sv = useSharedValue(0.45);
  useEffect(() => { sv.value = withRepeat(withTiming(1, { duration: 900 }), -1, true); }, [sv]);
  const anim = useAnimatedStyle(() => ({ opacity: sv.value }));
  return <Animated.View style={[{ width, height, borderRadius: radius, backgroundColor: theme.surfaceHi }, style, anim]} />;
}

export function LoadingBlock() {
  return (
    <View style={{ padding: 18 }}>
      <Skeleton height={110} radius={20} />
      <View style={{ height: 16 }} />
      <Row gap={10}><Skeleton height={86} radius={16} style={{ flex: 1 }} /><Skeleton height={86} radius={16} style={{ flex: 1 }} /></Row>
      <View style={{ height: 16 }} />
      <Skeleton height={190} radius={20} />
      <View style={{ height: 16 }} />
      <Skeleton height={70} radius={16} />
    </View>
  );
}

export function Sheet({ visible, onClose, title, subtitle, children, footer, maxHeight = '82%' }: {
  visible: boolean; onClose: () => void; title?: string; subtitle?: string; children: React.ReactNode; footer?: React.ReactNode; maxHeight?: number | string;
}) {
  const { theme } = useApp();
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <View style={{ flex: 1, backgroundColor: theme.overlay, justifyContent: 'flex-end', alignItems: 'center' }}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ width: '100%', maxWidth: 580 }}>
          <Animated.View entering={FadeInDown.duration(240)} style={{ backgroundColor: theme.surface, borderTopStartRadius: 26, borderTopEndRadius: 26, borderWidth: 1, borderColor: theme.border, maxHeight: maxHeight as any, paddingBottom: Math.max(insets.bottom, 14) + 6, ...cardShadow(theme.dark, 2) }}>
            <View style={{ width: 42, height: 4, borderRadius: 2, backgroundColor: theme.surfaceHi, alignSelf: 'center', marginTop: 10, marginBottom: 6 }} />
            {title ? (
              <Row justifyContent="space-between" style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: theme.divider }}>
                <View style={{ flex: 1 }}>
                  <Txt size={17} weight="x">{title}</Txt>
                  {subtitle ? <Txt size={11} color={theme.muted} style={{ marginTop: 2 }}>{subtitle}</Txt> : null}
                </View>
                <IconBtn icon="close-outline" onPress={onClose} size={20} />
              </Row>
            ) : null}
            <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 20, paddingBottom: 8 }}>
              {children}
            </ScrollView>
            {footer ? <View style={{ paddingHorizontal: 20, paddingTop: 10 }}>{footer}</View> : null}
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

export function Confirm({ visible, onClose, title, message, confirmLabel, onConfirm, danger = false }: {
  visible: boolean; onClose: () => void; title: string; message: string; confirmLabel: string; onConfirm: () => void; danger?: boolean;
}) {
  const { theme, s } = useApp();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: theme.overlay, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
        <Animated.View entering={FadeInDown.duration(200)} style={{ width: '100%', maxWidth: 420, backgroundColor: theme.surface, borderRadius: 22, padding: 22, borderWidth: 1, borderColor: theme.border, ...cardShadow(theme.dark, 2) }}>
          <View style={{ width: 48, height: 48, borderRadius: 16, backgroundColor: danger ? theme.dangerSoft : theme.primarySoft, alignItems: 'center', justifyContent: 'center', marginBottom: 14 }}>
            <Ionicons name={danger ? 'warning-outline' : 'help-circle-outline'} size={25} color={danger ? theme.danger : theme.primary} />
          </View>
          <Txt size={18} weight="x">{title}</Txt>
          <Txt size={13} color={theme.muted} style={{ marginTop: 8, marginBottom: 20 }}>{message}</Txt>
          <Row gap={10}>
            <Btn label={s('إلغاء', 'Cancel')} variant="secondary" onPress={onClose} style={{ flex: 1 }} />
            <Btn label={confirmLabel} variant={danger ? 'danger' : 'primary'} onPress={() => { onConfirm(); onClose(); }} style={{ flex: 1 }} />
          </Row>
        </Animated.View>
      </View>
    </Modal>
  );
}

export function ToastHost() {
  const { toast, theme, isRTL } = useApp();
  const insets = useSafeAreaInsets();
  if (!toast) return null;
  const color = toast.kind === 'error' ? theme.danger : toast.kind === 'success' ? theme.success : theme.primary;
  const icon: IconName = toast.kind === 'error' ? 'close-circle' : toast.kind === 'success' ? 'checkmark-circle' : 'information-circle';
  return (
    <Animated.View key={toast.id} entering={FadeInDown.duration(220)} exiting={FadeOut.duration(200)} pointerEvents="none" style={{ position: 'absolute', top: insets.top + 10, left: 16, right: 16, zIndex: 999, alignItems: 'center' }}>
      <Row gap={10} style={{ maxWidth: 520, width: '100%', backgroundColor: theme.surface, borderRadius: 15, paddingHorizontal: 14, paddingVertical: 12, borderWidth: 1, borderColor: theme.border, ...cardShadow(theme.dark, 2) }}>
        <Ionicons name={icon} size={22} color={color} />
        <Txt size={12.5} weight="s" style={{ flex: 1, textAlign: isRTL ? 'right' : 'left' }}>{toast.text}</Txt>
      </Row>
    </Animated.View>
  );
}

export function SearchBar({ value, onChange, placeholder, onClear }: { value: string; onChange: (v: string) => void; placeholder: string; onClear?: () => void }) {
  const { theme, isRTL } = useApp();
  return (
    <View style={{ flexDirection: isRTL ? 'row-reverse' : 'row', alignItems: 'center', backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.border, borderRadius: 14, height: 46, paddingHorizontal: 12, ...cardShadow(theme.dark, 1) }}>
      <Ionicons name="search-outline" size={19} color={theme.faint} style={{ marginEnd: 8 }} />
      <TextInput value={value} onChangeText={onChange} placeholder={placeholder} placeholderTextColor={theme.faint} style={{ flex: 1, fontFamily: F.medium, fontSize: 13, color: theme.text, textAlign: isRTL ? 'right' : 'left', writingDirection: isRTL ? 'rtl' : 'ltr', height: 44 }} returnKeyType="search" />
      {value.length > 0 ? <TouchableOpacity onPress={() => { onChange(''); onClear?.(); }}><Ionicons name="close-circle" size={18} color={theme.faint} /></TouchableOpacity> : null}
    </View>
  );
}

export function InfoLine({ icon, label, value, color }: { icon?: IconName; label: string; value: string; color?: string }) {
  const { theme } = useApp();
  return (
    <Row justifyContent="space-between" style={{ paddingVertical: 8 }}>
      <Row gap={8}>
        {icon ? <Ionicons name={icon} size={15} color={theme.faint} /> : null}
        <Txt size={12} color={theme.muted}>{label}</Txt>
      </Row>
      <Txt size={12.5} weight="b" color={color ?? theme.text}>{value}</Txt>
    </Row>
  );
}
