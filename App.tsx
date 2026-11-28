import React, { useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ClinicalProvider } from './src/context/ClinicalContext';
import { RootNavigator } from './src/navigation/RootNavigator';
import { configureNotificationHandler } from './src/services/notifications';

configureNotificationHandler();

export default function App() {
  useEffect(() => {
    configureNotificationHandler();
  }, []);

  return (
    <SafeAreaProvider>
      <ClinicalProvider>
        <StatusBar style="light" />
        <RootNavigator />
      </ClinicalProvider>
    </SafeAreaProvider>
  );
}
