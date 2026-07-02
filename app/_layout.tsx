import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { migrate } from '@/src/db/index';
import { useAppStore } from '@/src/store/app';
import { trackAppOpen } from '@/src/telemetry';

import { useColorScheme } from '@/components/useColorScheme';

export {
  // Catch any errors thrown by the Layout component.
  ErrorBoundary,
} from 'expo-router';

export const unstable_settings = {
  // Ensure that reloading on `/modal` keeps a back button present.
  initialRouteName: '(tabs)',
};

// Prevent the splash screen from auto-hiding before asset loading is complete.
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [loaded, error] = useFonts({
    SpaceMono: require('../assets/fonts/SpaceMono-Regular.ttf'),
  });

  // Expo Router uses Error Boundaries to catch errors in the navigation tree.
  useEffect(() => {
    if (error) throw error;
  }, [error]);

  useEffect(() => {
    if (loaded) {
      migrate();
      useAppStore.getState().hydrate();
      trackAppOpen();
      SplashScreen.hideAsync();
    }
  }, [loaded]);

  if (!loaded) {
    return null;
  }

  return <RootLayoutNav />;
}

function RootLayoutNav() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const segments = useSegments();
  const hydrated = useAppStore((s) => s.hydrated);
  const profile = useAppStore((s) => s.profile);
  const businesses = useAppStore((s) => s.businesses);

  // Gate the app behind onboarding: no profile -> signup, no business -> business setup.
  useEffect(() => {
    if (!hydrated) return;
    const inSetup = segments[0] === 'onboarding' || segments[0] === 'business' || segments[0] === 'legal';
    if (!profile && !inSetup) {
      router.replace('/onboarding');
    } else if (profile && businesses.length === 0 && segments[0] !== 'business') {
      router.replace('/business/edit?onboarding=1');
    } else if (profile && businesses.length > 0 && segments[0] === 'onboarding') {
      router.replace('/(tabs)');
    }
  }, [hydrated, profile, businesses, segments, router]);

  return (
    <SafeAreaProvider>
      <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="onboarding" options={{ headerShown: false }} />
          <Stack.Screen name="business/edit" options={{ headerShown: false, presentation: 'card' }} />
          <Stack.Screen name="legal" options={{ headerShown: false, presentation: 'card' }} />
          <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
          <Stack.Screen name="invoice/new" options={{ headerShown: false, presentation: 'card' }} />
          <Stack.Screen name="invoice/[id]" options={{ headerShown: false, presentation: 'card' }} />
        </Stack>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
