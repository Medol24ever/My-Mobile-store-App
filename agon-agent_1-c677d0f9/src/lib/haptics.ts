import * as Haptics from 'expo-haptics';

export type HapticKind = 'light' | 'medium' | 'success' | 'error' | 'warning';

export function haptic(kind: HapticKind = 'light') {
  try {
    switch (kind) {
      case 'medium':
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        break;
      case 'success':
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
      case 'error':
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        break;
      case 'warning':
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        break;
      default:
        void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  } catch {
    // Haptics are a progressive enhancement; web / unsupported devices no-op.
  }
}
