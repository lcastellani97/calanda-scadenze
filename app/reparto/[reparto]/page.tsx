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

import NewProductModal from "@/src/components/modals/NewProductModal";

import {
  leggiScadenzeReparto,
  type ScadenzaAttiva,
} from "@/src/services/scadenze";

import type { Reparto } from "@/src/types/prodotto";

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

function descrizioneScadenza(
  giorni: number
): string {
  if (giorni < 0) {
    const giorniTrascorsi =
      Math.abs(giorni);

    if (giorniTrascorsi === 1) {
      return "Scaduto da 1 giorno";
    }

    return `Scaduto da ${giorniTrascorsi} giorni`;
  }

  if (giorni === 0) {
    return "Scade oggi";
  }

  if (giorni === 1) {
    return "Scade domani";
  }

  return `Scade tra ${giorni} giorni`;
}

export default function RepartoPage() {
  const router = useRouter();
  const params = useParams();

  const repartoParametro = String(
    params.reparto ?? ""
  );

  const repartoValido =
    repartoParametro ===
      "extradoganali" ||
    repartoParametro ===
      "alimentari";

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

  if (!ruolo || !reparto) {
    return null;
  }

  return (
    <main className="department-page">
      <section className="department-container">
        <header className="department-header">
          <button
            type="button"
            className="back-button"
            onClick={() =>
              router.push("/home")
            }
          >
            ← INDIETRO
          </button>

          {ruolo === "admin" && (
            <span className="mini-admin-badge">
              ⚙ ADMIN
            </span>
          )}
        </header>

        <div className="department-heading">
          <div>
            <p className="small-heading">
              REPARTO
            </p>

            <h1>{titolo}</h1>
          </div>

          <button
            type="button"
            className="new-product-button"
            onClick={() =>
              setMostraInserimento(true)
            }
          >
            ＋ NUOVO PRODOTTO
          </button>
        </div>

        <div className="search-container">
          <span className="search-icon">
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
            placeholder="Cerca prodotto..."
            className="search-input"
          />
        </div>

        {errore && (
          <p className="department-error">
            {errore}
          </p>
        )}

        <section className="product-list">
          {caricamento ? (
            <div className="empty-products">
              <span>⌛</span>

              <h2>
                Caricamento prodotti...
              </h2>
            </div>
          ) : prodottiFiltrati.length ===
            0 ? (
            <div className="empty-products">
              <span>📋</span>

              <h2>
                {ricerca
                  ? "Nessun prodotto trovato"
                  : "Nessun prodotto presente"}
              </h2>

              <p>
                {ricerca
                  ? "Prova a modificare il testo della ricerca."
                  : "Premi “Nuovo prodotto” per inserire la prima scadenza del reparto."}
              </p>
            </div>
          ) : (
            prodottiFiltrati.map(
              (prodotto) => {
                const giorni =
                  calcolaGiorniRimanenti(
                    prodotto.dataScadenza
                  );

                return (
                  <button
                    type="button"
                    className="product-card"
                    key={prodotto.id}
                  >
                    <strong>
                      {prodotto.nome}
                    </strong>

                    <span>
                      Scade il{" "}
                      {formattaData(
                        prodotto.dataScadenza
                      )}
                    </span>

                    <span>
                      {descrizioneScadenza(
                        giorni
                      )}
                    </span>
                  </button>
                );
              }
            )
          )}
        </section>
      </section>

      <NewProductModal
        reparto={reparto}
        aperto={mostraInserimento}
        onClose={() =>
          setMostraInserimento(false)
        }
        onSaved={caricaProdotti}
      />
    </main>
  );
}