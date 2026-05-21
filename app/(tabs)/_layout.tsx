import React, { useEffect } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import { Redirect, Tabs } from 'expo-router';
import { useAuthStore } from '../../src/stores/auth.store';
import { useSubscription } from '../../src/hooks/useSubscription';
import { useToast } from '../../src/components/Toast';
import { HomeTabIcon, ShopTabIcon, CustomersTabIcon, OrdersTabIcon, MenuTabIcon } from '../../src/components/icons/DashboardIcons';

export default function TabLayout() {
    const { isAuthenticated, user, logoutNotice, clearLogoutNotice } = useAuthStore();
    const { refreshSubscription } = useSubscription();
    const { showToast } = useToast();

    useEffect(() => {
        refreshSubscription(true);

        const subscription = AppState.addEventListener('change', (nextAppState: AppStateStatus) => {
            if (nextAppState === 'active') {
                refreshSubscription(true);
            }
        });

        return () => {
            subscription.remove();
        };
    }, []);

    useEffect(() => {
        if (!logoutNotice) {
            return;
        }

        showToast({
            message: logoutNotice,
            type: 'info',
        });
        clearLogoutNotice();
    }, [clearLogoutNotice, logoutNotice, showToast]);

    if (!isAuthenticated || !user) {
        return <Redirect href="/pre-onboarding" />;
    }

    if (user.emailVerified === false) {
        return (
            <Redirect
                href={{
                    pathname: "/(auth)/verify",
                    params: { email: user.email },
                }}
            />
        );
    }

    if (user.isOnboarded === false) {
        return <Redirect href="/welcome" />;
    }

    return (
            <Tabs
                screenOptions={{
                tabBarActiveTintColor: '#0D96D4',
                tabBarInactiveTintColor: '#A8A29E',
                tabBarHideOnKeyboard: true,
                tabBarStyle: {
                    position: 'absolute',
                    bottom: 20,
                    marginHorizontal: 16,
                    backgroundColor: '#FFFFFF',
                    borderRadius: 100,
                    height: 72,
                    paddingBottom: 15,
                    paddingTop: 12,
                    borderWidth: 1,
                    borderColor: '#F5F5F4',
                    elevation: 8,
                    shadowColor: '#000',
                    shadowOffset: { width: 0, height: 10 },
                    shadowOpacity: 0.1,
                    shadowRadius: 20,
                    overflow: 'hidden',
                },
                tabBarLabelStyle: {
                    fontSize: 12,
                    fontWeight: '500',
                    marginTop: 0,
                },
                headerShown: false,
            }}
        >

            <Tabs.Screen
                name="index"
                options={{
                    title: 'Home',
                    tabBarIcon: ({ color }) => (
                        <HomeTabIcon size={24} color={color} />
                    ),
                }}
            />
            <Tabs.Screen
                name="shop/index"
                options={{
                    title: 'My Shop',
                    tabBarIcon: ({ color }) => (
                        <ShopTabIcon size={24} color={color} />
                    ),
                }}
            />
            <Tabs.Screen
                name="customers/index"
                options={{
                    title: 'Customers',
                    tabBarIcon: ({ color }) => (
                        <CustomersTabIcon size={24} color={color} />
                    ),
                }}
            />
            <Tabs.Screen
                name="orders"
                options={{
                    title: 'Orders',
                    tabBarIcon: ({ color }) => (
                        <OrdersTabIcon size={24} color={color} />
                    ),
                }}
            />
            <Tabs.Screen
                name="customers/new"
                options={{
                    href: null,
                }}
            />
            <Tabs.Screen
                name="customers/[id]"
                options={{
                    href: null,
                }}
            />
            <Tabs.Screen
                name="more"
                options={{
                    title: 'More',
                    tabBarIcon: ({ color }) => (
                        <MenuTabIcon size={24} color={color} />
                    ),
                }}
            />
        </Tabs>
    );
}
