import { supabase } from "../lib/supabase";
import type { Reparto } from "../types/prodotto";

export type ScadenzaAttiva = {
  id: number;
  prodottoId: number;
  nome: string;
  reparto: Reparto;
  dataScadenza: string;
};

type ProdottoDatabase = {
  id: number;
  nome: string;
  reparto: Reparto;
};

type ScadenzaDatabase = {
  id: number;
  prodotto_id: number;
  data_scadenza: string;
};

export async function leggiScadenzeReparto(
  reparto: Reparto
): Promise<ScadenzaAttiva[]> {
  /*
   * Prima leggiamo i prodotti appartenenti al reparto.
   */
  const {
    data: prodottiData,
    error: prodottiError,
  } = await supabase
    .from("catalogo_prodotti")
    .select("id, nome, reparto")
    .eq("reparto", reparto)
    .order("nome", {
      ascending: true,
    });

  if (prodottiError) {
    console.error("Errore caricamento catalogo:", {
      message: prodottiError.message,
      details: prodottiError.details,
      hint: prodottiError.hint,
      code: prodottiError.code,
    });

    throw new Error(
      `Impossibile caricare il catalogo: ${prodottiError.message}`
    );
  }

  const prodotti =
    (prodottiData ?? []) as ProdottoDatabase[];

  /*
   * Se il reparto non contiene prodotti,
   * non è necessario interrogare la tabella scadenze.
   */
  if (prodotti.length === 0) {
    return [];
  }

  const prodottiPerId = new Map<
    number,
    ProdottoDatabase
  >();

  for (const prodotto of prodotti) {
    prodottiPerId.set(prodotto.id, prodotto);
  }

  const prodottiIds = prodotti.map(
    (prodotto) => prodotto.id
  );

  /*
   * Leggiamo le scadenze collegate ai prodotti
   * appartenenti al reparto selezionato.
   */
  const {
    data: scadenzeData,
    error: scadenzeError,
  } = await supabase
    .from("scadenze")
    .select("id, prodotto_id, data_scadenza")
    .in("prodotto_id", prodottiIds)
    .order("data_scadenza", {
      ascending: true,
    });

  if (scadenzeError) {
    console.error("Errore caricamento scadenze:", {
      message: scadenzeError.message,
      details: scadenzeError.details,
      hint: scadenzeError.hint,
      code: scadenzeError.code,
    });

    throw new Error(
      `Impossibile caricare le scadenze: ${scadenzeError.message}`
    );
  }

  const scadenze =
    (scadenzeData ?? []) as ScadenzaDatabase[];

  return scadenze.flatMap((scadenza) => {
    const prodotto = prodottiPerId.get(
      scadenza.prodotto_id
    );

    if (!prodotto) {
      return [];
    }

    return [
      {
        id: scadenza.id,
        prodottoId: scadenza.prodotto_id,
        nome: prodotto.nome,
        reparto: prodotto.reparto,
        dataScadenza: scadenza.data_scadenza,
      },
    ];
  });
}

export async function aggiungiScadenza(
  prodottoId: number,
  dataScadenza: string
): Promise<void> {
  if (!Number.isInteger(prodottoId)) {
    throw new Error(
      "Il prodotto selezionato non è valido."
    );
  }

  if (!dataScadenza) {
    throw new Error(
      "La data di scadenza è obbligatoria."
    );
  }

  const { error } = await supabase
    .from("scadenze")
    .insert({
      prodotto_id: prodottoId,
      data_scadenza: dataScadenza,
    });

  if (error) {
    console.error("Errore inserimento scadenza:", {
      message: error.message,
      details: error.details,
      hint: error.hint,
      code: error.code,
    });

    throw new Error(
      `Impossibile salvare la scadenza: ${error.message}`
    );
  }
}

export async function eliminaScadenza(
  id: number
): Promise<void> {
  if (!Number.isInteger(id)) {
    throw new Error(
      "La scadenza selezionata non è valida."
    );
  }

  const { error } = await supabase
    .from("scadenze")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Errore eliminazione scadenza:", {
      message: error.message,
      details: error.details,
      hint: error.hint,
      code: error.code,
    });

    throw new Error(
      `Impossibile eliminare la scadenza: ${error.message}`
    );
  }
}