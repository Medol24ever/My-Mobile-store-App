import React from 'react';
import { ActivityIndicator, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  Cairo_400Regular, Cairo_500Medium, Cairo_600SemiBold, Cairo_700Bold, Cairo_800ExtraBold,
} from '@expo-google-fonts/cairo';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppProvider, useApp } from './src/context/AppContext';
import RootNavigator from './src/navigation/RootNavigator';
import { ToastHost } from './src/components/ui';

function Splash() {
  return (
    <View style={{ flex: 1, backgroundColor: '#0A2A6B', alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 78, height: 78, borderRadius: 24, backgroundColor: 'rgba(255,255,255,0.16)', alignItems: 'center', justifyContent: 'center', marginBottom: 18 }}>
        <View style={{ width: 30, height: 48, borderRadius: 8, borderWidth: 3, borderColor: '#FFFFFF' }}>
          <View style={{ width: 12, height: 2, borderRadius: 1, backgroundColor: '#FFFFFF', alignSelf: 'center', marginTop: 5 }} />
        </View>
      </View>
      <ActivityIndicator color="#FFFFFF" size="small" />
    </View>
  );
}

function AppInner() {
  const { theme, ready } = useApp();
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      {ready ? <RootNavigator /> : <Splash />}
      <ToastHost />
    </View>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    ...Ionicons.font,
    Cairo_400Regular,
    Cairo_500Medium,
    Cairo_600SemiBold,
    Cairo_700Bold,
    Cairo_800ExtraBold,
  });

  if (!fontsLoaded) return <Splash />;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppProvider>
          <AppInner />
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
