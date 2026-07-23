import type {
  Reparto,
} from "@/src/config/reparti";

export type { Reparto };

export type CatalogoProdotto = {
  id: number;
  nome: string;
  reparto: Reparto;
  created_at: string;
};

export type Scadenza = {
  id: number;
  prodotto_id: number;
  data_scadenza: string;
  created_at: string;
};

export type ProdottoScaduto = {
  id: number;
  nome_prodotto: string;
  reparto: Reparto;
  data_scadenza: string;
  quantita_scaduta: number;
  prezzo_unitario: number;
  valore_totale: number;
  registrato_il: string;
};