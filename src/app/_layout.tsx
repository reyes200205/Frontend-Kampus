import {
  Sora_400Regular,
  Sora_500Medium,
  Sora_600SemiBold,
  Sora_700Bold,
  useFonts,
} from '@expo-google-fonts/sora';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, type Theme } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { IncomingCall } from '@/components/call/incoming-call';
import { ScreenTitle } from '@/components/layout/screen-title';
import { Toaster } from '@/components/ui/toast';
import { ActiveTheme, ActiveThemeMode, Themes } from '@/constants/theme';
// Registra el cierre de sesión cuando la API rechaza el token (401).
import '@/hooks/end-session';
import { loadChatStyle } from '@/hooks/use-chat-style';
import { restoreSession, useSessionRestored } from '@/hooks/use-session';

SplashScreen.preventAutoHideAsync();

// Tema de la navegación (fondos de pantallas y modales) a partir del tema activo.
const palette = Themes[ActiveTheme];
const baseNavigationTheme = ActiveThemeMode === 'dark' ? DarkTheme : DefaultTheme;
const navigationTheme: Theme = {
  ...baseNavigationTheme,
  colors: {
    ...baseNavigationTheme.colors,
    primary: palette.accent,
    background: palette.background,
    card: palette.background,
    text: palette.text,
    border: palette.border,
  },
};

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Sora_400Regular,
    Sora_500Medium,
    Sora_600SemiBold,
    Sora_700Bold,
  });

  const sessionRestored = useSessionRestored();

  // Si había una sesión guardada, se valida con `GET /api/user` antes de decidir a dónde ir: así una
  // recarga no manda al inicio de sesión a quien ya lo había hecho.
  useEffect(() => {
    void restoreSession();
    // Preferencia local; no bloquea el splash (si tarda, el chat arranca con el estilo predeterminado).
    void loadChatStyle();
  }, []);

  // El splash sigue visible hasta que las fuentes y la sesión estén listas.
  const ready = fontsLoaded && sessionRestored;
  useEffect(() => {
    if (ready) SplashScreen.hideAsync();
  }, [ready]);

  if (!ready) return null;

  return (
    // Necesario para los gestos de swipe en Descubrir (react-native-gesture-handler).
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider value={navigationTheme}>
        <StatusBar style={ActiveThemeMode === 'dark' ? 'light' : 'dark'} />
        {/* Título de la pestaña del navegador en cada pantalla (H-06). */}
        <ScreenTitle />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          {/* Panel de gestión del staff (T-44). */}
          <Stack.Screen name="management" />
          <Stack.Screen name="auth/login/index" />
          <Stack.Screen name="auth/verify-email/index" />
          <Stack.Screen name="profile/edit" />
          <Stack.Screen name="profile/location" />
          <Stack.Screen name="profile/appearance" />
          <Stack.Screen name="profile/chat-style" />
          <Stack.Screen name="profile/security" />
          <Stack.Screen name="profile/blocked" />
          {/* Sesiones activas (T-46): cerrar la cuenta en otros dispositivos. */}
          <Stack.Screen name="profile/sessions" />
          <Stack.Screen name="profile/legal" />
          <Stack.Screen name="groups/[groupId]" />
          <Stack.Screen name="groups/form" options={{ presentation: 'fullScreenModal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="chat/[matchId]" />
          {/* Info del match (T-22): perfil, grupos en común, bloquear y reportar. */}
          <Stack.Screen name="match/[matchId]" />
          <Stack.Screen name="call/[matchId]" options={{ gestureEnabled: false, animation: 'fade' }} />
          <Stack.Screen name="onboarding" options={{ gestureEnabled: false }} />
          {/* Aceptar el aviso y las normas (T-23): no se puede volver atrás sin aceptarlos. */}
          <Stack.Screen name="legal/accept" options={{ gestureEnabled: false }} />
          <Stack.Screen name="legal/privacy" options={{ presentation: 'modal' }} />
          <Stack.Screen name="legal/guidelines" options={{ presentation: 'modal' }} />
        </Stack>
        {/* Videollamada entrante (T-20): encima de cualquier pantalla. */}
        <IncomingCall />
        {/* Avisos de `showToast` para toda la app (antes solo se dibujaban en el panel del staff). */}
        <Toaster />
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
