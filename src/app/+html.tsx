import { ScrollViewStyleReset } from "expo-router/html";
import type { PropsWithChildren } from "react";

/**
 * Documento HTML de la versión web (exportación estática). Va en español para que los lectores de pantalla
 * pronuncien bien el contenido (H-06 de las pruebas de usabilidad, WCAG 3.1.1). El título de cada pantalla
 * lo pone `ScreenTitle` en `_layout.tsx`.
 */
export default function Root({ children }: PropsWithChildren) {
  return (
    <html lang="es">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <title>Kampus</title>
        <ScrollViewStyleReset />
      </head>
      <body>{children}</body>
    </html>
  );
}
