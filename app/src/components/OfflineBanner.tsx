import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useNetInfo } from '@react-native-community/netinfo';
import Animated, { FadeInUp, FadeOutUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '@/i18n';
import { radius, shadow, useTheme } from '@/theme';
import { Icon } from './ui/Icon';
import { Txt } from './ui/Text';

/**
 * Losing the connection shouldn't feel like the app broke: say so plainly, say what still works
 * (recipes, plans and cooking mode are all on the phone), and confirm when it's back.
 */
export function OfflineBanner() {
  const net = useNetInfo();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  // null means "not known yet": only a definite "no" counts as offline.
  const offline = net.isConnected === false || net.isInternetReachable === false;
  const wasOffline = useRef(false);
  const [backOnline, setBackOnline] = useState(false);

  useEffect(() => {
    if (offline) {
      wasOffline.current = true;
      return;
    }
    if (!wasOffline.current) return;
    wasOffline.current = false;
    const show = setTimeout(() => setBackOnline(true), 0);
    const hide = setTimeout(() => setBackOnline(false), 2500);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [offline]);

  if (!offline && !backOnline) return null;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, { paddingTop: insets.top + 6, alignItems: 'center' }]}>
      <Animated.View
        key={offline ? 'offline' : 'online'}
        entering={FadeInUp.springify().damping(18)}
        exiting={FadeOutUp.duration(150)}
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        style={[styles.banner, { backgroundColor: offline ? colors.ink : colors.surface, borderColor: colors.border }, shadow(colors, 2)]}
      >
        <Icon name={offline ? 'cloud-offline-outline' : 'cloud-done-outline'} size={18} color={offline ? colors.onInk : colors.accent} />
        <View style={{ flexShrink: 1 }}>
          <Txt variant="subheadStrong" color={offline ? colors.onInk : 'text'}>
            {offline ? t('common.offline.title') : t('common.offline.back')}
          </Txt>
          {offline ? (
            <Txt variant="footnote" color={colors.onInk} style={{ opacity: 0.8 }}>
              {t('common.offline.body')}
            </Txt>
          ) : null}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginHorizontal: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
  },
});
