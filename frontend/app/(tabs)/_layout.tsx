import React from 'react';
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../../src/contexts/LanguageContext';

export default function TabsLayout() {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        tabBarPosition: 'top',
        tabBarLabelPosition: 'below-icon',
        tabBarActiveTintColor: '#8b5cf6',
        tabBarInactiveTintColor: '#9ca3af',
        tabBarStyle: {
          backgroundColor: '#1a1a2e',
          borderBottomColor: '#2d2d4a',
          borderBottomWidth: 1,
          borderTopWidth: 0,
          height: 64 + insets.top,
          paddingTop: insets.top + 6,
          paddingBottom: 6,
          elevation: 0,
          shadowOpacity: 0,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
          marginTop: 2,
        },
        tabBarIconStyle: {
          marginBottom: 0,
        },
        tabBarItemStyle: {
          paddingVertical: 2,
        },
        headerStyle: {
          backgroundColor: '#1a1a2e',
        },
        headerTintColor: '#fff',
        headerTitleStyle: {
          fontWeight: 'bold',
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: t('home'),
          tabBarIcon: ({ color }) => (
            <Ionicons name="home-outline" size={22} color={color} />
          ),
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="sites"
        options={{
          title: 'Sites',
          tabBarIcon: ({ color }) => (
            <Ionicons name="business-outline" size={22} color={color} />
          ),
          headerShown: false,
        }}
      />
      <Tabs.Screen
        name="baies"
        options={{
          title: t('bayStatus'),
          tabBarIcon: ({ color }) => (
            <Ionicons name="server-outline" size={22} color={color} />
          ),
          headerShown: false,
        }}
      />
    </Tabs>
  );
}
