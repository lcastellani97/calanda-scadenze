export const REPARTI = [
  {
    id: "extradoganali",
    nome: "EXTRADOGANALI",
    nomeBreve: "Extradoganali",
    icona: "📦",
    descrizione:
      "Bevande e prodotti del reparto extradoganale.",
    descrizionePagina:
      "Tieni sotto controllo tutte le scadenze dei prodotti del reparto extradoganale.",
  },
  {
    id: "fresco",
    nome: "FRESCO",
    nomeBreve: "Fresco",
    icona: "❄️",
    descrizione:
      "Prodotti freschi e relative scadenze.",
    descrizionePagina:
      "Controlla le scadenze dei prodotti freschi e registra rapidamente quelli non più vendibili.",
  },
  {
    id: "alimentari",
    nome: "ALIMENTARI",
    nomeBreve: "Alimentari",
    icona: "🥫",
    descrizione:
      "Prodotti alimentari e relative scadenze.",
    descrizionePagina:
      "Controlla le scadenze dei prodotti alimentari e registra rapidamente quelli non più vendibili.",
  },
] as const;

export type Reparto =
  (typeof REPARTI)[number]["id"];

export type ConfigurazioneReparto =
  (typeof REPARTI)[number];

export function repartoValido(
  valore: string
): valore is Reparto {
  return REPARTI.some(
    (reparto) => reparto.id === valore
  );
}

export function trovaReparto(
  id: string
): ConfigurazioneReparto | undefined {
  return REPARTI.find(
    (reparto) => reparto.id === id
  );
}

export function formattaNomeReparto(
  id: string
): string {
  return (
    trovaReparto(id)?.nomeBreve ?? id
  );
}