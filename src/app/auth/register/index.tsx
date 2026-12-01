import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AuthFooter } from "@/components/auth/auth-footer";
import { AuthHeader } from "@/components/auth/auth-header";
import { AuthScreen } from "@/components/auth/auth-screen";
import { CheckEmailCard } from "@/components/auth/check-email-card";
import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { TextField } from "@/components/ui/text-field";
import { capitalizeWords, EmailPlaceholder, isValidEmail, passwordProblem } from "@/constants/auth";
import { PasswordRules } from "@/components/auth/password-rules";
import { Spacing } from "@/constants/theme";
import { ApiError } from "@/services/api";
import { register, resendVerificationEmail } from "@/services/auth";

type FormErrors = Partial<
  Record<"firstName" | "lastName" | "email" | "password" | "terms" | "form", string>
>;

export default function RegisterScreen() {
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);
  const [acceptedGuidelines, setAcceptedGuidelines] = useState(false);
  const [errors, setErrors] = useState<FormErrors>({});
  const [emailSent, setEmailSent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resendNote, setResendNote] = useState<string | undefined>();

  function validate() {
    const next: FormErrors = {};
    if (!firstName.trim()) next.firstName = "Ingresa tu nombre";
    if (!lastName.trim()) next.lastName = "Ingresa tu apellido";
    if (!isValidEmail(email)) next.email = "Ingresa un correo válido";
    // Las mismas reglas que la API (H-01): así no falla el registro sin avisar.
    const problem = passwordProblem(password);
    if (problem) next.password = problem;
    if (!acceptedPrivacy || !acceptedGuidelines)
      next.terms = "Acepta el aviso de privacidad y las normas de comunidad para continuar.";
    return next;
  }

  // DEF-49: el error de un campo se borra en cuanto el usuario lo corrige, no hasta volver a enviar.
  function clearError(field: keyof FormErrors) {
    setErrors((prev) => {
      if (!prev[field]) return prev;
      const { [field]: _removed, ...rest } = prev;
      return rest;
    });
  }

  async function handleRegister() {
    const next = validate();
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setLoading(true);
    try {
      // El backend manda el correo de verificación al crear la cuenta.
      await register({
        name: `${firstName.trim()} ${lastName.trim()}`,
        email,
        password,
        // El formulario no pide confirmar la contraseña; Laravel exige el campo por la regla `confirmed`.
        password_confirmation: password,
        // Las dos casillas ya se validaron arriba; el backend guarda cuándo se aceptaron (T-23).
        accept_privacy: true,
        accept_rules: true,
      });
      setEmailSent(true);
    } catch (e) {
      if (!(e instanceof ApiError)) {
        setErrors({ form: "Ocurrió un error inesperado." });
      } else if (e.status === 422) {
        setErrors({ firstName: e.field("name"), email: e.field("email"), password: e.field("password") });
      } else {
        setErrors({ form: e.message });
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleResend() {
    setResendNote(undefined);
    try {
      // Si se pide otro antes de 60 segundos, la API no manda un correo nuevo: el anterior sigue sirviendo.
      await resendVerificationEmail(email.trim());
      setResendNote("Listo. Si no lo ves en unos minutos, revisa la carpeta de spam.");
    } catch (e) {
      setResendNote(
        e instanceof ApiError && e.status === 429
          ? "Pediste demasiados correos. Espera un minuto e intenta de nuevo."
          : e instanceof ApiError
            ? e.message
            : "Ocurrió un error inesperado.",
      );
    }
  }

  if (emailSent) {
    return (
      <AuthScreen>
        <AuthHeader
          title="Verificar cuenta"
          subtitle="Verifica tu correo electrónico para activar tu cuenta."
        />
        <View style={styles.form}>
          <CheckEmailCard email={email.trim()} onResend={handleResend} />
          {resendNote && (
            <ThemedText type="small" themeColor="textSecondary" accessibilityRole="alert" style={styles.formError}>
              {resendNote}
            </ThemedText>
          )}
        </View>
        <AuthFooter
          question="¿Ya verificaste tu cuenta?"
          linkText="Iniciar sesión"
          href="/auth/login"
        />
      </AuthScreen>
    );
  }

  return (
    <AuthScreen>
      <AuthHeader
        withLogo={false}
        title="Crea tu cuenta"
        subtitle="Únete con tu correo institucional."
      />

      <View style={styles.form}>
        <TextField
          label="Nombre"
          icon={{ ios: "person", android: "person", web: "person" }}
          placeholder="Nombre"
          value={firstName}
          onChangeText={(value) => {
            setFirstName(capitalizeWords(value));
            clearError("firstName");
          }}
          error={errors.firstName}
          autoCapitalize="words"
          autoComplete="given-name"
          textContentType="givenName"
        />
        <TextField
          label="Apellido"
          icon={{ ios: "person", android: "person", web: "person" }}
          placeholder="Apellido"
          value={lastName}
          onChangeText={(value) => {
            setLastName(capitalizeWords(value));
            clearError("lastName");
          }}
          error={errors.lastName}
          autoCapitalize="words"
          autoComplete="family-name"
          textContentType="familyName"
        />

        <TextField
          label="Correo institucional"
          icon={{ ios: "envelope", android: "mail", web: "mail" }}
          placeholder={EmailPlaceholder}
          value={email}
          onChangeText={(value) => {
            setEmail(value);
            clearError("email");
          }}
          hint="Usa el correo de tu universidad: @uttcampus.edu.mx (UTT), @uadec.edu.mx (UAdeC) o @correo.itlalaguna.edu.mx (Tec Laguna)."
          error={errors.email}
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          textContentType="emailAddress"
        />
        <TextField
          label="Contraseña"
          icon={{ ios: "lock", android: "lock", web: "lock" }}
          placeholder="Crea una contraseña"
          value={password}
          onChangeText={(value) => {
            setPassword(value);
            clearError("password");
          }}
          error={errors.password}
          password
          autoComplete="new-password"
          textContentType="newPassword"
        />
        <PasswordRules password={password} showErrors={!!errors.password} />

        <View style={styles.checks}>
          <Checkbox
            label="Acepto el"
            link={{ text: "Aviso de privacidad", href: "/legal/privacy" }}
            value={acceptedPrivacy}
            onValueChange={(value) => {
              setAcceptedPrivacy(value);
              clearError("terms");
            }}
          />
          <Checkbox
            label="Acepto las"
            link={{ text: "Normas de comunidad", href: "/legal/guidelines" }}
            value={acceptedGuidelines}
            onValueChange={(value) => {
              setAcceptedGuidelines(value);
              clearError("terms");
            }}
          />
          {errors.terms && (
            <ThemedText type="caption" themeColor="danger">
              {errors.terms}
            </ThemedText>
          )}
        </View>

        {errors.form && (
          <ThemedText type="small" themeColor="danger" style={styles.formError}>
            {errors.form}
          </ThemedText>
        )}

        <Button
          title="Registrarse"
          onPress={handleRegister}
          loading={loading}
          style={styles.button}
        />
      </View>

      <AuthFooter
        question="¿Ya tienes una cuenta?"
        linkText="Inicia sesión"
        href="/auth/login"
      />
    </AuthScreen>
  );
}

const styles = StyleSheet.create({
  form: {
    flex: 1,
    gap: Spacing.three,
  },
  checks: {
    gap: Spacing.one,
  },
  formError: {
    textAlign: "center",
  },
  button: {
    marginTop: Spacing.two,
  },
});
