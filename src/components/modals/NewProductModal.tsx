"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  cercaProdotti,
  creaProdotto,
} from "../../services/catalogo";

import {
  aggiungiScadenza,
} from "../../services/scadenze";

import {
  formattaNomeReparto,
} from "../../config/reparti";

import type {
  CatalogoProdotto,
  Reparto,
} from "../../types/prodotto";

import styles from "./NewProductModal.module.css";

type NewProductModalProps = {
  reparto: Reparto;
  aperto: boolean;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
};

export default function NewProductModal({
  reparto,
  aperto,
  onClose,
  onSaved,
}: NewProductModalProps) {
  const [
    ricerca,
    setRicerca,
  ] = useState("");

  const [
    risultati,
    setRisultati,
  ] = useState<CatalogoProdotto[]>([]);

  const [
    prodottoSelezionato,
    setProdottoSelezionato,
  ] =
    useState<CatalogoProdotto | null>(
      null
    );

  const [
    dataScadenza,
    setDataScadenza,
  ] = useState("");

  const [
    ricercaInCorso,
    setRicercaInCorso,
  ] = useState(false);

  const [
    salvataggioInCorso,
    setSalvataggioInCorso,
  ] = useState(false);

  const [
    errore,
    setErrore,
  ] = useState("");

  const nomePulito =
    ricerca.trim();

  const nomeReparto =
    formattaNomeReparto(
      reparto
    ).toUpperCase();

  const prodottoConNomeUguale =
    useMemo(() => {
      return risultati.find(
        (prodotto) =>
          prodotto.nome
            .trim()
            .toLowerCase() ===
          nomePulito.toLowerCase()
      );
    }, [
      risultati,
      nomePulito,
    ]);

  useEffect(() => {
    if (!aperto) {
      return;
    }

    let richiestaAttiva = true;

    const timer =
      window.setTimeout(
        async () => {
          try {
            setRicercaInCorso(true);
            setErrore("");

            const prodotti =
              await cercaProdotti(
                reparto,
                ricerca
              );

            if (richiestaAttiva) {
              setRisultati(prodotti);
            }
          } catch (error) {
            console.error(error);

            if (richiestaAttiva) {
              setErrore(
                "Errore durante la ricerca dei prodotti."
              );
            }
          } finally {
            if (richiestaAttiva) {
              setRicercaInCorso(
                false
              );
            }
          }
        },
        250
      );

    return () => {
      richiestaAttiva = false;

      window.clearTimeout(timer);
    };
  }, [
    aperto,
    reparto,
    ricerca,
  ]);

  useEffect(() => {
    if (aperto) {
      return;
    }

    setRicerca("");
    setRisultati([]);
    setProdottoSelezionato(null);
    setDataScadenza("");
    setRicercaInCorso(false);
    setSalvataggioInCorso(false);
    setErrore("");
  }, [aperto]);

  useEffect(() => {
    if (!aperto) {
      return;
    }

    function gestisciEscape(
      event: KeyboardEvent
    ) {
      if (
        event.key === "Escape" &&
        !salvataggioInCorso
      ) {
        onClose();
      }
    }

    window.addEventListener(
      "keydown",
      gestisciEscape
    );

    return () => {
      window.removeEventListener(
        "keydown",
        gestisciEscape
      );
    };
  }, [
    aperto,
    onClose,
    salvataggioInCorso,
  ]);

  if (!aperto) {
    return null;
  }

  async function completaSalvataggio() {
    await onSaved();
    onClose();
  }

  async function salvaProdottoEsistente() {
    if (!prodottoSelezionato) {
      setErrore(
        "Seleziona prima un prodotto."
      );

      return;
    }

    if (!dataScadenza) {
      setErrore(
        "Inserisci la data di scadenza."
      );

      return;
    }

    try {
      setSalvataggioInCorso(true);
      setErrore("");

      await aggiungiScadenza(
        prodottoSelezionato.id,
        dataScadenza
      );

      await completaSalvataggio();
    } catch (error) {
      console.error(error);

      setErrore(
        error instanceof Error
          ? error.message
          : "Impossibile salvare la scadenza."
      );
    } finally {
      setSalvataggioInCorso(
        false
      );
    }
  }

  async function creaNuovoProdottoESalva() {
    if (!nomePulito) {
      setErrore(
        "Inserisci il nome del prodotto."
      );

      return;
    }

    if (!dataScadenza) {
      setErrore(
        "Inserisci la data di scadenza."
      );

      return;
    }

    if (prodottoConNomeUguale) {
      setProdottoSelezionato(
        prodottoConNomeUguale
      );

      setErrore(
        "Il prodotto esiste già. Selezionalo dall’elenco e salva la scadenza."
      );

      return;
    }

    try {
      setSalvataggioInCorso(true);
      setErrore("");

      const nuovoProdotto =
        await creaProdotto(
          nomePulito,
          reparto
        );

      await aggiungiScadenza(
        nuovoProdotto.id,
        dataScadenza
      );

      await completaSalvataggio();
    } catch (error) {
      console.error(error);

      setErrore(
        error instanceof Error
          ? error.message
          : "Impossibile creare il prodotto."
      );
    } finally {
      setSalvataggioInCorso(
        false
      );
    }
  }

  return (
    <div
      className={styles.overlay}
      onMouseDown={(event) => {
        if (
          event.target ===
            event.currentTarget &&
          !salvataggioInCorso
        ) {
          onClose();
        }
      }}
    >
      <section
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-product-title"
      >
        <header
          className={styles.header}
        >
          <div>
            <p
              className={
                styles.eyebrow
              }
            >
              NUOVA SCADENZA
            </p>

            <h2 id="new-product-title">
              Seleziona il prodotto
            </h2>
          </div>

          <button
            type="button"
            className={
              styles.closeButton
            }
            onClick={onClose}
            disabled={
              salvataggioInCorso
            }
            aria-label="Chiudi finestra"
          >
            ✕
          </button>
        </header>

        <p
          className={
            styles.department
          }
        >
          Reparto:{" "}
          <strong>
            {nomeReparto}
          </strong>
        </p>

        <label
          className={styles.label}
        >
          Cerca prodotto

          <input
            type="search"
            value={ricerca}
            onChange={(event) => {
              setRicerca(
                event.target.value
              );

              setProdottoSelezionato(
                null
              );

              setErrore("");
            }}
            placeholder="Scrivi il nome del prodotto"
            className={styles.input}
            autoFocus
            disabled={
              salvataggioInCorso
            }
          />
        </label>

        {ricercaInCorso && (
          <p
            className={
              styles.loading
            }
          >
            Ricerca in corso...
          </p>
        )}

        {!ricercaInCorso &&
          risultati.length > 0 && (
            <div
              className={
                styles.results
              }
            >
              {risultati.map(
                (prodotto) => {
                  const selezionato =
                    prodottoSelezionato?.id ===
                    prodotto.id;

                  return (
                    <button
                      key={
                        prodotto.id
                      }
                      type="button"
                      className={`${styles.resultButton} ${
                        selezionato
                          ? styles.selected
                          : ""
                      }`}
                      onClick={() => {
                        setProdottoSelezionato(
                          prodotto
                        );

                        setRicerca(
                          prodotto.nome
                        );

                        setErrore("");
                      }}
                      disabled={
                        salvataggioInCorso
                      }
                    >
                      {prodotto.nome}
                    </button>
                  );
                }
              )}
            </div>
          )}

        {!ricercaInCorso &&
          nomePulito &&
          risultati.length === 0 && (
            <div
              className={
                styles.newProductBox
              }
            >
              <p>
                Il prodotto non è ancora
                presente nel catalogo.
              </p>

              <strong>
                {nomePulito}
              </strong>
            </div>
          )}

        {prodottoSelezionato && (
          <div
            className={
              styles.selectedProduct
            }
          >
            <span>
              Prodotto selezionato
            </span>

            <strong>
              {
                prodottoSelezionato.nome
              }
            </strong>
          </div>
        )}

        <label
          className={styles.label}
        >
          Data di scadenza

          <input
            type="date"
            value={dataScadenza}
            onChange={(event) => {
              setDataScadenza(
                event.target.value
              );

              setErrore("");
            }}
            className={styles.input}
            disabled={
              salvataggioInCorso
            }
          />
        </label>

        {errore && (
          <p
            className={styles.error}
          >
            {errore}
          </p>
        )}

        <div
          className={styles.actions}
        >
          <button
            type="button"
            className={
              styles.cancelButton
            }
            onClick={onClose}
            disabled={
              salvataggioInCorso
            }
          >
            ANNULLA
          </button>

          {prodottoSelezionato ? (
            <button
              type="button"
              className={
                styles.saveButton
              }
              onClick={
                salvaProdottoEsistente
              }
              disabled={
                salvataggioInCorso ||
                !dataScadenza
              }
            >
              {salvataggioInCorso
                ? "SALVATAGGIO..."
                : "SALVA SCADENZA"}
            </button>
          ) : (
            <button
              type="button"
              className={
                styles.saveButton
              }
              onClick={
                creaNuovoProdottoESalva
              }
              disabled={
                salvataggioInCorso ||
                !nomePulito ||
                !dataScadenza
              }
            >
              {salvataggioInCorso
                ? "SALVATAGGIO..."
                : "CREA E SALVA"}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}