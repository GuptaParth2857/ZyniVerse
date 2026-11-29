import React, { useRef, useEffect } from 'react';
import { Text, StyleSheet, Animated, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { TabParamList } from './types';
import HomeScreen from '../screens/HomeScreen';
import TournamentsScreen from '../screens/TournamentsScreen';
import SearchScreen from '../screens/SearchScreen';
import ScheduleScreen from '../screens/ScheduleScreen';
import ForumScreen from '../screens/ForumScreen';
import ProfileScreen from '../screens/ProfileScreen';
import FunZoneScreen from '../screens/FunZoneScreen';
import { useTheme } from '../hooks/useTheme';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useTabBarMetrics } from '../hooks/useTabBarHeight';
import { alpha, neon, radius } from '../theme/cinematic';

const Tab = createBottomTabNavigator<TabParamList>();

type TabKey = 'Home' | 'FunZone' | 'Tournaments' | 'Search' | 'Schedule' | 'Forum' | 'Profile';

const TABS: Record<TabKey, { icon: string; active: string; label: string }> = {
  Home: { icon: 'home-outline', active: 'home', label: 'Home' },
  FunZone: { icon: 'game-controller-outline', active: 'game-controller', label: 'Fun' },
  Tournaments: { icon: 'trophy-outline', active: 'trophy', label: 'Arena' },
  Search: { icon: 'compass-outline', active: 'compass', label: 'Discover' },
  Schedule: { icon: 'calendar-outline', active: 'calendar', label: 'Schedule' },
  Forum: { icon: 'chatbubbles-outline', active: 'chatbubbles', label: 'Forum' },
  Profile: { icon: 'person-outline', active: 'person', label: 'Profile' },
};

/** One shared accent per tab so the glow has its own colour identity. */
const TAB_TINT: Record<TabKey, string> = {
  Home: neon.cyan,
  FunZone: neon.magenta,
  Tournaments: neon.amber,
  Search: neon.violet,
  Schedule: neon.blue,
  Forum: neon.green,
  Profile: neon.indigo,
};

function AnimatedTabIcon({
  name,
  focused,
  tint,
  inactiveColor,
}: {
  name: string;
  focused: boolean;
  tint: string;
  inactiveColor: string;
}) {
  const reducedMotion = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const lift = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;
  const meta = TABS[name as TabKey] || { icon: 'ellipse-outline', active: 'ellipse', label: name };

  useEffect(() => {
    if (reducedMotion) {
      scale.setValue(focused ? 1.08 : 1);
      lift.setValue(0);
      glow.setValue(focused ? 1 : 0);
      return;
    }
    const to = (value: Animated.Value, target: number, spring = true) =>
      spring
        ? Animated.spring(value, { toValue: target, useNativeDriver: true, tension: 110, friction: 7 }).start()
        : Animated.timing(value, { toValue: target, duration: 180, useNativeDriver: true }).start();
    to(scale, focused ? 1.12 : 1);
    to(lift, focused ? -3 : 0);
    to(glow, focused ? 1 : 0, false);
  }, [focused, glow, lift, reducedMotion, scale]);

  return (
    <View style={styles.iconStage}>
      {focused ? (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.activeHalo,
            { backgroundColor: alpha(tint, 0.16), opacity: glow },
          ]}
        />
      ) : null}
      <Animated.View style={{ transform: [{ scale }, { translateY: lift }] }}>
        <Ionicons
          name={(focused ? meta.active : meta.icon) as any}
          size={20}
          color={focused ? tint : inactiveColor}
          style={focused ? { textShadowColor: alpha(tint, 0.6), textShadowRadius: 8 } : undefined}
        />
      </Animated.View>
    </View>
  );
}

export default function TabNavigator() {
  const { colors, isLaunch, isChristmas } = useTheme();
  const { compact: compactTabs, bottomInset, tabBarHeight } = useTabBarMetrics();
  const primaryAccent = isLaunch ? neon.cyan : isChristmas ? neon.blue : colors.primary || neon.violet;

  return (
    <Tab.Navigator
      screenOptions={({ route }) => {
        const key = route.name as TabKey;
        const tint = TAB_TINT[key] || primaryAccent;
        return {
          tabBarIcon: ({ focused }) => (
            <AnimatedTabIcon
              name={key}
              focused={focused}
              tint={tint}
              inactiveColor={colors.textDim}
            />
          ),
          tabBarLabel: ({ focused }) => (
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.82}
              style={[
                styles.tabLabel,
                compactTabs && styles.tabLabelCompact,
                { color: focused ? tint : colors.textDim },
                focused && styles.tabLabelActive,
              ]}
            >
              {TABS[key]?.label || route.name}
            </Text>
          ),
          tabBarHideOnKeyboard: true,
          headerShown: false,
          tabBarStyle: [
            styles.tabBar,
            {
              backgroundColor: alpha(colors.surface, 0.94),
              borderTopColor: alpha(tint, 0.14),
              height: tabBarHeight,
              paddingBottom: bottomInset,
            },
          ],
          tabBarItemStyle: [styles.tabBarItem, compactTabs && styles.tabBarItemCompact],
        };
      }}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="FunZone" component={FunZoneScreen} />
      <Tab.Screen name="Tournaments" component={TournamentsScreen} />
      <Tab.Screen name="Search" component={SearchScreen} />
      <Tab.Screen name="Schedule" component={ScheduleScreen} />
      <Tab.Screen name="Forum" component={ForumScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingTop: 6,
    elevation: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -6 },
    shadowOpacity: 0.5,
    shadowRadius: 18,
  },
  tabBarItem: {
    paddingVertical: 2,
    minWidth: 0,
  },
  tabBarItemCompact: {
    paddingHorizontal: 0,
    paddingVertical: 1,
  },
  iconStage: {
    width: 38,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeHalo: {
    position: 'absolute',
    width: 36,
    height: 28,
    borderRadius: radius.card,
  },
  tabLabel: {
    fontSize: 9.5,
    fontWeight: '600',
    marginTop: 2,
    textAlign: 'center',
  },
  tabLabelCompact: { fontSize: 8.5 },
  tabLabelActive: { fontWeight: '800' },
});
