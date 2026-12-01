import { ScrollViewStyleReset, useServerDocumentContext } from "expo-router/html";
import type { PropsWithChildren } from "react";

/**
 * Documento HTML de la versión web (exportación estática). Va en español para que los lectores de pantalla
 * pronuncien bien el contenido (H-06 de las pruebas de usabilidad, WCAG 3.1.1). El título de cada pantalla
 * lo pone `ScreenTitle` en `_layout.tsx`.
 *
 * En Expo 58 los scripts y estilos de la app llegan en `headNodes` y `bodyNodes`: si no se dibujan, la página
 * sale en blanco (así pasó en app.kodev.online el 30 nov).
 */
export default function Root({ children }: PropsWithChildren) {
  const { htmlAttributes, bodyAttributes, headNodes, bodyNodes } = useServerDocumentContext();

  return (
    <html lang="es" {...htmlAttributes}>
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        {/* Título mientras carga la app; después lo cambia `ScreenTitle` en cada pantalla. */}
        <title>Kampus</title>
        <ScrollViewStyleReset />
        {headNodes}
      </head>
      <body {...bodyAttributes}>
        {children}
        {bodyNodes}
      </body>
    </html>
  );
}
