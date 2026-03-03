import React from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { LanguageProvider } from '../src/contexts/LanguageContext';

export default function RootLayout() {
  return (
    <LanguageProvider>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: {
            backgroundColor: '#1a1a2e',
          },
          headerTintColor: '#fff',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
          contentStyle: {
            backgroundColor: '#0f0f1a',
          },
        }}
      >
        <Stack.Screen 
          name="(tabs)" 
          options={{ headerShown: false }} 
        />
        <Stack.Screen 
          name="site/[id]" 
          options={{ title: 'Détails du site' }} 
        />
        <Stack.Screen 
          name="site/add" 
          options={{ title: 'Ajouter un site' }} 
        />
        <Stack.Screen 
          name="site/edit/[id]" 
          options={{ title: 'Modifier le site' }} 
        />
        <Stack.Screen 
          name="baie/[id]" 
          options={{ title: 'État de la baie' }} 
        />
      </Stack>
    </LanguageProvider>
  );
}
