import { supabase } from "../lib/supabase";
import type { Reparto } from "../types/prodotto";

type ArchiviaProdottoParametri = {
  nomeProdotto: string;
  reparto: Reparto;
  dataScadenza: string;
  quantitaScaduta: number;
  prezzoUnitario: number;
};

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
      error
    );

    throw new Error(
      "Impossibile archiviare il prodotto."
    );
  }
}