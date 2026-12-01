import React from 'react';
import { View } from 'react-native';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useApp } from '../context/AppContext';
import { F } from '../theme';
import type { RootStackParamList } from './types';

import LoginScreen from '../screens/LoginScreen';
import DashboardScreen from '../screens/DashboardScreen';
import WalletsScreen from '../screens/WalletsScreen';
import PosScreen from '../screens/PosScreen';
import InventoryScreen from '../screens/InventoryScreen';
import RepairsScreen from '../screens/RepairsScreen';
import TransactionsScreen from '../screens/TransactionsScreen';
import InvoicesScreen from '../screens/InvoicesScreen';
import InvoiceDetailsScreen from '../screens/InvoiceDetailsScreen';
import ReportsScreen from '../screens/ReportsScreen';
import SettingsScreen from '../screens/SettingsScreen';
import UsersScreen from '../screens/UsersScreen';
import MoreScreen from '../screens/MoreScreen';
import ProductDetailsScreen from '../screens/ProductDetailsScreen';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator<RootStackParamList>();

const TAB_ICONS: Record<string, { active: any; inactive: any }> = {
  Dashboard: { active: 'grid', inactive: 'grid-outline' },
  Wallets: { active: 'wallet', inactive: 'wallet-outline' },
  POS: { active: 'cart', inactive: 'cart-outline' },
  Inventory: { active: 'cube', inactive: 'cube-outline' },
  Repairs: { active: 'build', inactive: 'build-outline' },
};

function MainTabs() {
  const { theme, s } = useApp();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.faint,
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: { fontFamily: F.semi, fontSize: 11, lineHeight: 16, marginTop: 0, marginBottom: 0 },
        tabBarItemStyle: { paddingVertical: 0 },
        tabBarStyle: { backgroundColor: theme.surface, borderTopColor: theme.border, borderTopWidth: 1, height: 82, paddingTop: 4, paddingBottom: 6, elevation: 12, shadowColor: '#000', shadowOpacity: theme.dark ? 0.3 : 0.06, shadowRadius: 10, shadowOffset: { width: 0, height: -3 } },
        tabBarIcon: ({ color, focused, size }) => (
          <View style={{ width: 38, height: 28, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: focused ? theme.primarySoft : 'transparent' }}>
            <Ionicons name={focused ? TAB_ICONS[route.name].active : TAB_ICONS[route.name].inactive} size={size - 1} color={color} />
          </View>
        ),
      })}
    >
      <Tab.Screen name="Dashboard" component={DashboardScreen} options={{ tabBarLabel: s('الرئيسية', 'Home') }} />
      <Tab.Screen name="Wallets" component={WalletsScreen} options={{ tabBarLabel: s('المحافظ', 'Wallets') }} />
      <Tab.Screen name="POS" component={PosScreen} options={{ tabBarLabel: s('المبيعات', 'POS') }} />
      <Tab.Screen name="Inventory" component={InventoryScreen} options={{ tabBarLabel: s('المخزون', 'Inventory') }} />
      <Tab.Screen name="Repairs" component={RepairsScreen} options={{ tabBarLabel: s('الصيانة', 'Repairs') }} />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  const { theme, user, ready } = useApp();
  const base = theme.dark ? DarkTheme : DefaultTheme;
  const navTheme = { ...base, colors: { ...base.colors, primary: theme.primary, background: theme.bg, card: theme.surface, text: theme.text, border: theme.border, notification: theme.danger } };

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: theme.bg } }}>
        {!ready || !user ? (
          <Stack.Screen name="Login" component={LoginScreen} options={{ animation: 'fade' }} />
        ) : (
          <Stack.Group>
            <Stack.Screen name="Main" component={MainTabs} options={{ animation: 'fade' }} />
            <Stack.Screen name="Transactions" component={TransactionsScreen} />
            <Stack.Screen name="Invoices" component={InvoicesScreen} />
            <Stack.Screen name="InvoiceDetails" component={InvoiceDetailsScreen} />
            <Stack.Screen name="Reports" component={ReportsScreen} />
            <Stack.Screen name="Settings" component={SettingsScreen} />
            <Stack.Screen name="Users" component={UsersScreen} />
            <Stack.Screen name="More" component={MoreScreen} />
            <Stack.Screen name="ProductDetails" component={ProductDetailsScreen} />
          </Stack.Group>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
