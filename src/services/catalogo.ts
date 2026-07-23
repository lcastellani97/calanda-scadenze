import { supabase } from "../lib/supabase";
import type {
  CatalogoProdotto,
  Reparto,
} from "../types/prodotto";

export async function cercaProdotti(
  reparto: Reparto,
  ricerca: string
): Promise<CatalogoProdotto[]> {
  let query = supabase
    .from("catalogo_prodotti")
    .select("id, nome, reparto, created_at")
    .eq("reparto", reparto)
    .order("nome", { ascending: true });

  const testo = ricerca.trim();

  if (testo) {
    query = query.ilike("nome", `%${testo}%`);
  }

  const { data, error } = await query;

  if (error) {
    console.error(
      "Errore ricerca catalogo:",
      error
    );

    throw new Error(
      "Impossibile cercare i prodotti."
    );
  }

  return (data ?? []) as CatalogoProdotto[];
}

export async function creaProdotto(
  nome: string,
  reparto: Reparto
): Promise<CatalogoProdotto> {
  const nomePulito = nome.trim();

  if (!nomePulito) {
    throw new Error(
      "Il nome del prodotto è obbligatorio."
    );
  }

  const { data, error } = await supabase
    .from("catalogo_prodotti")
    .insert({
      nome: nomePulito,
      reparto,
    })
    .select("id, nome, reparto, created_at")
    .single();

  if (error) {
    console.error(
      "Errore creazione prodotto:",
      error
    );

    throw new Error(
      "Impossibile creare il prodotto."
    );
  }

  return data as CatalogoProdotto;
}