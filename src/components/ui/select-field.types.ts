import type { StyleProp, ViewStyle } from "react-native";

export type SelectOption<T extends string | number> = { value: T; label: string };

export type SelectFieldProps<T extends string | number> = {
  /** Etiqueta a la izquierda del selector (p. ej. "Universidad"). */
  label: string;
  options: SelectOption<T>[];
  value: T;
  onChange: (value: T) => void;
  style?: StyleProp<ViewStyle>;
};

/** Texto de la opción elegida; la primera si el valor no está en la lista. */
export function selectedLabel<T extends string | number>(options: SelectOption<T>[], value: T) {
  return (options.find((option) => option.value === value) ?? options[0])?.label ?? "";
}
