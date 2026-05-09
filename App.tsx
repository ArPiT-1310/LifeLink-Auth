// ============================================================
// App.tsx — Entry Point
//
// INTEGRATION GUIDE:
// When integrating into the main LifeLink project, the team
// needs to:
// 1. Copy the `src/` directory into the main project.
// 2. Wrap the main App with <AuthProvider>.
// 3. Conditionally render <AuthNavigator /> or your own main
//    navigator depending on `isAuthenticated` from useAuth().
// ============================================================

import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from './src/context/AuthContext';
import AuthNavigator from './src/navigation/AuthNavigator';

export default function App() {
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <StatusBar style="light" backgroundColor="transparent" translucent />
        <AuthNavigator />
      </AuthProvider>
    </SafeAreaProvider>
  );
}
