import { supabase } from "../lib/supabase";
import type { Reparto } from "../types/prodotto";

type ArchiviaProdottoParametri = {
  nomeProdotto: string;
  reparto: Reparto;
  dataScadenza: string;
  quantitaScaduta: number;
  prezzoUnitario: number;
};

type RegistraScadutoParametri = {
  scadenzaId: number;
  quantitaScaduta: number;
  prezzoUnitario: number;
};

type ProdottoScadutoDatabase = {
  id: number;
  nome_prodotto: string;
  reparto: Reparto;
  data_scadenza: string;
  quantita_scaduta: number;
  prezzo_unitario: number | string;
  valore_totale: number | string;
  registrato_il: string;
};

export type ProdottoScaduto = {
  id: number;
  nomeProdotto: string;
  reparto: Reparto;
  dataScadenza: string;
  quantitaScaduta: number;
  prezzoUnitario: number;
  valoreTotale: number;
  registratoIl: string;
};

/*
 * Legge tutte le righe dell’archivio,
 * ordinate dalla registrazione più recente.
 */
export async function leggiProdottiScaduti(): Promise<
  ProdottoScaduto[]
> {
  const { data, error } = await supabase
    .from("prodotti_scaduti")
    .select(
      `
        id,
        nome_prodotto,
        reparto,
        data_scadenza,
        quantita_scaduta,
        prezzo_unitario,
        valore_totale,
        registrato_il
      `
    )
    .order("registrato_il", {
      ascending: false,
    });

  if (error) {
    console.error(
      "Errore lettura archivio prodotti scaduti:",
      {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code,
      }
    );

    throw new Error(
      `Impossibile caricare l’archivio: ${error.message}`
    );
  }

  const righe =
    (data ?? []) as ProdottoScadutoDatabase[];

  return righe.map((riga) => ({
    id: riga.id,
    nomeProdotto: riga.nome_prodotto,
    reparto: riga.reparto,
    dataScadenza: riga.data_scadenza,
    quantitaScaduta: riga.quantita_scaduta,
    prezzoUnitario: Number(
      riga.prezzo_unitario
    ),
    valoreTotale: Number(
      riga.valore_totale
    ),
    registratoIl: riga.registrato_il,
  }));
}

/*
 * Funzione utilizzabile per inserire manualmente
 * una riga nell’archivio prodotti scaduti.
 */
export async function archiviaProdotto({
  nomeProdotto,
  reparto,
  dataScadenza,
  quantitaScaduta,
  prezzoUnitario,
}: ArchiviaProdottoParametri): Promise<void> {
  const { error } = await supabase
    .from("prodotti_scaduti")
    .insert({
      nome_prodotto: nomeProdotto.trim(),
      reparto,
      data_scadenza: dataScadenza,
      quantita_scaduta: quantitaScaduta,
      prezzo_unitario: prezzoUnitario,
    });

  if (error) {
    console.error(
      "Errore archiviazione prodotto:",
      {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code,
      }
    );

    throw new Error(
      `Impossibile archiviare il prodotto: ${error.message}`
    );
  }
}

/*
 * Registra il prodotto nell’archivio e rimuove
 * contemporaneamente la scadenza attiva.
 *
 * Le due operazioni vengono eseguite dalla funzione
 * SQL registra_prodotto_scaduto.
 */
export async function registraComeScaduto({
  scadenzaId,
  quantitaScaduta,
  prezzoUnitario,
}: RegistraScadutoParametri): Promise<void> {
  if (
    !Number.isInteger(scadenzaId) ||
    scadenzaId <= 0
  ) {
    throw new Error(
      "La scadenza selezionata non è valida."
    );
  }

  if (
    !Number.isInteger(quantitaScaduta) ||
    quantitaScaduta <= 0
  ) {
    throw new Error(
      "La quantità deve essere un numero intero maggiore di zero."
    );
  }

  if (
    !Number.isFinite(prezzoUnitario) ||
    prezzoUnitario < 0
  ) {
    throw new Error(
      "Il prezzo unitario deve essere un numero valido."
    );
  }

  const { error } = await supabase.rpc(
    "registra_prodotto_scaduto",
    {
      p_scadenza_id: scadenzaId,
      p_quantita_scaduta:
        quantitaScaduta,
      p_prezzo_unitario:
        prezzoUnitario,
    }
  );

  if (error) {
    console.error(
      "Errore registrazione prodotto scaduto:",
      {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code,
      }
    );

    throw new Error(
      `Impossibile registrare il prodotto come scaduto: ${error.message}`
    );
  }
}