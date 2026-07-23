"use client";

import type { ScadenzaAttiva } from "../services/scadenze";

import styles from "./ProductCard.module.css";

type ProductCardProps = {
  prodotto: ScadenzaAttiva;
  eliminazioneInCorso: boolean;
  puoRegistrareScaduto: boolean;
  onModifica: (
    prodotto: ScadenzaAttiva
  ) => void;
  onElimina: (
    prodotto: ScadenzaAttiva
  ) => void | Promise<void>;
  onRegistraScaduto: (
    prodotto: ScadenzaAttiva
  ) => void;
};

type LivelloScadenza =
  | "verde"
  | "giallo"
  | "arancione"
  | "rosso";

function formattaData(
  data: string
): string {
  return new Intl.DateTimeFormat(
    "it-IT",
    {
      day: "2-digit",
      month: "long",
      year: "numeric",
    }
  ).format(
    new Date(`${data}T12:00:00`)
  );
}

function calcolaGiorniRimanenti(
  data: string
): number {
  const oggi = new Date();

  oggi.setHours(0, 0, 0, 0);

  const scadenza = new Date(
    `${data}T00:00:00`
  );

  scadenza.setHours(0, 0, 0, 0);

  const millisecondiPerGiorno =
    1000 * 60 * 60 * 24;

  return Math.round(
    (scadenza.getTime() -
      oggi.getTime()) /
      millisecondiPerGiorno
  );
}

function descrizioneScadenza(
  giorni: number
): string {
  if (giorni < 0) {
    const giorniTrascorsi =
      Math.abs(giorni);

    return giorniTrascorsi === 1
      ? "Scaduto da 1 giorno"
      : `Scaduto da ${giorniTrascorsi} giorni`;
  }

  if (giorni === 0) {
    return "Scade oggi";
  }

  if (giorni === 1) {
    return "Scade domani";
  }

  return `Scade tra ${giorni} giorni`;
}

function determinaLivelloScadenza(
  giorni: number
): LivelloScadenza {
  if (giorni <= 0) {
    return "rosso";
  }

  if (giorni <= 7) {
    return "arancione";
  }

  if (giorni <= 30) {
    return "giallo";
  }

  return "verde";
}

function testoBadge(
  giorni: number
): string {
  if (giorni < 0) {
    return "SCADUTO";
  }

  if (giorni === 0) {
    return "OGGI";
  }

  if (giorni === 1) {
    return "1 GIORNO";
  }

  return `${giorni} GIORNI`;
}

export default function ProductCard({
  prodotto,
  eliminazioneInCorso,
  puoRegistrareScaduto,
  onModifica,
  onElimina,
  onRegistraScaduto,
}: ProductCardProps) {
  const giorni =
    calcolaGiorniRimanenti(
      prodotto.dataScadenza
    );

  const prodottoScaduto =
    giorni <= 0;

  const livello =
    determinaLivelloScadenza(giorni);

  const classiCard = [
    styles.card,
    styles[livello],
  ].join(" ");

  const classiBadge = [
    styles.badge,
    styles[
      `badge${livello
        .charAt(0)
        .toUpperCase()}${livello.slice(1)}`
    ],
  ].join(" ");

  return (
    <article className={classiCard}>
      <div className={styles.statusRail} />

      <div className={styles.main}>
        <div className={styles.topRow}>
          <div className={styles.identity}>
            <span
              className={
                styles.productIcon
              }
              aria-hidden="true"
            >
              📦
            </span>

            <div className={styles.text}>
              <h2 className={styles.name}>
                {prodotto.nome}
              </h2>

              <p className={styles.date}>
                Scadenza:{" "}
                <strong>
                  {formattaData(
                    prodotto.dataScadenza
                  )}
                </strong>
              </p>
            </div>
          </div>

          <span className={classiBadge}>
            {testoBadge(giorni)}
          </span>
        </div>

        <div className={styles.bottomRow}>
          <span
            className={
              styles.expiryDescription
            }
          >
            <span
              className={
                styles.statusDot
              }
              aria-hidden="true"
            />

            {descrizioneScadenza(
              giorni
            )}
          </span>

          <div className={styles.actions}>
            <button
              type="button"
              className={
                styles.editButton ??
                styles.deleteButton
              }
              onClick={() =>
                onModifica(prodotto)
              }
              disabled={
                eliminazioneInCorso
              }
              aria-label={`Modifica ${prodotto.nome}`}
              title="Modifica prodotto e scadenza"
            >
              <span aria-hidden="true">
                ✎
              </span>

              <span
                className={
                  styles.actionText
                }
              >
                Modifica
              </span>
            </button>

            <button
              type="button"
              className={
                styles.deleteButton
              }
              onClick={() =>
                void onElimina(prodotto)
              }
              disabled={
                eliminazioneInCorso
              }
              aria-label={`Elimina la scadenza di ${prodotto.nome}`}
              title="Elimina scadenza"
            >
              <span aria-hidden="true">
                {eliminazioneInCorso
                  ? "⌛"
                  : "🗑"}
              </span>

              <span
                className={
                  styles.actionText
                }
              >
                Elimina
              </span>
            </button>

            {puoRegistrareScaduto &&
              prodottoScaduto && (
                <button
                  type="button"
                  className={
                    styles.expiredButton
                  }
                  onClick={() =>
                    onRegistraScaduto(
                      prodotto
                    )
                  }
                  disabled={
                    eliminazioneInCorso
                  }
                  aria-label={`Registra ${prodotto.nome} come scaduto`}
                  title="Registra come scaduto"
                >
                  <span aria-hidden="true">
                    ✓
                  </span>

                  <span
                    className={
                      styles.actionText
                    }
                  >
                    Registra scaduto
                  </span>
                </button>
              )}
          </div>
        </div>
      </div>
    </article>
  );
}