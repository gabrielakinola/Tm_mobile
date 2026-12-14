import { useEffect, useState } from 'react';
import { Animated, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Typography } from '@/components/ui/Typography';
import { colors } from '@/theme/tokens';

const VISIBLE_MS = 5000;

export function TransferVerificationBanner({
  code,
  onDismiss,
}: {
  code: string;
  onDismiss: () => void;
}) {
  const insets = useSafeAreaInsets();
  const [translateY] = useState(() => new Animated.Value(-180));
  const [opacity] = useState(() => new Animated.Value(0));

  useEffect(() => {
    let active = true;
    const enter = Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        damping: 18,
        stiffness: 220,
        mass: 0.8,
      }),
      Animated.timing(opacity, { toValue: 1, duration: 180, useNativeDriver: true }),
    ]);
    enter.start();

    const timer = setTimeout(() => {
      Animated.parallel([
        Animated.timing(translateY, {
          toValue: -180,
          duration: 260,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, { toValue: 0, duration: 200, useNativeDriver: true }),
      ]).start(() => {
        if (active) onDismiss();
      });
    }, VISIBLE_MS);

    return () => {
      active = false;
      clearTimeout(timer);
      enter.stop();
    };
  }, [code, onDismiss, opacity, translateY]);

  return (
    <View pointerEvents="none" style={styles.overlay}>
      <Animated.View
        accessibilityRole="alert"
        style={[
          styles.banner,
          {
            marginTop: insets.top + 6,
            opacity,
            transform: [{ translateY }],
          },
        ]}
      >
        <View style={styles.icon}>
          <Typography style={styles.iconMark}>t</Typography>
        </View>
        <View style={styles.copy}>
          <View style={styles.titleRow}>
            <Typography style={styles.title}>Ticketmaster</Typography>
            <Typography style={styles.time}>now</Typography>
          </View>
          <Typography style={styles.body}>
            Your verification code is {code}. Don&apos;t share this code with anyone.
          </Typography>
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    zIndex: 1000,
    elevation: 1000,
    justifyContent: 'flex-start',
  },
  banner: {
    marginHorizontal: 8,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 22,
    backgroundColor: 'rgba(44, 44, 46, 0.96)',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.35,
    shadowRadius: 18,
  },
  icon: {
    width: 40,
    height: 40,
    borderRadius: 9,
    backgroundColor: colors.pulse[500],
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconMark: {
    color: colors.white,
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '700',
    marginTop: -2,
  },
  copy: {
    flex: 1,
    gap: 2,
    paddingTop: 1,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  title: {
    color: colors.white,
    fontSize: 15,
    lineHeight: 18,
    fontWeight: '700',
  },
  time: {
    color: '#A1A1A6',
    fontSize: 13,
    lineHeight: 16,
    fontWeight: '400',
  },
  body: {
    color: colors.white,
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '400',
  },
});
