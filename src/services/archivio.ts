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

type ScadenzaDatabase = {
  id: number;
  data_scadenza: string;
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

function controllaRuoloAmministratore(): void {
  if (typeof window === "undefined") {
    throw new Error(
      "Questa operazione può essere eseguita solo dall’applicazione."
    );
  }

  const ruolo =
    sessionStorage.getItem("ruolo");

  if (ruolo !== "admin") {
    throw new Error(
      "Solo un amministratore può registrare un prodotto come scaduto."
    );
  }
}

function dataLocaleOggi(): string {
  const oggi = new Date();

  const anno = oggi.getFullYear();

  const mese = String(
    oggi.getMonth() + 1
  ).padStart(2, "0");

  const giorno = String(
    oggi.getDate()
  ).padStart(2, "0");

  return `${anno}-${mese}-${giorno}`;
}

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
 * Inserisce manualmente una riga nell’archivio.
 */
export async function archiviaProdotto({
  nomeProdotto,
  reparto,
  dataScadenza,
  quantitaScaduta,
  prezzoUnitario,
}: ArchiviaProdottoParametri): Promise<void> {
  const nomePulito =
    nomeProdotto.trim();

  if (!nomePulito) {
    throw new Error(
      "Il nome del prodotto è obbligatorio."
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

  const { error } = await supabase
    .from("prodotti_scaduti")
    .insert({
      nome_prodotto: nomePulito,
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
 */
export async function registraComeScaduto({
  scadenzaId,
  quantitaScaduta,
  prezzoUnitario,
}: RegistraScadutoParametri): Promise<void> {
  controllaRuoloAmministratore();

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

  const {
    data: scadenzaData,
    error: scadenzaError,
  } = await supabase
    .from("scadenze")
    .select("id, data_scadenza")
    .eq("id", scadenzaId)
    .maybeSingle();

  if (scadenzaError) {
    console.error(
      "Errore controllo scadenza:",
      {
        message: scadenzaError.message,
        details: scadenzaError.details,
        hint: scadenzaError.hint,
        code: scadenzaError.code,
      }
    );

    throw new Error(
      `Impossibile controllare la scadenza: ${scadenzaError.message}`
    );
  }

  if (!scadenzaData) {
    throw new Error(
      "La scadenza selezionata non esiste più o è già stata registrata."
    );
  }

  const scadenza =
    scadenzaData as ScadenzaDatabase;

  const oggi = dataLocaleOggi();

  if (scadenza.data_scadenza > oggi) {
    throw new Error(
      "Non puoi registrare come scaduto un prodotto con una data futura."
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