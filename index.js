import React from 'react';
import { registerRootComponent } from 'expo';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import Index from './app/index';

function App() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Index />
    </SafeAreaProvider>
  );
}
registerRootComponent(App);
