"use client";

import {
  useEffect,
  useState,
} from "react";

import {
  formattaNomeReparto,
} from "../../config/reparti";

import {
  modificaScadenza,
  type ScadenzaAttiva,
} from "../../services/scadenze";

import styles from "./NewProductModal.module.css";

type EditExpiryModalProps = {
  aperto: boolean;
  scadenza: ScadenzaAttiva | null;
  onClose: () => void;
  onSaved: () => Promise<void> | void;
};

export default function EditExpiryModal({
  aperto,
  scadenza,
  onClose,
  onSaved,
}: EditExpiryModalProps) {
  const [
    nomeProdotto,
    setNomeProdotto,
  ] = useState("");

  const [
    dataScadenza,
    setDataScadenza,
  ] = useState("");

  const [
    salvataggioInCorso,
    setSalvataggioInCorso,
  ] = useState(false);

  const [
    errore,
    setErrore,
  ] = useState("");

  useEffect(() => {
    if (!aperto || !scadenza) {
      return;
    }

    setNomeProdotto(
      scadenza.nome
    );

    setDataScadenza(
      scadenza.dataScadenza
    );

    setSalvataggioInCorso(
      false
    );

    setErrore("");
  }, [
    aperto,
    scadenza,
  ]);

  useEffect(() => {
    if (aperto) {
      return;
    }

    setNomeProdotto("");
    setDataScadenza("");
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

  if (!aperto || !scadenza) {
    return null;
  }

  const nomeReparto =
    formattaNomeReparto(
      scadenza.reparto
    ).toUpperCase();

  async function salva() {
    if (!scadenza) {
      return;
    }

    const nomePulito =
      nomeProdotto.trim();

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

    try {
      setSalvataggioInCorso(true);
      setErrore("");

      await modificaScadenza({
        scadenzaId:
          scadenza.id,

        prodottoId:
          scadenza.prodottoId,

        reparto:
          scadenza.reparto,

        nomeProdotto:
          nomePulito,

        dataScadenza,
      });

      await onSaved();

      onClose();
    } catch (error) {
      console.error(error);

      setErrore(
        error instanceof Error
          ? error.message
          : "Impossibile modificare la scadenza."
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
        aria-labelledby="edit-expiry-title"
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
              MODIFICA SCADENZA
            </p>

            <h2 id="edit-expiry-title">
              Correggi il prodotto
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
          Nome prodotto

          <input
            type="text"
            value={nomeProdotto}
            onChange={(event) => {
              setNomeProdotto(
                event.target.value
              );

              setErrore("");
            }}
            className={styles.input}
            placeholder="Nome del prodotto"
            autoFocus
            disabled={
              salvataggioInCorso
            }
          />
        </label>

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

          <button
            type="button"
            className={
              styles.saveButton
            }
            onClick={() =>
              void salva()
            }
            disabled={
              salvataggioInCorso ||
              !nomeProdotto.trim() ||
              !dataScadenza
            }
          >
            {salvataggioInCorso
              ? "SALVATAGGIO..."
              : "SALVA MODIFICHE"}
          </button>
        </div>
      </section>
    </div>
  );
}