"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import { registraComeScaduto } from "../../services/archivio";

import type { ScadenzaAttiva } from "../../services/scadenze";

import styles from "./RegisterExpiredModal.module.css";

type RegisterExpiredModalProps = {
  aperto: boolean;
  scadenza: ScadenzaAttiva | null;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
};

function formattaData(data: string): string {
  return new Intl.DateTimeFormat(
    "it-IT"
  ).format(
    new Date(`${data}T12:00:00`)
  );
}

export default function RegisterExpiredModal({
  aperto,
  scadenza,
  onClose,
  onSaved,
}: RegisterExpiredModalProps) {
  const [quantita, setQuantita] =
    useState(1);

  const [prezzo, setPrezzo] =
    useState("");

  const [salvataggio, setSalvataggio] =
    useState(false);

  const [errore, setErrore] =
    useState("");

  const prezzoNumerico = useMemo(() => {
    const valoreNormalizzato = prezzo
      .trim()
      .replace(",", ".");

    const valore = Number(
      valoreNormalizzato
    );

    return Number.isFinite(valore)
      ? valore
      : 0;
  }, [prezzo]);

  const totale = useMemo(() => {
    return quantita * prezzoNumerico;
  }, [quantita, prezzoNumerico]);

  useEffect(() => {
    if (aperto) {
      setQuantita(1);
      setPrezzo("");
      setSalvataggio(false);
      setErrore("");
    }
  }, [aperto, scadenza?.id]);

  useEffect(() => {
    if (!aperto) {
      return;
    }

    function gestisciEscape(
      event: KeyboardEvent
    ) {
      if (
        event.key === "Escape" &&
        !salvataggio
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
    salvataggio,
  ]);

  function diminuisciQuantita() {
    setQuantita(
      (quantitaAttuale) =>
        Math.max(
          1,
          quantitaAttuale - 1
        )
    );

    setErrore("");
  }

  function aumentaQuantita() {
    setQuantita(
      (quantitaAttuale) =>
        quantitaAttuale + 1
    );

    setErrore("");
  }

  async function salva() {
    if (!scadenza) {
      setErrore(
        "La scadenza selezionata non è più disponibile."
      );

      return;
    }

    if (
      !Number.isInteger(quantita) ||
      quantita <= 0
    ) {
      setErrore(
        "La quantità deve essere maggiore di zero."
      );

      return;
    }

    if (!prezzo.trim()) {
      setErrore(
        "Inserisci il prezzo unitario."
      );

      return;
    }

    if (
      !Number.isFinite(
        prezzoNumerico
      ) ||
      prezzoNumerico < 0
    ) {
      setErrore(
        "Inserisci un prezzo unitario valido."
      );

      return;
    }

    const scadenzaId =
      scadenza.id;

    try {
      setSalvataggio(true);
      setErrore("");

      await registraComeScaduto({
        scadenzaId,
        quantitaScaduta: quantita,
        prezzoUnitario:
          prezzoNumerico,
      });

      await onSaved();

      onClose();
    } catch (error) {
      console.error(
        "Errore registrazione prodotto scaduto:",
        error
      );

      setErrore(
        error instanceof Error
          ? error.message
          : "Impossibile registrare il prodotto."
      );
    } finally {
      setSalvataggio(false);
    }
  }

  if (!aperto || !scadenza) {
    return null;
  }

  return (
    <div
      className={styles.overlay}
      onMouseDown={(event) => {
        if (
          event.target ===
            event.currentTarget &&
          !salvataggio
        ) {
          onClose();
        }
      }}
    >
      <section
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-labelledby="register-expired-title"
      >
        <header
          className={styles.header}
        >
          <div>
            <p
              className={styles.eyebrow}
            >
              PRODOTTO SCADUTO
            </p>

            <h2 id="register-expired-title">
              {scadenza.nome}
            </h2>
          </div>

          <button
            type="button"
            className={
              styles.closeButton
            }
            onClick={onClose}
            disabled={salvataggio}
            aria-label="Chiudi"
          >
            ✕
          </button>
        </header>

        <div
          className={styles.expiryBox}
        >
          <span>
            Data di scadenza
          </span>

          <strong>
            {formattaData(
              scadenza.dataScadenza
            )}
          </strong>
        </div>

        <div className={styles.field}>
          <span
            className={styles.label}
          >
            Quantità scaduta
          </span>

          <div
            className={
              styles.quantityControl
            }
          >
            <button
              type="button"
              onClick={
                diminuisciQuantita
              }
              disabled={
                salvataggio ||
                quantita <= 1
              }
              aria-label="Diminuisci quantità"
            >
              −
            </button>

            <input
              type="number"
              min="1"
              step="1"
              value={quantita}
              onChange={(event) => {
                const nuovoValore =
                  Number(
                    event.target.value
                  );

                setQuantita(
                  Number.isFinite(
                    nuovoValore
                  )
                    ? Math.max(
                        1,
                        Math.floor(
                          nuovoValore
                        )
                      )
                    : 1
                );

                setErrore("");
              }}
              disabled={salvataggio}
            />

            <button
              type="button"
              onClick={
                aumentaQuantita
              }
              disabled={salvataggio}
              aria-label="Aumenta quantità"
            >
              +
            </button>
          </div>
        </div>

        <label
          className={styles.field}
        >
          <span
            className={styles.label}
          >
            Prezzo unitario
          </span>

          <div
            className={
              styles.priceInput
            }
          >
            <span>€</span>

            <input
              type="text"
              inputMode="decimal"
              value={prezzo}
              onChange={(event) => {
                setPrezzo(
                  event.target.value
                );

                setErrore("");
              }}
              placeholder="0,00"
              disabled={salvataggio}
              autoFocus
            />
          </div>
        </label>

        <div
          className={styles.totalBox}
        >
          <span>
            Valore totale
          </span>

          <strong>
            {totale.toLocaleString(
              "it-IT",
              {
                style: "currency",
                currency: "EUR",
              }
            )}
          </strong>
        </div>

        {errore && (
          <p className={styles.error}>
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
            disabled={salvataggio}
          >
            ANNULLA
          </button>

          <button
            type="button"
            className={
              styles.saveButton
            }
            onClick={() =>
              void salva()
            }
            disabled={
              salvataggio ||
              !prezzo.trim() ||
              prezzoNumerico < 0
            }
          >
            {salvataggio
              ? "SALVATAGGIO..."
              : "REGISTRA"}
          </button>
        </div>
      </section>
    </div>
  );
}