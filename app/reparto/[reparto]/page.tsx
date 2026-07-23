"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useParams,
  useRouter,
} from "next/navigation";

import EditExpiryModal from "@/src/components/modals/EditExpiryModal";
import NewProductModal from "@/src/components/modals/NewProductModal";
import RegisterExpiredModal from "@/src/components/modals/RegisterExpiredModal";
import ProductCard from "@/src/components/ProductCard";

import {
  eliminaScadenza as eliminaScadenzaDatabase,
  leggiScadenzeReparto,
  type ScadenzaAttiva,
} from "@/src/services/scadenze";

import type { Reparto } from "@/src/types/prodotto";

import styles from "./RepartoPage.module.css";

type Ruolo =
  | "personale"
  | "admin"
  | null;

function formattaData(
  data: string
): string {
  return new Intl.DateTimeFormat(
    "it-IT"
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

export default function RepartoPage() {
  const router = useRouter();
  const params = useParams();

  const repartoParametro = String(
    params.reparto ?? ""
  );

  const repartoValido =
    repartoParametro === "extradoganali" ||
    repartoParametro === "alimentari";

  const reparto: Reparto | null =
    repartoValido
      ? (repartoParametro as Reparto)
      : null;

  const [ruolo, setRuolo] =
    useState<Ruolo>(null);

  const [ricerca, setRicerca] =
    useState("");

  const [
    mostraInserimento,
    setMostraInserimento,
  ] = useState(false);

  const [
    scadenzaDaModificare,
    setScadenzaDaModificare,
  ] = useState<ScadenzaAttiva | null>(
    null
  );

  const [
    scadenzaDaRegistrare,
    setScadenzaDaRegistrare,
  ] = useState<ScadenzaAttiva | null>(
    null
  );

  const [
    scadenzaInEliminazione,
    setScadenzaInEliminazione,
  ] = useState<number | null>(null);

  const [prodotti, setProdotti] =
    useState<ScadenzaAttiva[]>([]);

  const [
    caricamento,
    setCaricamento,
  ] = useState(true);

  const [errore, setErrore] =
    useState("");

  useEffect(() => {
    const ruoloSalvato =
      sessionStorage.getItem("ruolo");

    if (
      ruoloSalvato !== "personale" &&
      ruoloSalvato !== "admin"
    ) {
      router.replace("/");
      return;
    }

    if (!reparto) {
      router.replace("/home");
      return;
    }

    setRuolo(ruoloSalvato);
  }, [reparto, router]);

  const caricaProdotti =
    useCallback(async () => {
      if (!reparto) {
        return;
      }

      try {
        setCaricamento(true);
        setErrore("");

        const dati =
          await leggiScadenzeReparto(
            reparto
          );

        setProdotti(dati);
      } catch (error) {
        console.error(error);

        setErrore(
          error instanceof Error
            ? error.message
            : "Impossibile caricare le scadenze."
        );
      } finally {
        setCaricamento(false);
      }
    }, [reparto]);

  useEffect(() => {
    if (ruolo && reparto) {
      void caricaProdotti();
    }
  }, [
    ruolo,
    reparto,
    caricaProdotti,
  ]);

  const titolo =
    reparto === "alimentari"
      ? "ALIMENTARI"
      : "EXTRADOGANALI";

  const descrizione =
    reparto === "alimentari"
      ? "Controlla le scadenze dei prodotti alimentari e registra rapidamente quelli non più vendibili."
      : "Tieni sotto controllo tutte le scadenze dei prodotti del reparto extradoganale.";

  const prodottiFiltrati =
    useMemo(() => {
      const testo = ricerca
        .trim()
        .toLowerCase();

      if (!testo) {
        return prodotti;
      }

      return prodotti.filter(
        (prodotto) =>
          prodotto.nome
            .toLowerCase()
            .includes(testo)
      );
    }, [prodotti, ricerca]);

  const riepilogo = useMemo(() => {
    let scaduti = 0;
    let entroSetteGiorni = 0;
    let entroTrentaGiorni = 0;

    prodotti.forEach((prodotto) => {
      const giorni =
        calcolaGiorniRimanenti(
          prodotto.dataScadenza
        );

      if (giorni <= 0) {
        scaduti += 1;
        return;
      }

      if (giorni <= 7) {
        entroSetteGiorni += 1;
        return;
      }

      if (giorni <= 30) {
        entroTrentaGiorni += 1;
      }
    });

    return {
      totale: prodotti.length,
      scaduti,
      entroSetteGiorni,
      entroTrentaGiorni,
    };
  }, [prodotti]);

  async function gestisciEliminazione(
    prodotto: ScadenzaAttiva
  ) {
    const conferma = window.confirm(
      `Vuoi eliminare la scadenza di "${prodotto.nome}" del ${formattaData(
        prodotto.dataScadenza
      )}?\n\nQuesta operazione non può essere annullata.`
    );

    if (!conferma) {
      return;
    }

    try {
      setScadenzaInEliminazione(
        prodotto.id
      );

      setErrore("");

      await eliminaScadenzaDatabase(
        prodotto.id
      );

      await caricaProdotti();
    } catch (error) {
      console.error(error);

      setErrore(
        error instanceof Error
          ? error.message
          : "Impossibile eliminare la scadenza."
      );
    } finally {
      setScadenzaInEliminazione(
        null
      );
    }
  }

  function apriRegistrazioneScaduto(
    scadenza: ScadenzaAttiva
  ) {
    const giorni =
      calcolaGiorniRimanenti(
        scadenza.dataScadenza
      );

    if (
      ruolo !== "admin" ||
      giorni > 0
    ) {
      setErrore(
        "Puoi registrare come scaduti solo prodotti già scaduti e solo come amministratore."
      );

      return;
    }

    setErrore("");
    setScadenzaDaRegistrare(
      scadenza
    );
  }

  if (!ruolo || !reparto) {
    return null;
  }

  return (
    <main className={styles.page}>
      <section className={styles.shell}>
        <header className={styles.topBar}>
          <button
            type="button"
            className={styles.backButton}
            onClick={() =>
              router.push("/home")
            }
          >
            <span aria-hidden="true">
              ←
            </span>

            HOME
          </button>

          {ruolo === "admin" && (
            <span
              className={
                styles.adminBadge
              }
            >
              <span aria-hidden="true">
                ⚙
              </span>

              ADMIN
            </span>
          )}
        </header>

        <section className={styles.hero}>
          <div
            className={styles.heroContent}
          >
            <div
              className={styles.heroText}
            >
              <p
                className={styles.eyebrow}
              >
                GESTIONE SCADENZE
              </p>

              <h1 className={styles.title}>
                {titolo}
              </h1>

              <p
                className={
                  styles.description
                }
              >
                {descrizione}
              </p>
            </div>

            <button
              type="button"
              className={styles.newButton}
              onClick={() =>
                setMostraInserimento(true)
              }
            >
              <span aria-hidden="true">
                ＋
              </span>

              NUOVO PRODOTTO
            </button>
          </div>
        </section>

        <div className={styles.content}>
          <section
            className={styles.stats}
            aria-label="Riepilogo scadenze"
          >
            <article
              className={styles.statCard}
            >
              <strong
                className={
                  styles.statValue
                }
              >
                {riepilogo.totale}
              </strong>

              <span
                className={
                  styles.statLabel
                }
              >
                Totali
              </span>
            </article>

            <article
              className={`${styles.statCard} ${styles.statUrgent}`}
            >
              <strong
                className={
                  styles.statValue
                }
              >
                {riepilogo.scaduti}
              </strong>

              <span
                className={
                  styles.statLabel
                }
              >
                Scaduti / oggi
              </span>
            </article>

            <article
              className={styles.statCard}
            >
              <strong
                className={
                  styles.statValue
                }
              >
                {
                  riepilogo.entroSetteGiorni
                }
              </strong>

              <span
                className={
                  styles.statLabel
                }
              >
                Entro 7 giorni
              </span>
            </article>

            <article
              className={styles.statCard}
            >
              <strong
                className={
                  styles.statValue
                }
              >
                {
                  riepilogo.entroTrentaGiorni
                }
              </strong>

              <span
                className={
                  styles.statLabel
                }
              >
                Entro 30 giorni
              </span>
            </article>
          </section>

          <div className={styles.toolbar}>
            <div
              className={styles.searchBox}
            >
              <span
                className={
                  styles.searchIcon
                }
                aria-hidden="true"
              >
                ⌕
              </span>

              <input
                type="search"
                value={ricerca}
                onChange={(event) =>
                  setRicerca(
                    event.target.value
                  )
                }
                placeholder="Cerca un prodotto..."
                className={
                  styles.searchInput
                }
              />

              {ricerca && (
                <button
                  type="button"
                  className={
                    styles.clearSearch
                  }
                  onClick={() =>
                    setRicerca("")
                  }
                  aria-label="Cancella ricerca"
                >
                  ×
                </button>
              )}
            </div>

            {!caricamento && (
              <span
                className={
                  styles.resultCount
                }
              >
                {
                  prodottiFiltrati.length
                }{" "}
                {prodottiFiltrati.length ===
                1
                  ? "scadenza"
                  : "scadenze"}
              </span>
            )}
          </div>

          {errore && (
            <p className={styles.error}>
              {errore}
            </p>
          )}

          <section className={styles.list}>
            {caricamento ? (
              <div
                className={
                  styles.emptyState
                }
              >
                <div
                  className={styles.loader}
                  aria-hidden="true"
                />

                <h2>
                  Caricamento scadenze
                </h2>

                <p>
                  Attendi qualche secondo.
                </p>
              </div>
            ) : prodottiFiltrati.length ===
              0 ? (
              <div
                className={
                  styles.emptyState
                }
              >
                <span
                  className={
                    styles.emptyIcon
                  }
                  aria-hidden="true"
                >
                  {ricerca ? "⌕" : "📋"}
                </span>

                <h2>
                  {ricerca
                    ? "Nessun prodotto trovato"
                    : "Nessuna scadenza presente"}
                </h2>

                <p>
                  {ricerca
                    ? "Prova a modificare il nome inserito nella ricerca."
                    : "Premi “Nuovo prodotto” per inserire la prima scadenza di questo reparto."}
                </p>
              </div>
            ) : (
              prodottiFiltrati.map(
                (prodotto) => (
                  <ProductCard
                    key={prodotto.id}
                    prodotto={prodotto}
                    eliminazioneInCorso={
                      scadenzaInEliminazione ===
                      prodotto.id
                    }
                    puoRegistrareScaduto={
                      ruolo === "admin"
                    }
                    onModifica={(
                      scadenza
                    ) => {
                      setErrore("");

                      setScadenzaDaModificare(
                        scadenza
                      );
                    }}
                    onElimina={
                      gestisciEliminazione
                    }
                    onRegistraScaduto={
                      apriRegistrazioneScaduto
                    }
                  />
                )
              )
            )}
          </section>
        </div>
      </section>

      <NewProductModal
        reparto={reparto}
        aperto={mostraInserimento}
        onClose={() =>
          setMostraInserimento(false)
        }
        onSaved={caricaProdotti}
      />

      <EditExpiryModal
        aperto={
          scadenzaDaModificare !== null
        }
        scadenza={
          scadenzaDaModificare
        }
        onClose={() =>
          setScadenzaDaModificare(
            null
          )
        }
        onSaved={caricaProdotti}
      />

      <RegisterExpiredModal
        aperto={
          scadenzaDaRegistrare !== null
        }
        scadenza={
          scadenzaDaRegistrare
        }
        onClose={() =>
          setScadenzaDaRegistrare(
            null
          )
        }
        onSaved={caricaProdotti}
      />
    </main>
  );
}