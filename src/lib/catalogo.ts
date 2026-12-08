// Valores cerrados que la IA puede devolver. Deben coincidir con los slugs
// sembrados en supabase/migrations/*_esquema_inicial.sql.
export const PUESTOS = [
  "camarero", "jefe-sala", "maitre", "sumiller", "runner", "hostess",
  "bartender", "barista", "camarero-barra", "jefe-cocina", "segundo-cocina",
  "jefe-partida", "cocinero", "ayudante-cocina", "pastelero", "pizzero",
  "parrillero", "sushiman", "friegaplatos", "limpieza",
] as const;

export const ESPECIALIDADES = [
  "mediterranea", "tradicional", "tapas", "alta-cocina", "japonesa", "italiana",
  "asiatica", "latinoamericana", "asador", "arroces", "marisqueria", "pasteleria",
  "cocteleria", "cafe-especialidad", "vegana", "colectividades", "catering",
] as const;

export const ZONAS = [
  "centro", "arganzuela", "retiro", "salamanca", "chamartin", "tetuan", "chamberi",
  "fuencarral", "moncloa", "latina", "carabanchel", "usera", "puente-vallecas",
  "moratalaz", "ciudad-lineal", "hortaleza", "villaverde", "villa-vallecas",
  "vicalvaro", "san-blas", "barajas",
] as const;

export const TURNOS = ["manana", "tarde", "noche", "fin_de_semana"] as const;
export const CONTRATOS = ["indefinido", "temporada", "extra"] as const;
export const IDIOMAS = ["ingles", "frances", "italiano", "aleman", "portugues", "chino", "arabe"] as const;
