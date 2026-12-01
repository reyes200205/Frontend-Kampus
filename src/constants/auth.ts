export const MinPasswordLength = 8;

/**
 * Reglas de la contraseña, las mismas de `Password::defaults()` del backend (RNF-02): se muestran bajo el
 * campo y se revisan antes de enviar, para que el registro no falle sin avisar (H-01).
 */
export const PasswordRules: { key: string; label: string; test: (password: string) => boolean }[] = [
  { key: "length", label: `Mínimo ${MinPasswordLength} caracteres`, test: (p) => p.length >= MinPasswordLength },
  { key: "case", label: "Una mayúscula y una minúscula", test: (p) => /[a-zñáéíóú]/.test(p) && /[A-ZÑÁÉÍÓÚ]/.test(p) },
  { key: "number", label: "Al menos un número", test: (p) => /\d/.test(p) },
];

/** Primera regla que no se cumple, como mensaje de error; `undefined` si la contraseña es válida. */
export function passwordProblem(password: string) {
  const failed = PasswordRules.find((rule) => !rule.test(password));
  return failed ? `La contraseña necesita: ${failed.label.toLowerCase()}.` : undefined;
}

/** Ejemplo del campo de correo: el dominio de la UTT que acepta la API (H-03). */
export const EmailPlaceholder = "matricula@uttcampus.edu.mx";

/**
 * Solo revisa que el texto tenga forma de correo. Si el dominio es institucional lo decide el
 * backend (tabla `universities`), que responde 422 con el mensaje para el campo `email`.
 */
export function isValidEmail(email: string) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

/**
 * Pone en mayúscula la primera letra de cada palabra mientras se escribe ("diego leonel" →
 * "Diego Leonel"), también después de un guion ("Ana-Luisa"). Las demás letras se dejan como se
 * escribieron, así "McDonald" se conserva. En web `autoCapitalize` no cambia el texto, por eso se hace aquí.
 */
export function capitalizeWords(value: string) {
  return value.replace(/(^|[\s-])(\p{L})/gu, (_, separator: string, letter: string) =>
    separator + letter.toLocaleUpperCase("es-MX"),
  );
}
