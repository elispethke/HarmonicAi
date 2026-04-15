import React from 'react';
import { View } from 'react-native';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { darkColors } from '@/theme/colors';

type IoniconName = React.ComponentProps<typeof Ionicons>['name'];

interface TabIconProps {
  name: IoniconName;
  activeName: IoniconName;
  focused: boolean;
  color: string;
}

function TabIcon({ name, activeName, focused, color }: TabIconProps) {
  return (
    <View
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        width: 40,
        height: 32,
        borderRadius: 10,
        backgroundColor: focused ? `${darkColors.primary}20` : 'transparent',
      }}
    >
      <Ionicons
        name={focused ? activeName : name}
        size={22}
        color={color}
        style={
          focused
            ? {
                shadowColor: darkColors.primary,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.6,
                shadowRadius: 6,
              }
            : undefined
        }
      />
    </View>
  );
}

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const bottomPad = Math.max(insets.bottom, 8);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarStyle: {
          backgroundColor: '#1A1050',
          borderTopWidth: 1,
          borderTopColor: `${darkColors.border}`,
          paddingTop: 6,
          paddingBottom: bottomPad,
          height: 56 + bottomPad,
        },
        tabBarActiveTintColor: darkColors.primary,
        tabBarInactiveTintColor: darkColors.textMuted,
        tabBarLabelStyle: {
          fontSize: 10,
          fontWeight: '600',
          letterSpacing: 0.3,
          marginTop: 2,
        },
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: 'Vocal',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon
              name="mic-outline"
              activeName="mic"
              focused={focused}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="link"
        options={{
          title: 'Link',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon
              name="link-outline"
              activeName="link"
              focused={focused}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'History',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon
              name="time-outline"
              activeName="time"
              focused={focused}
              color={color}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ focused, color }) => (
            <TabIcon
              name="person-outline"
              activeName="person"
              focused={focused}
              color={color}
            />
          ),
        }}
      />
    </Tabs>
  );
}
