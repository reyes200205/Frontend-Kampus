import { usePathname } from "expo-router";
import Head from "expo-router/head";

/**
 * Título de la pestaña del navegador según la pantalla (H-06 de las pruebas de usabilidad, WCAG 2.4.2):
 * "Chats · Kampus". Se decide en un solo lugar a partir de la ruta; la primera que coincide gana.
 */
const Titles: [RegExp, string][] = [
  [/^\/$/, "Descubrir"],
  [/^\/chats$/, "Chats"],
  [/^\/chat\//, "Conversación"],
  [/^\/match\//, "Info del match"],
  [/^\/call\//, "Llamada"],
  [/^\/groups\/form$/, "Grupo"],
  [/^\/groups\//, "Grupo"],
  [/^\/groups$/, "Grupos"],
  [/^\/profile\/edit$/, "Editar perfil"],
  [/^\/profile\/location$/, "Cerca de ti"],
  [/^\/profile\/appearance$/, "Apariencia"],
  [/^\/profile\/chat-style$/, "Estilo del chat"],
  [/^\/profile\/security$/, "Seguridad"],
  [/^\/profile\/blocked$/, "Personas bloqueadas"],
  [/^\/profile\/sessions$/, "Sesiones activas"],
  [/^\/profile\/legal$/, "Privacidad y normas"],
  [/^\/profile$/, "Perfil"],
  [/^\/onboarding$/, "Completa tu perfil"],
  [/^\/auth\/login/, "Iniciar sesión"],
  [/^\/auth\/register/, "Crear cuenta"],
  [/^\/auth\/verify-email/, "Verificar correo"],
  [/^\/auth\/forgot-password/, "Recuperar contraseña"],
  [/^\/auth\/reset-password/, "Nueva contraseña"],
  [/^\/legal\/privacy$/, "Aviso de privacidad"],
  [/^\/legal\/guidelines$/, "Normas de comunidad"],
  [/^\/legal\/accept$/, "Aviso y normas"],
  [/^\/management\/users/, "Usuarios · Gestión"],
  [/^\/management\/reports/, "Reportes · Gestión"],
  [/^\/management\/staff/, "Staff · Gestión"],
  [/^\/management\/account/, "Mi cuenta · Gestión"],
  [/^\/management$/, "Grupos · Gestión"],
  [/^\/management/, "Gestión"],
];

export function screenTitle(pathname: string) {
  const match = Titles.find(([pattern]) => pattern.test(pathname));
  return match ? `${match[1]} · Kampus` : "Kampus";
}

export function ScreenTitle() {
  const pathname = usePathname();
  return (
    <Head>
      <title>{screenTitle(pathname)}</title>
    </Head>
  );
}
