import { Geist_400Regular } from '@expo-google-fonts/geist/400Regular';
import { Geist_500Medium } from '@expo-google-fonts/geist/500Medium';
import { Geist_600SemiBold } from '@expo-google-fonts/geist/600SemiBold';
import { InstrumentSerif_400Regular } from '@expo-google-fonts/instrument-serif/400Regular';
import { InstrumentSerif_400Regular_Italic } from '@expo-google-fonts/instrument-serif/400Regular_Italic';
import { useFonts } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { View } from 'react-native';

import { RestBar } from '@/components/Timers';
import { useAuth } from '@/lib/store';
import { fonts, useColors, useIsDark } from '@/theme';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const dark = useIsDark();
  const c = useColors();
  const { status, user } = useAuth();
  const [fontsLoaded, fontError] = useFonts({
    [fonts.regular]: Geist_400Regular,
    [fonts.medium]: Geist_500Medium,
    [fonts.semibold]: Geist_600SemiBold,
    [fonts.display]: InstrumentSerif_400Regular,
    [fonts.displayItalic]: InstrumentSerif_400Regular_Italic,
  });

  // Until we know whether someone is signed in, the splash screen stays up.
  const ready = (fontsLoaded || !!fontError) && (status !== 'loading' || !!user);
  useEffect(() => {
    if (ready) SplashScreen.hide();
  }, [ready]);
  if (!ready) return null;

  const base = dark ? DarkTheme : DefaultTheme;
  const theme = {
    ...base,
    colors: {
      ...base.colors,
      primary: c.accent,
      background: c.background,
      card: c.background,
      text: c.foreground,
      border: c.line,
      notification: c.accent,
    },
  };

  return (
    <ThemeProvider value={theme}>
      <View style={{ flex: 1, backgroundColor: c.background }}>
        <Stack
          screenOptions={{
            headerShadowVisible: false,
            headerBackButtonDisplayMode: 'minimal',
            headerTitleStyle: { fontFamily: fonts.semibold },
          }}>
          <Stack.Protected guard={!!user}>
            <Stack.Screen name="(tabs)" options={{ headerShown: false, title: 'Gym Tracker' }} />
            <Stack.Screen name="workouts/[id]" options={{ title: 'Workout' }} />
            <Stack.Screen name="cart" options={{ title: 'Cart' }} />
            <Stack.Screen name="bookings" options={{ title: 'My bookings' }} />
            <Stack.Screen name="photos" options={{ title: 'Photos' }} />
            <Stack.Screen name="admin" options={{ title: 'Admin' }} />
          </Stack.Protected>
          <Stack.Protected guard={!user}>
            <Stack.Screen name="sign-in" options={{ headerShown: false, title: 'Sign in' }} />
          </Stack.Protected>
        </Stack>
        {user && <RestBar />}
        <StatusBar style="auto" />
      </View>
    </ThemeProvider>
  );
}
