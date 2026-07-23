import { supabase } from "../lib/supabase";
import type { Reparto } from "../types/prodotto";

type ProdottoDatabase = {
  id: number;
  nome: string;
  reparto: Reparto;
  created_at: string;
};

type IdProdottoDatabase = {
  id: number;
};

export type ProdottoCatalogo = {
  id: number;
  nome: string;
  reparto: Reparto;
  creatoIl: string;
  numeroScadenze: number;
};

type ModificaProdottoParametri = {
  id: number;
  nome: string;
  reparto: Reparto;
};

function controllaIdProdotto(id: number): void {
  if (!Number.isInteger(id) || id <= 0) {
    throw new Error(
      "Il prodotto selezionato non è valido."
    );
  }
}

function controllaNomeProdotto(
  nome: string
): string {
  const nomePulito = nome.trim();

  if (!nomePulito) {
    throw new Error(
      "Il nome del prodotto è obbligatorio."
    );
  }

  if (nomePulito.length < 2) {
    throw new Error(
      "Il nome del prodotto deve contenere almeno 2 caratteri."
    );
  }

  if (nomePulito.length > 100) {
    throw new Error(
      "Il nome del prodotto non può superare 100 caratteri."
    );
  }

  return nomePulito;
}

/*
 * Legge tutti i prodotti del catalogo e calcola
 * il numero di scadenze attive collegate a ciascuno.
 */
export async function leggiCatalogoProdotti(): Promise<
  ProdottoCatalogo[]
> {
  const {
    data: prodottiData,
    error: prodottiError,
  } = await supabase
    .from("catalogo_prodotti")
    .select("id, nome, reparto, created_at")
    .order("nome", {
      ascending: true,
    });

  if (prodottiError) {
    console.error(
      "Errore caricamento catalogo prodotti:",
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
    (prodottiData ?? []) as ProdottoDatabase[];

  if (prodotti.length === 0) {
    return [];
  }

  const prodottiIds = prodotti.map(
    (prodotto) => prodotto.id
  );

  const {
    data: scadenzeData,
    error: scadenzeError,
  } = await supabase
    .from("scadenze")
    .select("prodotto_id")
    .in("prodotto_id", prodottiIds);

  if (scadenzeError) {
    console.error(
      "Errore conteggio scadenze prodotti:",
      {
        message: scadenzeError.message,
        details: scadenzeError.details,
        hint: scadenzeError.hint,
        code: scadenzeError.code,
      }
    );

    throw new Error(
      `Impossibile leggere le scadenze del catalogo: ${scadenzeError.message}`
    );
  }

  const conteggioScadenze = new Map<
    number,
    number
  >();

  for (const scadenza of scadenzeData ?? []) {
    const prodottoId = Number(
      scadenza.prodotto_id
    );

    const conteggioAttuale =
      conteggioScadenze.get(prodottoId) ?? 0;

    conteggioScadenze.set(
      prodottoId,
      conteggioAttuale + 1
    );
  }

  return prodotti.map((prodotto) => ({
    id: prodotto.id,
    nome: prodotto.nome,
    reparto: prodotto.reparto,
    creatoIl: prodotto.created_at,
    numeroScadenze:
      conteggioScadenze.get(prodotto.id) ?? 0,
  }));
}

/*
 * Modifica il nome e il reparto di un prodotto.
 */
export async function modificaProdotto({
  id,
  nome,
  reparto,
}: ModificaProdottoParametri): Promise<void> {
  controllaIdProdotto(id);

  const nomePulito =
    controllaNomeProdotto(nome);

  const {
    data: prodottoEsistente,
    error: erroreControllo,
  } = await supabase
    .from("catalogo_prodotti")
    .select("id")
    .eq("nome", nomePulito)
    .eq("reparto", reparto)
    .neq("id", id)
    .maybeSingle();

  if (erroreControllo) {
    console.error(
      "Errore controllo prodotto duplicato:",
      {
        message: erroreControllo.message,
        details: erroreControllo.details,
        hint: erroreControllo.hint,
        code: erroreControllo.code,
      }
    );

    throw new Error(
      `Impossibile verificare il prodotto: ${erroreControllo.message}`
    );
  }

  if (prodottoEsistente) {
    throw new Error(
      "Esiste già un prodotto con questo nome nello stesso reparto."
    );
  }

  const {
    data: prodottiModificati,
    error,
  } = await supabase
    .from("catalogo_prodotti")
    .update({
      nome: nomePulito,
      reparto,
    })
    .eq("id", id)
    .select("id");

  if (error) {
    console.error(
      "Errore modifica prodotto:",
      {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code,
      }
    );

    throw new Error(
      `Impossibile modificare il prodotto: ${error.message}`
    );
  }

  const righeModificate =
    (prodottiModificati ??
      []) as IdProdottoDatabase[];

  if (righeModificate.length === 0) {
    throw new Error(
      "Il prodotto non è stato modificato. Controlla le autorizzazioni del database."
    );
  }
}

/*
 * Restituisce il numero di scadenze attive
 * collegate al prodotto.
 */
export async function contaScadenzeProdotto(
  prodottoId: number
): Promise<number> {
  controllaIdProdotto(prodottoId);

  const { count, error } = await supabase
    .from("scadenze")
    .select("id", {
      count: "exact",
      head: true,
    })
    .eq("prodotto_id", prodottoId);

  if (error) {
    console.error(
      "Errore conteggio scadenze prodotto:",
      {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code,
      }
    );

    throw new Error(
      `Impossibile controllare le scadenze del prodotto: ${error.message}`
    );
  }

  return count ?? 0;
}

/*
 * Elimina definitivamente un prodotto dal catalogo.
 *
 * L’eliminazione viene bloccata quando il prodotto
 * possiede ancora una o più scadenze attive.
 *
 * Dopo la delete viene controllato che Supabase
 * abbia realmente restituito la riga eliminata.
 */
export async function eliminaProdotto(
  prodottoId: number
): Promise<void> {
  controllaIdProdotto(prodottoId);

  const numeroScadenze =
    await contaScadenzeProdotto(prodottoId);

  if (numeroScadenze > 0) {
    const testoScadenze =
      numeroScadenze === 1
        ? "1 scadenza attiva"
        : `${numeroScadenze} scadenze attive`;

    throw new Error(
      `Non puoi eliminare questo prodotto perché possiede ancora ${testoScadenze}.`
    );
  }

  const {
    data: prodottiEliminati,
    error,
  } = await supabase
    .from("catalogo_prodotti")
    .delete()
    .eq("id", prodottoId)
    .select("id");

  if (error) {
    console.error(
      "Errore eliminazione prodotto:",
      {
        message: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code,
      }
    );

    throw new Error(
      `Impossibile eliminare il prodotto: ${error.message}`
    );
  }

  const righeEliminate =
    (prodottiEliminati ??
      []) as IdProdottoDatabase[];

  if (righeEliminate.length === 0) {
    throw new Error(
      "Il prodotto non è stato eliminato. Controlla la policy DELETE della tabella catalogo_prodotti."
    );
  }
}