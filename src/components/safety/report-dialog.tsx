import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog } from "@/components/ui/dialog";
import { TextField } from "@/components/ui/text-field";
import { MaxReportDescriptionLength, ReportReasons } from "@/constants/reports";
import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { ApiError } from "@/services/api";
import { reportUser } from "@/services/safety";
import type { ReportReason } from "@/types/admin";

export type ReportDialogProps = {
  visible: boolean;
  /** Persona reportada. */
  user: { id: number; name: string };
  /** Conversación que sirve de evidencia. */
  matchId?: number;
  onClose: () => void;
  /** El reporte se mandó; `blocked` dice si también se bloqueó. */
  onReported: (result: { blocked: boolean; message: string }) => void;
};

/**
 * Reportar a un estudiante (T-22, RF-14): motivo, detalle y, como en WhatsApp, "Bloquear también" marcado.
 * El reporte lo revisa el moderador de la universidad de la persona reportada.
 */
export function ReportDialog(props: ReportDialogProps) {
  // Se monta de nuevo cada vez que se abre, así el formulario empieza vacío.
  return props.visible ? <ReportForm {...props} /> : null;
}

function ReportForm({ user, matchId, onClose, onReported }: ReportDialogProps) {
  const theme = useTheme();
  const firstName = user.name.split(" ")[0];
  const [reason, setReason] = useState<ReportReason | null>(null);
  const [description, setDescription] = useState("");
  const [block, setBlock] = useState(true);
  const [errors, setErrors] = useState<{ reason?: string; description?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);

  async function submit() {
    const next: typeof errors = {};
    if (!reason) next.reason = "Elige qué pasó.";
    if (reason === "otro" && !description.trim()) next.description = "Cuéntanos qué pasó.";
    setErrors(next);
    if (Object.keys(next).length > 0 || !reason) return;

    setSaving(true);
    try {
      const res = await reportUser({
        user_id: user.id,
        reason,
        description: description.trim() || undefined,
        match_id: matchId,
        block,
      });
      onReported({ blocked: res.data.blocked, message: res.message });
    } catch (e) {
      if (e instanceof ApiError && e.status === 422) {
        setErrors({
          reason: e.field("reason"),
          description: e.field("description"),
          form: e.field("user_id") ?? e.field("match_id") ?? (Object.keys(e.fieldErrors).length === 0 ? e.message : undefined),
        });
      } else {
        // 409: ya hay un reporte suyo en revisión; el mensaje de la API lo explica.
        setErrors({ form: e instanceof ApiError ? e.message : "No se pudo mandar el reporte. Intenta de nuevo." });
      }
      setSaving(false);
    }
  }

  return (
    <Dialog
      visible
      title={`Reportar a ${firstName}`}
      description="El equipo de moderación lo revisa. No le avisamos a quien reportas."
      onClose={onClose}
      busy={saving}
      maxWidth={520}
      footer={
        <>
          <Button title="Cancelar" variant="ghost" size="small" onPress={onClose} disabled={saving} />
          <Button title="Reportar" size="small" onPress={submit} loading={saving} />
        </>
      }
    >
      <View style={styles.reasons} accessibilityRole="radiogroup" accessibilityLabel="Motivo del reporte">
        {ReportReasons.map((option) => {
          const selected = reason === option.value;
          return (
            <Pressable
              key={option.value}
              onPress={() => setReason(option.value)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={({ pressed }) => [
                styles.reason,
                {
                  borderColor: selected ? theme.accent : theme.border,
                  backgroundColor: pressed ? theme.backgroundSelected : theme.backgroundElement,
                },
              ]}
            >
              <View style={styles.reasonText}>
                <ThemedText type="smallBold">{option.label}</ThemedText>
                <ThemedText type="caption" themeColor="textSecondary">
                  {option.description}
                </ThemedText>
              </View>
              <SymbolView
                name={
                  selected
                    ? { ios: "largecircle.fill.circle", android: "radio_button_checked", web: "radio_button_checked" }
                    : { ios: "circle", android: "radio_button_unchecked", web: "radio_button_unchecked" }
                }
                size={20}
                tintColor={selected ? theme.accent : theme.placeholder}
              />
            </Pressable>
          );
        })}
        {errors.reason && (
          <ThemedText type="caption" themeColor="danger">
            {errors.reason}
          </ThemedText>
        )}
      </View>

      <TextField
        label={reason === "otro" ? "¿Qué pasó?" : "¿Qué pasó? (opcional)"}
        placeholder="Describe lo que pasó para que el moderador lo entienda."
        value={description}
        onChangeText={setDescription}
        maxLength={MaxReportDescriptionLength}
        multiline
        error={errors.description}
      />

      <Checkbox label={`Bloquear también a ${firstName}`} value={block} onValueChange={setBlock} />

      {errors.form && (
        <ThemedText type="small" themeColor="danger">
          {errors.form}
        </ThemedText>
      )}
    </Dialog>
  );
}

const styles = StyleSheet.create({
  reasons: {
    gap: Spacing.two,
  },
  reason: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.three,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    borderRadius: Radius.medium,
    borderWidth: 1,
  },
  reasonText: {
    flex: 1,
    gap: Spacing.half,
  },
});
