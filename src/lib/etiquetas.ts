export const TURNO: Record<string, string> = {
  manana: "Mañana", tarde: "Tarde", noche: "Noche", fin_de_semana: "Fin de semana",
};
export const CONTRATO: Record<string, string> = {
  indefinido: "Indefinido", temporada: "Temporada", extra: "Extra / por horas",
};
export const IDIOMA: Record<string, string> = {
  ingles: "Inglés", frances: "Francés", italiano: "Italiano", aleman: "Alemán",
  portugues: "Portugués", chino: "Chino", arabe: "Árabe",
};

export function euros(n: number, unidad: string) {
  const f = new Intl.NumberFormat("es-ES", { maximumFractionDigits: unidad === "hora" ? 2 : 0 }).format(n);
  return unidad === "hora" ? `${f} €/h` : `${f} €`;
}
