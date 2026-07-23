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

type ModificaScadenzaParametri = {
  scadenzaId: number;
  prodottoId: number;
  reparto: Reparto;
  nomeProdotto: string;
  dataScadenza: string;
};

function validaDataScadenza(
  dataScadenza: string
): void {
  if (!dataScadenza) {
    throw new Error(
      "La data di scadenza è obbligatoria."
    );
  }

  const formatoData =
    /^\d{4}-\d{2}-\d{2}$/;

  if (!formatoData.test(dataScadenza)) {
    throw new Error(
      "La data di scadenza non è valida."
    );
  }
}

export async function leggiScadenzeReparto(
  reparto: Reparto
): Promise<ScadenzaAttiva[]> {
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
    console.error(
      "Errore caricamento catalogo:",
      {
        message: prodottiError.message,
        details: prodottiError.details,
        hint: prodottiError.hint,
        code: prodottiError.code,
      }
    );

    throw new Error(
      `Impossibile caricare il catalogo: ${prodottiError.message}`
    );
  }

  const prodotti =
    (prodottiData ??
      []) as ProdottoDatabase[];

  if (prodotti.length === 0) {
    return [];
  }

  const prodottiPerId = new Map<
    number,
    ProdottoDatabase
  >();

  for (const prodotto of prodotti) {
    prodottiPerId.set(
      prodotto.id,
      prodotto
    );
  }

  const prodottiIds = prodotti.map(
    (prodotto) => prodotto.id
  );

  const {
    data: scadenzeData,
    error: scadenzeError,
  } = await supabase
    .from("scadenze")
    .select(
      "id, prodotto_id, data_scadenza"
    )
    .in("prodotto_id", prodottiIds)
    .order("data_scadenza", {
      ascending: true,
    });

  if (scadenzeError) {
    console.error(
      "Errore caricamento scadenze:",
      {
        message: scadenzeError.message,
        details: scadenzeError.details,
        hint: scadenzeError.hint,
        code: scadenzeError.code,
      }
    );

    throw new Error(
      `Impossibile caricare le scadenze: ${scadenzeError.message}`
    );
  }

  const scadenze =
    (scadenzeData ??
      []) as ScadenzaDatabase[];

  return scadenze.flatMap(
    (scadenza) => {
      const prodotto =
        prodottiPerId.get(
          scadenza.prodotto_id
        );

      if (!prodotto) {
        return [];
      }

      return [
        {
          id: scadenza.id,
          prodottoId:
            scadenza.prodotto_id,
          nome: prodotto.nome,
          reparto: prodotto.reparto,
          dataScadenza:
            scadenza.data_scadenza,
        },
      ];
    }
  );
}

export async function aggiungiScadenza(
  prodottoId: number,
  dataScadenza: string
): Promise<void> {
  if (
    !Number.isInteger(prodottoId) ||
    prodottoId <= 0
  ) {
    throw new Error(
      "Il prodotto selezionato non è valido."
    );
  }

  validaDataScadenza(dataScadenza);

  const { error } = await supabase
    .from("scadenze")
    .insert({
      prodotto_id: prodottoId,
      data_scadenza: dataScadenza,
    });

  if (error) {
    console.error(
      "Errore inserimento scadenza:",
      {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code,
      }
    );

    throw new Error(
      `Impossibile salvare la scadenza: ${error.message}`
    );
  }
}

export async function modificaScadenza({
  scadenzaId,
  prodottoId,
  reparto,
  nomeProdotto,
  dataScadenza,
}: ModificaScadenzaParametri): Promise<void> {
  if (
    !Number.isInteger(scadenzaId) ||
    scadenzaId <= 0
  ) {
    throw new Error(
      "La scadenza selezionata non è valida."
    );
  }

  if (
    !Number.isInteger(prodottoId) ||
    prodottoId <= 0
  ) {
    throw new Error(
      "Il prodotto selezionato non è valido."
    );
  }

  const nomePulito =
    nomeProdotto.trim();

  if (!nomePulito) {
    throw new Error(
      "Il nome del prodotto è obbligatorio."
    );
  }

  validaDataScadenza(dataScadenza);

  /*
   * Controlliamo se esiste già un altro prodotto
   * con lo stesso nome nello stesso reparto.
   */
  const {
    data: prodottoEsistenteData,
    error: prodottoEsistenteError,
  } = await supabase
    .from("catalogo_prodotti")
    .select("id, nome, reparto")
    .eq("reparto", reparto)
    .ilike("nome", nomePulito)
    .neq("id", prodottoId)
    .limit(1)
    .maybeSingle();

  if (prodottoEsistenteError) {
    console.error(
      "Errore controllo prodotto esistente:",
      {
        message:
          prodottoEsistenteError.message,
        details:
          prodottoEsistenteError.details,
        hint: prodottoEsistenteError.hint,
        code: prodottoEsistenteError.code,
      }
    );

    throw new Error(
      `Impossibile controllare il catalogo: ${prodottoEsistenteError.message}`
    );
  }

  const prodottoEsistente =
    prodottoEsistenteData as
      | ProdottoDatabase
      | null;

  /*
   * Se il nome appartiene già a un altro
   * prodotto, colleghiamo la scadenza a quello.
   */
  if (prodottoEsistente) {
    const {
      data: scadenzeModificate,
      error: scadenzaError,
    } = await supabase
      .from("scadenze")
      .update({
        prodotto_id:
          prodottoEsistente.id,
        data_scadenza: dataScadenza,
      })
      .eq("id", scadenzaId)
      .select("id");

    if (scadenzaError) {
      console.error(
        "Errore modifica scadenza:",
        {
          message: scadenzaError.message,
          details: scadenzaError.details,
          hint: scadenzaError.hint,
          code: scadenzaError.code,
        }
      );

      throw new Error(
        `Impossibile modificare la scadenza: ${scadenzaError.message}`
      );
    }

    if (
      !scadenzeModificate ||
      scadenzeModificate.length === 0
    ) {
      throw new Error(
        "La scadenza non è stata modificata."
      );
    }

    return;
  }

  /*
   * Se non esiste un altro prodotto con
   * quel nome, modifichiamo il prodotto attuale.
   */
  const {
    data: prodottiModificati,
    error: prodottoError,
  } = await supabase
    .from("catalogo_prodotti")
    .update({
      nome: nomePulito,
    })
    .eq("id", prodottoId)
    .select("id");

  if (prodottoError) {
    console.error(
      "Errore modifica prodotto:",
      {
        message: prodottoError.message,
        details: prodottoError.details,
        hint: prodottoError.hint,
        code: prodottoError.code,
      }
    );

    throw new Error(
      `Impossibile modificare il prodotto: ${prodottoError.message}`
    );
  }

  if (
    !prodottiModificati ||
    prodottiModificati.length === 0
  ) {
    throw new Error(
      "Il prodotto non è stato modificato."
    );
  }

  const {
    data: scadenzeModificate,
    error: scadenzaError,
  } = await supabase
    .from("scadenze")
    .update({
      data_scadenza: dataScadenza,
    })
    .eq("id", scadenzaId)
    .select("id");

  if (scadenzaError) {
    console.error(
      "Errore modifica scadenza:",
      {
        message: scadenzaError.message,
        details: scadenzaError.details,
        hint: scadenzaError.hint,
        code: scadenzaError.code,
      }
    );

    throw new Error(
      `Impossibile modificare la scadenza: ${scadenzaError.message}`
    );
  }

  if (
    !scadenzeModificate ||
    scadenzeModificate.length === 0
  ) {
    throw new Error(
      "La data di scadenza non è stata modificata."
    );
  }
}

export async function eliminaScadenza(
  id: number
): Promise<void> {
  if (
    !Number.isInteger(id) ||
    id <= 0
  ) {
    throw new Error(
      "La scadenza selezionata non è valida."
    );
  }

  const {
    data: righeEliminate,
    error,
  } = await supabase
    .from("scadenze")
    .delete()
    .eq("id", id)
    .select("id");

  if (error) {
    console.error(
      "Errore eliminazione scadenza:",
      {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code,
      }
    );

    throw new Error(
      `Impossibile eliminare la scadenza: ${error.message}`
    );
  }

  if (
    !righeEliminate ||
    righeEliminate.length === 0
  ) {
    throw new Error(
      "La scadenza non è stata eliminata."
    );
  }
}