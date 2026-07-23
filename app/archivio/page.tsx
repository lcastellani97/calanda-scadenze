"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useRouter,
} from "next/navigation";

import {
  formattaNomeReparto,
  REPARTI,
} from "@/src/config/reparti";

import {
  eliminaProdottoScaduto,
  leggiProdottiScaduti,
  type ProdottoScaduto,
} from "@/src/services/archivio";

import type {
  Reparto,
} from "@/src/types/prodotto";

type Ruolo =
  | "personale"
  | "admin"
  | null;

type FiltroReparto =
  | "tutti"
  | Reparto;

function formattaData(
  data: string
): string {
  return new Intl.DateTimeFormat(
    "it-IT"
  ).format(
    new Date(
      `${data}T12:00:00`
    )
  );
}

function formattaDataOra(
  data: string
): string {
  return new Intl.DateTimeFormat(
    "it-IT",
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }
  ).format(new Date(data));
}

function formattaEuro(
  valore: number
): string {
  return new Intl.NumberFormat(
    "it-IT",
    {
      style: "currency",
      currency: "EUR",
    }
  ).format(valore);
}

function creaNomeFile(): string {
  const oggi =
    new Date();

  const anno =
    oggi.getFullYear();

  const mese = String(
    oggi.getMonth() + 1
  ).padStart(2, "0");

  const giorno = String(
    oggi.getDate()
  ).padStart(2, "0");

  return `Archivio_Scaduti_${anno}-${mese}-${giorno}.xlsx`;
}

export default function ArchivioPage() {
  const router =
    useRouter();

  const [
    ruolo,
    setRuolo,
  ] = useState<Ruolo>(null);

  const [
    prodotti,
    setProdotti,
  ] =
    useState<ProdottoScaduto[]>(
      []
    );

  const [
    ricerca,
    setRicerca,
  ] = useState("");

  const [
    filtroReparto,
    setFiltroReparto,
  ] =
    useState<FiltroReparto>(
      "tutti"
    );

  const [
    dataInizio,
    setDataInizio,
  ] = useState("");

  const [
    dataFine,
    setDataFine,
  ] = useState("");

  const [
    caricamento,
    setCaricamento,
  ] = useState(true);

  const [
    esportazione,
    setEsportazione,
  ] = useState(false);

  const [
    eliminazioneId,
    setEliminazioneId,
  ] =
    useState<number | null>(
      null
    );

  const [
    errore,
    setErrore,
  ] = useState("");

  useEffect(() => {
    const ruoloSalvato =
      sessionStorage.getItem(
        "ruolo"
      );

    if (
      ruoloSalvato !==
        "personale" &&
      ruoloSalvato !== "admin"
    ) {
      router.replace("/");
      return;
    }

    setRuolo(ruoloSalvato);
  }, [router]);

  useEffect(() => {
    if (!ruolo) {
      return;
    }

    void caricaArchivio();
  }, [ruolo]);

  async function caricaArchivio() {
    try {
      setCaricamento(true);
      setErrore("");

      const dati =
        await leggiProdottiScaduti();

      setProdotti(dati);
    } catch (error) {
      console.error(
        "Errore caricamento archivio:",
        error
      );

      setErrore(
        error instanceof Error
          ? error.message
          : "Impossibile caricare l’archivio."
      );
    } finally {
      setCaricamento(false);
    }
  }

  async function eliminaRegistrazione(
    prodotto: ProdottoScaduto
  ) {
    if (ruolo !== "admin") {
      setErrore(
        "Solo un amministratore può eliminare una registrazione."
      );

      return;
    }

    if (eliminazioneId !== null) {
      return;
    }

    const confermato =
      window.confirm(
        `Vuoi eliminare definitivamente la registrazione di "${prodotto.nomeProdotto}"?\n\nQuesta operazione non può essere annullata.`
      );

    if (!confermato) {
      return;
    }

    try {
      setEliminazioneId(
        prodotto.id
      );

      setErrore("");

      await eliminaProdottoScaduto(
        prodotto.id
      );

      setProdotti(
        (prodottiAttuali) =>
          prodottiAttuali.filter(
            (elemento) =>
              elemento.id !==
              prodotto.id
          )
      );
    } catch (error) {
      console.error(
        "Errore eliminazione registrazione:",
        error
      );

      setErrore(
        error instanceof Error
          ? error.message
          : "Impossibile eliminare la registrazione."
      );
    } finally {
      setEliminazioneId(null);
    }
  }

  function azzeraFiltri() {
    setRicerca("");
    setFiltroReparto(
      "tutti"
    );
    setDataInizio("");
    setDataFine("");
    setErrore("");
  }

  const intervalloNonValido =
    dataInizio !== "" &&
    dataFine !== "" &&
    dataInizio > dataFine;

  const filtriAttivi =
    ricerca.trim() !== "" ||
    filtroReparto !==
      "tutti" ||
    dataInizio !== "" ||
    dataFine !== "";

  const prodottiFiltrati =
    useMemo(() => {
      if (
        intervalloNonValido
      ) {
        return [];
      }

      const testoRicerca =
        ricerca
          .trim()
          .toLowerCase();

      return prodotti.filter(
        (prodotto) => {
          const nomeCorrispondente =
            prodotto.nomeProdotto
              .toLowerCase()
              .includes(
                testoRicerca
              );

          const repartoCorrispondente =
            filtroReparto ===
              "tutti" ||
            prodotto.reparto ===
              filtroReparto;

          const dopoDataInizio =
            !dataInizio ||
            prodotto.dataScadenza >=
              dataInizio;

          const primaDataFine =
            !dataFine ||
            prodotto.dataScadenza <=
              dataFine;

          return (
            nomeCorrispondente &&
            repartoCorrispondente &&
            dopoDataInizio &&
            primaDataFine
          );
        }
      );
    }, [
      prodotti,
      ricerca,
      filtroReparto,
      dataInizio,
      dataFine,
      intervalloNonValido,
    ]);

  const statistiche =
    useMemo(() => {
      return prodottiFiltrati.reduce(
        (
          totali,
          prodotto
        ) => ({
          registrazioni:
            totali.registrazioni +
            1,

          quantita:
            totali.quantita +
            prodotto.quantitaScaduta,

          valore:
            totali.valore +
            prodotto.valoreTotale,
        }),
        {
          registrazioni: 0,
          quantita: 0,
          valore: 0,
        }
      );
    }, [prodottiFiltrati]);

  async function esportaExcel() {
    if (
      intervalloNonValido
    ) {
      setErrore(
        "La data iniziale non può essere successiva alla data finale."
      );

      return;
    }

    if (
      prodottiFiltrati.length ===
      0
    ) {
      setErrore(
        "Non ci sono prodotti da esportare."
      );

      return;
    }

    try {
      setEsportazione(true);
      setErrore("");

      const XLSX =
        await import("xlsx");

      const righeArchivio =
        prodottiFiltrati.map(
          (prodotto) => ({
            Prodotto:
              prodotto.nomeProdotto,

            Reparto:
              formattaNomeReparto(
                prodotto.reparto
              ),

            Scadenza:
              formattaData(
                prodotto.dataScadenza
              ),

            Quantità:
              prodotto.quantitaScaduta,

            "Prezzo unitario":
              prodotto.prezzoUnitario,

            "Valore totale":
              prodotto.valoreTotale,

            "Registrato il":
              formattaDataOra(
                prodotto.registratoIl
              ),
          })
        );

      const foglioArchivio =
        XLSX.utils.json_to_sheet(
          righeArchivio
        );

      foglioArchivio[
        "!cols"
      ] = [
        { wch: 34 },
        { wch: 18 },
        { wch: 14 },
        { wch: 12 },
        { wch: 18 },
        { wch: 18 },
        { wch: 22 },
      ];

      const intervalloArchivio =
        XLSX.utils.decode_range(
          foglioArchivio[
            "!ref"
          ] ?? "A1:G1"
        );

      for (
        let riga = 1;
        riga <=
        intervalloArchivio.e.r;
        riga += 1
      ) {
        const cellaPrezzo =
          foglioArchivio[
            XLSX.utils.encode_cell(
              {
                r: riga,
                c: 4,
              }
            )
          ];

        const cellaTotale =
          foglioArchivio[
            XLSX.utils.encode_cell(
              {
                r: riga,
                c: 5,
              }
            )
          ];

        if (cellaPrezzo) {
          cellaPrezzo.z =
            "€ #,##0.00";
        }

        if (cellaTotale) {
          cellaTotale.z =
            "€ #,##0.00";
        }
      }

      const righeRiepilogo = [
        [
          "RIEPILOGO ARCHIVIO SCADUTI",
        ],
        [],
        [
          "Filtro reparto",
          filtroReparto ===
          "tutti"
            ? "Tutti i reparti"
            : formattaNomeReparto(
                filtroReparto
              ),
        ],
        [
          "Ricerca applicata",
          ricerca.trim() ||
            "Nessuna",
        ],
        [
          "Scadenza dal",
          dataInizio
            ? formattaData(
                dataInizio
              )
            : "Nessun limite",
        ],
        [
          "Scadenza al",
          dataFine
            ? formattaData(
                dataFine
              )
            : "Nessun limite",
        ],
        [],
        [
          "Registrazioni",
          statistiche.registrazioni,
        ],
        [
          "Pezzi scaduti",
          statistiche.quantita,
        ],
        [
          "Valore totale",
          statistiche.valore,
        ],
        [],
        [
          "Data esportazione",
          formattaDataOra(
            new Date().toISOString()
          ),
        ],
      ];

      const foglioRiepilogo =
        XLSX.utils.aoa_to_sheet(
          righeRiepilogo
        );

      foglioRiepilogo[
        "!cols"
      ] = [
        { wch: 24 },
        { wch: 30 },
      ];

      const cellaValoreRiepilogo =
        foglioRiepilogo[
          "B10"
        ];

      if (
        cellaValoreRiepilogo
      ) {
        cellaValoreRiepilogo.z =
          "€ #,##0.00";
      }

      const cartella =
        XLSX.utils.book_new();

      XLSX.utils.book_append_sheet(
        cartella,
        foglioArchivio,
        "Archivio scaduti"
      );

      XLSX.utils.book_append_sheet(
        cartella,
        foglioRiepilogo,
        "Riepilogo"
      );

      XLSX.writeFile(
        cartella,
        creaNomeFile()
      );
    } catch (error) {
      console.error(
        "Errore esportazione Excel:",
        error
      );

      setErrore(
        "Impossibile creare il file Excel."
      );
    } finally {
      setEsportazione(false);
    }
  }

  if (!ruolo) {
    return null;
  }

  return (
    <main className="app-page">
      <section
        className="home-card"
        style={{
          width:
            "min(1180px, 100%)",
        }}
      >
        <header className="archivio-header">
          <div>
            <button
              type="button"
              className="logout-button"
              onClick={() =>
                router.push(
                  "/amministrazione"
                )
              }
            >
              ← AMMINISTRAZIONE
            </button>

            <h1 className="archivio-title">
              ARCHIVIO SCADUTI
            </h1>

            <p className="archivio-subtitle">
              Prodotti registrati
              come scaduti
            </p>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="excel-button"
              onClick={() =>
                void esportaExcel()
              }
              disabled={
                caricamento ||
                esportazione ||
                eliminazioneId !==
                  null ||
                intervalloNonValido ||
                prodottiFiltrati.length ===
                  0
              }
            >
              📊{" "}
              {esportazione
                ? "ESPORTAZIONE"
                : "ESPORTA EXCEL"}
            </button>

            <button
              type="button"
              className="refresh-button"
              onClick={() =>
                void caricaArchivio()
              }
              disabled={
                caricamento ||
                eliminazioneId !==
                  null
              }
            >
              🔄{" "}
              {caricamento
                ? "CARICAMENTO"
                : "AGGIORNA"}
            </button>
          </div>
        </header>

        <div className="statistics-grid">
          <article className="statistics-card">
            <span className="statistics-label">
              REGISTRAZIONI
            </span>

            <strong className="statistics-value">
              {
                statistiche.registrazioni
              }
            </strong>
          </article>

          <article className="statistics-card">
            <span className="statistics-label">
              PEZZI SCADUTI
            </span>

            <strong className="statistics-value">
              {
                statistiche.quantita
              }
            </strong>
          </article>

          <article className="statistics-card">
            <span className="statistics-label">
              VALORE TOTALE
            </span>

            <strong className="statistics-value">
              {formattaEuro(
                statistiche.valore
              )}
            </strong>
          </article>
        </div>

        <div className="filters-grid">
          <div className="filter-field filter-search">
            <label
              htmlFor="ricerca-prodotto"
              className="filter-label"
            >
              PRODOTTO
            </label>

            <input
              id="ricerca-prodotto"
              type="search"
              value={ricerca}
              onChange={(event) =>
                setRicerca(
                  event.target.value
                )
              }
              placeholder="Cerca un prodotto..."
              className="archive-input"
            />
          </div>

          <div className="filter-field">
            <label
              htmlFor="filtro-reparto"
              className="filter-label"
            >
              REPARTO
            </label>

            <select
              id="filtro-reparto"
              value={filtroReparto}
              onChange={(event) =>
                setFiltroReparto(
                  event.target
                    .value as FiltroReparto
                )
              }
              className="archive-input"
            >
              <option value="tutti">
                Tutti i reparti
              </option>

              {REPARTI.map(
                (reparto) => (
                  <option
                    key={
                      reparto.id
                    }
                    value={
                      reparto.id
                    }
                  >
                    {
                      reparto.nomeBreve
                    }
                  </option>
                )
              )}
            </select>
          </div>

          <div className="filter-field">
            <label
              htmlFor="data-inizio"
              className="filter-label"
            >
              SCADENZA DAL
            </label>

            <input
              id="data-inizio"
              type="date"
              value={dataInizio}
              max={
                dataFine ||
                undefined
              }
              onChange={(event) => {
                setDataInizio(
                  event.target.value
                );

                setErrore("");
              }}
              className="archive-input"
            />
          </div>

          <div className="filter-field">
            <label
              htmlFor="data-fine"
              className="filter-label"
            >
              SCADENZA AL
            </label>

            <input
              id="data-fine"
              type="date"
              value={dataFine}
              min={
                dataInizio ||
                undefined
              }
              onChange={(event) => {
                setDataFine(
                  event.target.value
                );

                setErrore("");
              }}
              className="archive-input"
            />
          </div>

          <div className="filter-field filter-reset">
            <span
              className="filter-label"
              aria-hidden="true"
            >
              FILTRI
            </span>

            <button
              type="button"
              className="reset-button"
              onClick={
                azzeraFiltri
              }
              disabled={
                !filtriAttivi
              }
            >
              AZZERA FILTRI
            </button>
          </div>
        </div>

        {intervalloNonValido && (
          <div className="archive-error">
            La data iniziale non può
            essere successiva alla data
            finale.
          </div>
        )}

        {errore && (
          <div className="archive-error">
            {errore}
          </div>
        )}

        {caricamento ? (
          <div className="archive-empty">
            Caricamento archivio...
          </div>
        ) : prodottiFiltrati.length ===
          0 ? (
          <div className="archive-empty">
            {intervalloNonValido
              ? "Correggi l’intervallo di date selezionato."
              : "Nessun prodotto trovato con i filtri selezionati."}
          </div>
        ) : (
          <div className="table-container">
            <table className="archive-table">
              <thead>
                <tr>
                  <th>Prodotto</th>
                  <th>Reparto</th>
                  <th>Scadenza</th>
                  <th>Quantità</th>

                  <th>
                    Prezzo unitario
                  </th>

                  <th>
                    Valore totale
                  </th>

                  <th>
                    Registrato il
                  </th>

                  {ruolo ===
                    "admin" && (
                    <th>Azioni</th>
                  )}
                </tr>
              </thead>

              <tbody>
                {prodottiFiltrati.map(
                  (prodotto) => {
                    const eliminazioneInCorso =
                      eliminazioneId ===
                      prodotto.id;

                    return (
                      <tr
                        key={
                          prodotto.id
                        }
                      >
                        <td>
                          <strong>
                            {
                              prodotto.nomeProdotto
                            }
                          </strong>
                        </td>

                        <td>
                          {formattaNomeReparto(
                            prodotto.reparto
                          )}
                        </td>

                        <td>
                          {formattaData(
                            prodotto.dataScadenza
                          )}
                        </td>

                        <td>
                          {
                            prodotto.quantitaScaduta
                          }
                        </td>

                        <td>
                          {formattaEuro(
                            prodotto.prezzoUnitario
                          )}
                        </td>

                        <td>
                          <strong>
                            {formattaEuro(
                              prodotto.valoreTotale
                            )}
                          </strong>
                        </td>

                        <td>
                          {formattaDataOra(
                            prodotto.registratoIl
                          )}
                        </td>

                        {ruolo ===
                          "admin" && (
                          <td>
                            <button
                              type="button"
                              className="delete-button"
                              onClick={() =>
                                void eliminaRegistrazione(
                                  prodotto
                                )
                              }
                              disabled={
                                eliminazioneId !==
                                null
                              }
                            >
                              {eliminazioneInCorso
                                ? "ELIMINAZIONE..."
                                : "ELIMINA"}
                            </button>
                          </td>
                        )}
                      </tr>
                    );
                  }
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <style jsx>{`
        .archivio-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 20px;
          flex-wrap: wrap;
        }

        .archivio-title {
          margin: 20px 0 6px;
        }

        .archivio-subtitle {
          margin: 0;
          color: var(--text-muted);
        }

        .header-actions {
          display: flex;
          align-items: center;
          justify-content: flex-end;
          gap: 10px;
          flex-wrap: wrap;
        }

        .refresh-button,
        .excel-button,
        .reset-button,
        .delete-button {
          border: 0;
          font-weight: 800;
          cursor: pointer;
          transition:
            transform 160ms ease,
            box-shadow 160ms ease,
            opacity 160ms ease;
        }

        .refresh-button,
        .excel-button,
        .reset-button {
          min-height: 48px;
          padding: 0 20px;
          border-radius: 12px;
        }

        .refresh-button {
          background: var(--primary);
          color: white;
        }

        .excel-button {
          background: #217346;
          color: white;
        }

        .reset-button {
          width: 100%;
          background: #ede7ef;
          color: var(--text);
          white-space: nowrap;
        }

        .delete-button {
          min-height: 38px;
          padding: 0 14px;
          border-radius: 10px;
          background: #d92d20;
          color: white;
          font-size: 12px;
          white-space: nowrap;
        }

        .refresh-button:hover:not(:disabled),
        .excel-button:hover:not(:disabled),
        .reset-button:hover:not(:disabled),
        .delete-button:hover:not(:disabled) {
          transform: translateY(-1px);
          box-shadow:
            0 8px 18px
            rgba(44, 29, 52, 0.16);
        }

        .refresh-button:disabled,
        .excel-button:disabled,
        .reset-button:disabled,
        .delete-button:disabled {
          cursor: not-allowed;
          opacity: 0.55;
        }

        .statistics-grid {
          display: grid;
          grid-template-columns:
            repeat(
              3,
              minmax(0, 1fr)
            );
          gap: 14px;
          margin-top: 26px;
        }

        .statistics-card {
          padding: 18px;
          border: 1px solid
            var(--border);
          border-radius:
            var(--radius-large);
          background: white;
        }

        .statistics-label {
          display: block;
          color: var(--text-muted);
          font-size: 13px;
          font-weight: 800;
        }

        .statistics-value {
          display: block;
          margin-top: 8px;
          font-size: 28px;
        }

        .filters-grid {
          display: grid;
          grid-template-columns:
            minmax(230px, 1fr)
            minmax(170px, 220px)
            minmax(160px, 190px)
            minmax(160px, 190px)
            minmax(160px, 180px);
          align-items: end;
          gap: 12px;
          margin-top: 22px;
        }

        .filter-field {
          min-width: 0;
        }

        .filter-label {
          display: block;
          min-height: 18px;
          margin: 0 0 7px;
          color: var(--text-muted);
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 0.4px;
        }

        .archive-input {
          width: 100%;
          min-height: 48px;
          padding: 0 15px;
          border: 1px solid
            var(--border);
          border-radius: 12px;
          background: white;
          color: var(--text);
          font-size: 15px;
        }

        .archive-input:focus {
          border-color: var(--primary);
          outline: 3px solid
            rgba(
              130,
              76,
              145,
              0.12
            );
        }

        .archive-error {
          margin-top: 20px;
          padding: 14px 16px;
          border-radius: 12px;
          background: #fff1f1;
          color: #b42318;
          font-weight: 700;
        }

        .archive-empty {
          margin-top: 22px;
          padding: 50px 20px;
          border: 1px dashed
            var(--border);
          border-radius:
            var(--radius-large);
          color: var(--text-muted);
          text-align: center;
        }

        .table-container {
          margin-top: 22px;
          overflow-x: auto;
          border: 1px solid
            var(--border);
          border-radius:
            var(--radius-large);
          background: white;
        }

        .archive-table {
          width: 100%;
          min-width: 1020px;
          border-collapse: collapse;
        }

        .archive-table th {
          padding: 15px 16px;
          background: #f7f4f8;
          color: var(--text-muted);
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 0.4px;
          text-align: left;
          text-transform: uppercase;
          white-space: nowrap;
        }

        .archive-table td {
          padding: 16px;
          border-top: 1px solid
            var(--border);
          color: var(--text);
          font-size: 14px;
          white-space: nowrap;
        }

        @media (max-width: 1100px) {
          .filters-grid {
            grid-template-columns:
              repeat(
                2,
                minmax(0, 1fr)
              );
          }

          .filter-search {
            grid-column: 1 / -1;
          }
        }

        @media (max-width: 760px) {
          .statistics-grid,
          .filters-grid {
            grid-template-columns: 1fr;
          }

          .filter-search {
            grid-column: auto;
          }

          .header-actions {
            width: 100%;
          }

          .refresh-button,
          .excel-button {
            flex: 1;
          }
        }

        @media (max-width: 480px) {
          .header-actions {
            display: grid;
            grid-template-columns: 1fr;
          }

          .refresh-button,
          .excel-button {
            width: 100%;
          }
        }
      `}</style>
    </main>
  );
}