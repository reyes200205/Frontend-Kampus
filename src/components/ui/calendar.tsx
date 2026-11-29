import { SymbolView } from "expo-symbols";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { ThemedText } from "@/components/themed-text";
import { FontFamily, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

export type CalendarProps = {
  value: Date | null;
  onChange: (date: Date) => void;
  minimumDate?: Date;
  maximumDate?: Date;
};

type View_ = "days" | "months" | "years";

const WeekDays = ["L", "M", "M", "J", "V", "S", "D"];
const Months = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const CellSize = 40;

const startOfDay = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate());
const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const monthIndex = (date: Date) => date.getFullYear() * 12 + date.getMonth();

/**
 * Calendario de un mes (lunes a domingo) con flechas para cambiar de mes. Tocar el título cambia a la
 * lista de años y luego de meses, para llegar rápido a fechas lejanas (p. ej. la fecha de nacimiento).
 * Los días fuera de `minimumDate`–`maximumDate` no se pueden elegir.
 */
export function Calendar({ value, onChange, minimumDate, maximumDate }: CalendarProps) {
  const theme = useTheme();
  const today = startOfDay(new Date());
  const min = minimumDate ? startOfDay(minimumDate) : null;
  const max = maximumDate ? startOfDay(maximumDate) : null;
  const initial = value ?? (max && max < today ? max : min && min > today ? min : today);

  const [view, setView] = useState<View_>("days");
  const [month, setMonth] = useState(new Date(initial.getFullYear(), initial.getMonth(), 1));

  const canPrev = !min || monthIndex(month) > monthIndex(min);
  const canNext = !max || monthIndex(month) < monthIndex(max);
  const isDisabled = (date: Date) => (min !== null && date < min) || (max !== null && date > max);

  const title =
    view === "years"
      ? "Elige el año"
      : view === "months"
        ? String(month.getFullYear())
        : month.toLocaleDateString("es-MX", { month: "long", year: "numeric" });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Pressable
          onPress={() => setView(view === "days" ? "years" : "days")}
          accessibilityRole="button"
          accessibilityLabel={`${title}. Cambiar de año`}
          style={({ pressed }) => [styles.title, pressed && { backgroundColor: theme.backgroundSelected }]}
        >
          <ThemedText type="smallBold" style={styles.titleText}>
            {title}
          </ThemedText>
          <SymbolView
            name={
              view === "days"
                ? { ios: "chevron.down", android: "expand_more", web: "expand_more" }
                : { ios: "chevron.up", android: "expand_less", web: "expand_less" }
            }
            size={16}
            tintColor={theme.textSecondary}
          />
        </Pressable>
        {view === "days" && (
          <View style={styles.arrows}>
            <ArrowButton
              direction="prev"
              disabled={!canPrev}
              onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))}
            />
            <ArrowButton
              direction="next"
              disabled={!canNext}
              onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))}
            />
          </View>
        )}
      </View>

      {view === "days" && (
        <>
          <View style={styles.row}>
            {WeekDays.map((day, index) => (
              <ThemedText key={index} type="caption" themeColor="textSecondary" style={styles.weekDay}>
                {day}
              </ThemedText>
            ))}
          </View>
          {weeksOf(month).map((week, row) => (
            <View key={row} style={styles.row}>
              {week.map((date, column) => {
                if (!date) return <View key={column} style={styles.cell} />;
                const selected = value !== null && sameDay(date, value);
                const disabled = isDisabled(date);
                const isToday = sameDay(date, today);
                return (
                  <Pressable
                    key={column}
                    onPress={() => onChange(date)}
                    disabled={disabled}
                    accessibilityRole="button"
                    accessibilityLabel={date.toLocaleDateString("es-MX", { weekday: "long", day: "numeric", month: "long" })}
                    accessibilityState={{ selected, disabled }}
                    style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                      styles.cell,
                      styles.day,
                      isToday && !selected && { borderColor: theme.accent, borderWidth: 1 },
                      (pressed || hovered) && !selected && !disabled && { backgroundColor: theme.backgroundSelected },
                      selected && { backgroundColor: theme.accent },
                    ]}
                  >
                    <ThemedText
                      type="small"
                      style={[
                        selected && { color: theme.onAccent, fontFamily: FontFamily.semibold },
                        disabled && { color: theme.textSecondary, opacity: 0.4 },
                      ]}
                    >
                      {date.getDate()}
                    </ThemedText>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </>
      )}

      {view === "months" && (
        <View style={styles.grid}>
          {Months.map((label, index) => {
            const first = new Date(month.getFullYear(), index, 1);
            const last = new Date(month.getFullYear(), index + 1, 0);
            const disabled = (max !== null && first > max) || (min !== null && last < min);
            const selected = index === month.getMonth();
            return (
              <GridOption
                key={label}
                label={label}
                selected={selected}
                disabled={disabled}
                onPress={() => {
                  setMonth(first);
                  setView("days");
                }}
              />
            );
          })}
        </View>
      )}

      {view === "years" && (
        <ScrollView style={styles.years} contentContainerStyle={styles.grid}>
          {yearsBetween(min, max, today).map((year) => (
            <GridOption
              key={year}
              label={String(year)}
              selected={year === month.getFullYear()}
              onPress={() => {
                setMonth(new Date(year, month.getMonth(), 1));
                setView("months");
              }}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}

function ArrowButton({ direction, disabled, onPress }: { direction: "prev" | "next"; disabled: boolean; onPress: () => void }) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={direction === "prev" ? "Mes anterior" : "Mes siguiente"}
      style={({ pressed }) => [styles.arrow, pressed && { backgroundColor: theme.backgroundSelected }, disabled && styles.faded]}
    >
      <SymbolView
        name={
          direction === "prev"
            ? { ios: "chevron.left", android: "chevron_left", web: "chevron_left" }
            : { ios: "chevron.right", android: "chevron_right", web: "chevron_right" }
        }
        size={20}
        tintColor={theme.text}
      />
    </Pressable>
  );
}

function GridOption({
  label,
  selected,
  disabled = false,
  onPress,
}: {
  label: string;
  selected: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      style={({ pressed }) => [
        styles.gridOption,
        pressed && !selected && { backgroundColor: theme.backgroundSelected },
        selected && { backgroundColor: theme.accent },
        disabled && styles.faded,
      ]}
    >
      <ThemedText type="small" style={selected && { color: theme.onAccent, fontFamily: FontFamily.semibold }}>
        {label}
      </ThemedText>
    </Pressable>
  );
}

/** Semanas del mes (lunes a domingo), con huecos antes del día 1 y después del último. */
function weeksOf(month: Date): (Date | null)[][] {
  const year = month.getFullYear();
  const index = month.getMonth();
  const days = new Date(year, index + 1, 0).getDate();
  // getDay(): domingo = 0; aquí la semana empieza en lunes.
  const offset = (new Date(year, index, 1).getDay() + 6) % 7;
  const cells: (Date | null)[] = [
    ...Array.from({ length: offset }, () => null),
    ...Array.from({ length: days }, (_, i) => new Date(year, index, i + 1)),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, row) => cells.slice(row * 7, row * 7 + 7));
}

/** Años elegibles, del más reciente al más antiguo; sin límites, 100 años hacia atrás y 5 hacia adelante. */
function yearsBetween(min: Date | null, max: Date | null, today: Date): number[] {
  const last = max?.getFullYear() ?? today.getFullYear() + 5;
  const first = min?.getFullYear() ?? today.getFullYear() - 100;
  return Array.from({ length: last - first + 1 }, (_, i) => last - i);
}

const styles = StyleSheet.create({
  container: {
    padding: Spacing.two,
    gap: Spacing.one,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.one,
  },
  title: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one + 2,
    borderRadius: 8,
  },
  titleText: {
    textTransform: "capitalize",
  },
  arrows: {
    flexDirection: "row",
    gap: Spacing.half,
  },
  arrow: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  weekDay: {
    width: CellSize,
    textAlign: "center",
    paddingVertical: Spacing.one,
  },
  cell: {
    width: CellSize,
    height: CellSize,
  },
  day: {
    borderRadius: CellSize / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.one,
  },
  years: {
    maxHeight: CellSize * 6,
  },
  gridOption: {
    width: "31%",
    flexGrow: 1,
    height: CellSize,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  faded: {
    opacity: 0.35,
  },
});
