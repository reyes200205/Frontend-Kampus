import { Redirect } from 'expo-router';

import AppTabs from '@/components/app-tabs';
import { useChatRealtime } from '@/hooks/use-chat-realtime';
import { useSession } from '@/hooks/use-session';
import { needsLegalAcceptance } from '@/services/account';
import { isStaff } from '@/utils/roles';

export default function TabsLayout() {
  const { isSignedIn, user } = useSession();
  const canChat = isSignedIn && user?.role === 'student' && user.profile_completed && !needsLegalAcceptance(user);

  // Mensajes y matches nuevos aunque no estés en Chats (T-16): alimenta el contador de la pestaña.
  useChatRealtime(canChat ? user.id : null);

  if (!isSignedIn) return <Redirect href="/auth/login" />;

  // El staff no usa las funciones sociales: su inicio es el panel de gestión (T-44).
  if (isStaff(user)) return <Redirect href="/management" />;

  // Aviso de privacidad y normas (T-23): las cuentas anteriores al registro con casillas los aceptan aquí.
  if (needsLegalAcceptance(user)) return <Redirect href="/legal/accept" />;

  // Perfil obligatorio (T-49): hasta terminarlo, el estudiante no entra a las pestañas.
  if (user?.role === "student" && !user.profile_completed) return <Redirect href="/onboarding" />;

  return <AppTabs />;
}
