import type { ReportReason } from "@/types/admin";

/** Motivos de reporte (RF-14), en el orden en que se ofrecen. Mismos valores que `ReportReason` del backend. */
export const ReportReasons: { value: ReportReason; label: string; description: string }[] = [
  { value: "acoso", label: "Acoso", description: "Insultos, amenazas o mensajes que no quieres recibir." },
  { value: "perfil_falso", label: "Perfil falso", description: "Se hace pasar por otra persona o no es estudiante." },
  { value: "contenido_inapropiado", label: "Contenido inapropiado", description: "Fotos o mensajes sexuales, violentos u ofensivos." },
  { value: "spam", label: "Spam", description: "Publicidad, ventas o enlaces sospechosos." },
  { value: "otro", label: "Otro", description: "Cuéntanos qué pasó." },
];

export const MaxReportDescriptionLength = 1000;
