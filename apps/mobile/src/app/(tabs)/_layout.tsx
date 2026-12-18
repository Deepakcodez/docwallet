import { LiquidGlassView, ProgressiveBlurView } from '@sbaiahmed1/react-native-blur';
import { Tabs, usePathname } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { C } from '@/theme';

const PILL_WIDTH = 240;
const PILL_HEIGHT = 60;
const TAB_WIDTH = PILL_WIDTH / 3;
const INDICATOR_WIDTH = TAB_WIDTH - 12;
const INDICATOR_HEIGHT = PILL_HEIGHT - 12;

function TabIcon({
  name,
  focused,
}: {
  name: 'home' | 'family' | 'setting';
  focused: boolean;
}) {
  return (
    <Icon name={name} size={22} color={focused ? C.text : C.muted} frame="square" />
  );
}

/** Bottom tab bar: Home, Family and Settings in a floating liquid-glass pill. */
export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const pathname = usePathname();
  const pillBottom = insets.bottom + 10;
  const sidePad = Math.max((width - PILL_WIDTH) / 2, 0);

  const activeIndex = useSharedValue(0);
  const index = pathname === '/family' ? 1 : pathname === '/settings' ? 2 : 0;

  useEffect(() => {
    activeIndex.value = withTiming(index, {
      duration: 240,
      easing: Easing.out(Easing.cubic),
    });
  }, [index, activeIndex]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: activeIndex.value * TAB_WIDTH }],
  }));

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: C.text,
        tabBarInactiveTintColor: C.muted,
        tabBarHideOnKeyboard: true,
        tabBarBackground: () => (
          <View style={styles.background} pointerEvents="none">
            <ProgressiveBlurView
              blurType="regular"
              blurAmount={2}
              direction="blurredBottomClearTop"
              startOffset={0.2}
              style={styles.bottomBlur}
            />
            <View style={[styles.pill, { bottom: pillBottom }]}>
              <LiquidGlassView
                glassType="regular"
                glassTintColor={"#9B9B9B91"}
                glassOpacity={0.6}
                isInteractive={false}
                style={styles.glass}
              />
              <Animated.View style={[styles.indicator, indicatorStyle]} />
            </View>
          </View>
        ),
        tabBarStyle: [
          styles.tabBar,
          {
            height: pillBottom + PILL_HEIGHT + 26,
            paddingHorizontal: sidePad,
            paddingBottom: pillBottom,
            paddingTop: 28,
          },
        ],
        tabBarLabelStyle: styles.tabLabel,
        // Plain Pressable instead of the default PlatformPressable so Android
        // draws no ripple across the glass pill; a soft opacity fade instead.
        tabBarButton: ({ style, href: _href, ...props }) => (
          <Pressable
            {...props}
            android_ripple={undefined}
            style={({ pressed }) => [style, pressed && styles.tabPressed]}
          />
        ),
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Home',
          tabBarIcon: ({ focused }) => <TabIcon name="home" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="family"
        options={{
          title: 'Family',
          tabBarIcon: ({ focused }) => <TabIcon name="family" focused={focused} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Settings',
          tabBarIcon: ({ focused }) => <TabIcon name="setting" focused={focused} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopWidth: 0,
    backgroundColor: 'transparent',
    elevation: 0,
    pointerEvents: 'box-none',
  },
  background: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  bottomBlur: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
  },
  pill: {
    position: 'absolute',
    left: '50%',
    marginLeft: -PILL_WIDTH / 2,
    width: PILL_WIDTH,
    height: PILL_HEIGHT,
    borderRadius: PILL_HEIGHT / 2,
    overflow: 'hidden',
    borderTopWidth: 1,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderColor: "#686868"
  },
  glass: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: PILL_HEIGHT / 2,

  },
  indicator: {
    position: 'absolute',
    top: (PILL_HEIGHT - INDICATOR_HEIGHT) / 2,
    left: (TAB_WIDTH - INDICATOR_WIDTH) / 2,
    width: INDICATOR_WIDTH,
    height: INDICATOR_HEIGHT,
    borderRadius: 40,
    backgroundColor: 'rgba(253, 240, 123, 0.12)',
  },
  tabLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  tabPressed: {
    opacity: 0.55,
  },
});
