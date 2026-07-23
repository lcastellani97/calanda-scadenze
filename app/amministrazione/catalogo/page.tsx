"use client";

import {
  useEffect,
  useMemo,
  useState,
} from "react";
import { useRouter } from "next/navigation";

import {
  eliminaProdotto,
  leggiCatalogoProdotti,
  modificaProdotto,
  type ProdottoCatalogo,
} from "../../../src/services/prodotti";

import type { Reparto } from "../../../src/types/prodotto";

type FiltroReparto =
  | "tutti"
  | "extradoganali"
  | "alimentari";

type ProdottoInModifica = {
  id: number;
  nome: string;
  reparto: Reparto;
};

function formattaReparto(
  reparto: Reparto
): string {
  if (reparto === "extradoganali") {
    return "Extradoganali";
  }

  return "Alimentari";
}

function formattaData(data: string): string {
  if (!data) {
    return "-";
  }

  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(new Date(data));
}

export default function CatalogoPage() {
  const router = useRouter();

  const [autorizzato, setAutorizzato] =
    useState(false);

  const [prodotti, setProdotti] = useState<
    ProdottoCatalogo[]
  >([]);

  const [ricerca, setRicerca] =
    useState("");

  const [filtroReparto, setFiltroReparto] =
    useState<FiltroReparto>("tutti");

  const [caricamento, setCaricamento] =
    useState(true);

  const [errore, setErrore] =
    useState("");

  const [messaggio, setMessaggio] =
    useState("");

  const [
    prodottoInModifica,
    setProdottoInModifica,
  ] = useState<ProdottoInModifica | null>(
    null
  );

  const [
    prodottoDaEliminare,
    setProdottoDaEliminare,
  ] = useState<ProdottoCatalogo | null>(
    null
  );

  const [
    salvataggioInCorso,
    setSalvataggioInCorso,
  ] = useState(false);

  const [
    eliminazioneInCorso,
    setEliminazioneInCorso,
  ] = useState(false);

  useEffect(() => {
    const ruolo =
      sessionStorage.getItem("ruolo");

    if (ruolo !== "admin") {
      router.replace("/home");
      return;
    }

    setAutorizzato(true);
  }, [router]);

  useEffect(() => {
    if (!autorizzato) {
      return;
    }

    void caricaCatalogo();
  }, [autorizzato]);

  async function caricaCatalogo() {
    try {
      setCaricamento(true);
      setErrore("");

      const dati =
        await leggiCatalogoProdotti();

      setProdotti(dati);
    } catch (error) {
      console.error(
        "Errore caricamento catalogo:",
        error
      );

      setErrore(
        error instanceof Error
          ? error.message
          : "Impossibile caricare il catalogo."
      );
    } finally {
      setCaricamento(false);
    }
  }

  function apriModifica(
    prodotto: ProdottoCatalogo
  ) {
    setErrore("");
    setMessaggio("");

    setProdottoInModifica({
      id: prodotto.id,
      nome: prodotto.nome,
      reparto: prodotto.reparto,
    });
  }

  function chiudiModifica() {
    if (salvataggioInCorso) {
      return;
    }

    setProdottoInModifica(null);
  }

  async function salvaModifica() {
    if (!prodottoInModifica) {
      return;
    }

    try {
      setSalvataggioInCorso(true);
      setErrore("");
      setMessaggio("");

      await modificaProdotto({
        id: prodottoInModifica.id,
        nome: prodottoInModifica.nome,
        reparto:
          prodottoInModifica.reparto,
      });

      setProdottoInModifica(null);

      setMessaggio(
        "Prodotto modificato correttamente."
      );

      await caricaCatalogo();
    } catch (error) {
      console.error(
        "Errore modifica prodotto:",
        error
      );

      setErrore(
        error instanceof Error
          ? error.message
          : "Impossibile modificare il prodotto."
      );
    } finally {
      setSalvataggioInCorso(false);
    }
  }

  function chiediEliminazione(
    prodotto: ProdottoCatalogo
  ) {
    setErrore("");
    setMessaggio("");
    setProdottoDaEliminare(prodotto);
  }

  function chiudiEliminazione() {
    if (eliminazioneInCorso) {
      return;
    }

    setProdottoDaEliminare(null);
  }

  async function confermaEliminazione() {
    if (!prodottoDaEliminare) {
      return;
    }

    try {
      setEliminazioneInCorso(true);
      setErrore("");
      setMessaggio("");

      await eliminaProdotto(
        prodottoDaEliminare.id
      );

      setProdottoDaEliminare(null);

      setMessaggio(
        "Prodotto eliminato definitivamente."
      );

      await caricaCatalogo();
    } catch (error) {
      console.error(
        "Errore eliminazione prodotto:",
        error
      );

      setProdottoDaEliminare(null);

      setErrore(
        error instanceof Error
          ? error.message
          : "Impossibile eliminare il prodotto."
      );
    } finally {
      setEliminazioneInCorso(false);
    }
  }

  const prodottiFiltrati = useMemo(() => {
    const testoRicerca = ricerca
      .trim()
      .toLowerCase();

    return prodotti.filter((prodotto) => {
      const nomeCorrispondente =
        prodotto.nome
          .toLowerCase()
          .includes(testoRicerca);

      const repartoCorrispondente =
        filtroReparto === "tutti" ||
        prodotto.reparto === filtroReparto;

      return (
        nomeCorrispondente &&
        repartoCorrispondente
      );
    });
  }, [
    prodotti,
    ricerca,
    filtroReparto,
  ]);

  if (!autorizzato) {
    return null;
  }

  return (
    <main className="app-page">
      <section className="home-card catalogo-card">
        <header className="catalogo-header">
          <div>
            <button
              type="button"
              className="back-button"
              onClick={() =>
                router.push(
                  "/amministrazione"
                )
              }
            >
              <span aria-hidden="true">
                ←
              </span>

              <span>AMMINISTRAZIONE</span>
            </button>

            <h1 className="catalogo-title">
              CATALOGO PRODOTTI
            </h1>

            <p className="catalogo-subtitle">
              Modifica, sposta o elimina i
              prodotti presenti nel catalogo
            </p>
          </div>

          <button
            type="button"
            className="refresh-button"
            onClick={() =>
              void caricaCatalogo()
            }
            disabled={caricamento}
          >
            <span aria-hidden="true">
              🔄
            </span>

            <span>
              {caricamento
                ? "CARICAMENTO"
                : "AGGIORNA"}
            </span>
          </button>
        </header>

        <div className="summary-row">
          <div className="summary-card">
            <span className="summary-label">
              PRODOTTI TOTALI
            </span>

            <strong className="summary-value">
              {prodotti.length}
            </strong>
          </div>

          <div className="summary-card">
            <span className="summary-label">
              RISULTATI VISIBILI
            </span>

            <strong className="summary-value">
              {prodottiFiltrati.length}
            </strong>
          </div>
        </div>

        <div className="filters-grid">
          <input
            type="search"
            value={ricerca}
            onChange={(event) =>
              setRicerca(event.target.value)
            }
            placeholder="Cerca un prodotto..."
            className="catalogo-input"
          />

          <select
            value={filtroReparto}
            onChange={(event) =>
              setFiltroReparto(
                event.target
                  .value as FiltroReparto
              )
            }
            className="catalogo-input"
          >
            <option value="tutti">
              Tutti i reparti
            </option>

            <option value="extradoganali">
              Extradoganali
            </option>

            <option value="alimentari">
              Alimentari
            </option>
          </select>
        </div>

        {messaggio && (
          <div className="success-message">
            {messaggio}
          </div>
        )}

        {errore && (
          <div className="error-message">
            {errore}
          </div>
        )}

        {caricamento ? (
          <div className="empty-state">
            Caricamento catalogo...
          </div>
        ) : prodottiFiltrati.length === 0 ? (
          <div className="empty-state">
            Nessun prodotto trovato.
          </div>
        ) : (
          <div className="products-list">
            {prodottiFiltrati.map(
              (prodotto) => (
                <article
                  key={prodotto.id}
                  className="product-row"
                >
                  <div className="product-main">
                    <strong className="product-name">
                      {prodotto.nome}
                    </strong>

                    <div className="product-details">
                      <span
                        className={`department-badge ${prodotto.reparto}`}
                      >
                        {formattaReparto(
                          prodotto.reparto
                        )}
                      </span>

                      <span className="expiry-count">
                        {prodotto.numeroScadenze ===
                        1
                          ? "1 scadenza attiva"
                          : `${prodotto.numeroScadenze} scadenze attive`}
                      </span>

                      <span className="created-date">
                        Inserito il{" "}
                        {formattaData(
                          prodotto.creatoIl
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="product-actions">
                    <button
                      type="button"
                      className="edit-button"
                      onClick={() =>
                        apriModifica(prodotto)
                      }
                      aria-label={`Modifica ${prodotto.nome}`}
                      title="Modifica prodotto"
                    >
                      ✏️
                    </button>

                    <button
                      type="button"
                      className="delete-button"
                      onClick={() =>
                        chiediEliminazione(
                          prodotto
                        )
                      }
                      aria-label={`Elimina ${prodotto.nome}`}
                      title="Elimina prodotto"
                    >
                      🗑️
                    </button>
                  </div>
                </article>
              )
            )}
          </div>
        )}
      </section>

      {prodottoInModifica && (
        <div
          className="modal-overlay"
          onMouseDown={chiudiModifica}
        >
          <section
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="titolo-modifica"
            onMouseDown={(event) =>
              event.stopPropagation()
            }
          >
            <div className="modal-header">
              <div>
                <span className="modal-icon">
                  ✏️
                </span>

                <h2 id="titolo-modifica">
                  Modifica prodotto
                </h2>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={chiudiModifica}
                disabled={salvataggioInCorso}
                aria-label="Chiudi"
              >
                ×
              </button>
            </div>

            <label className="field-group">
              <span>Nome prodotto</span>

              <input
                type="text"
                value={
                  prodottoInModifica.nome
                }
                onChange={(event) =>
                  setProdottoInModifica(
                    (prodotto) =>
                      prodotto
                        ? {
                            ...prodotto,
                            nome: event.target
                              .value,
                          }
                        : null
                  )
                }
                disabled={salvataggioInCorso}
                autoFocus
              />
            </label>

            <label className="field-group">
              <span>Reparto</span>

              <select
                value={
                  prodottoInModifica.reparto
                }
                onChange={(event) =>
                  setProdottoInModifica(
                    (prodotto) =>
                      prodotto
                        ? {
                            ...prodotto,
                            reparto:
                              event.target
                                .value as Reparto,
                          }
                        : null
                  )
                }
                disabled={salvataggioInCorso}
              >
                <option value="extradoganali">
                  Extradoganali
                </option>

                <option value="alimentari">
                  Alimentari
                </option>
              </select>
            </label>

            <div className="modal-actions">
              <button
                type="button"
                className="cancel-button"
                onClick={chiudiModifica}
                disabled={salvataggioInCorso}
              >
                ANNULLA
              </button>

              <button
                type="button"
                className="confirm-button"
                onClick={() =>
                  void salvaModifica()
                }
                disabled={salvataggioInCorso}
              >
                {salvataggioInCorso
                  ? "SALVATAGGIO..."
                  : "SALVA MODIFICHE"}
              </button>
            </div>
          </section>
        </div>
      )}

      {prodottoDaEliminare && (
        <div
          className="modal-overlay"
          onMouseDown={chiudiEliminazione}
        >
          <section
            className="modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="titolo-eliminazione"
            onMouseDown={(event) =>
              event.stopPropagation()
            }
          >
            <div className="modal-header">
              <div>
                <span className="modal-icon">
                  🗑️
                </span>

                <h2 id="titolo-eliminazione">
                  Elimina prodotto
                </h2>
              </div>

              <button
                type="button"
                className="modal-close"
                onClick={chiudiEliminazione}
                disabled={
                  eliminazioneInCorso
                }
                aria-label="Chiudi"
              >
                ×
              </button>
            </div>

            <p className="delete-question">
              Vuoi eliminare definitivamente:
            </p>

            <strong className="delete-product-name">
              {prodottoDaEliminare.nome}
            </strong>

            {prodottoDaEliminare.numeroScadenze >
            0 ? (
              <div className="delete-warning">
                ⚠️ Questo prodotto possiede{" "}
                {prodottoDaEliminare.numeroScadenze ===
                1
                  ? "1 scadenza attiva"
                  : `${prodottoDaEliminare.numeroScadenze} scadenze attive`}
                .
                <br />
                Prima di eliminarlo devi
                rimuovere o registrare tutte le
                scadenze.
              </div>
            ) : (
              <div className="delete-warning">
                Questa operazione è definitiva e
                non può essere annullata.
              </div>
            )}

            <div className="modal-actions">
              <button
                type="button"
                className="cancel-button"
                onClick={chiudiEliminazione}
                disabled={
                  eliminazioneInCorso
                }
              >
                ANNULLA
              </button>

              <button
                type="button"
                className="danger-button"
                onClick={() =>
                  void confermaEliminazione()
                }
                disabled={
                  eliminazioneInCorso ||
                  prodottoDaEliminare.numeroScadenze >
                    0
                }
              >
                {eliminazioneInCorso
                  ? "ELIMINAZIONE..."
                  : "ELIMINA"}
              </button>
            </div>
          </section>
        </div>
      )}

      <style jsx>{`
        .catalogo-card {
          width: min(1000px, 100%);
        }

        .catalogo-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 20px;
          flex-wrap: wrap;
        }

        .back-button,
        .refresh-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          min-height: 44px;
          padding: 0 16px;
          border-radius: 12px;
          font-size: 13px;
          font-weight: 800;
          letter-spacing: 0.3px;
          cursor: pointer;
          transition:
            transform 0.16s ease,
            box-shadow 0.16s ease;
        }

        .back-button {
          border: 1px solid var(--border);
          background: white;
          color: var(--text);
        }

        .refresh-button {
          border: 0;
          background: var(--primary);
          color: white;
        }

        .back-button:hover,
        .refresh-button:hover:not(
            :disabled
          ) {
          transform: translateY(-1px);
          box-shadow: 0 8px 20px
            rgba(40, 25, 48, 0.12);
        }

        .refresh-button:disabled {
          cursor: not-allowed;
          opacity: 0.6;
        }

        .catalogo-title {
          margin: 22px 0 6px;
        }

        .catalogo-subtitle {
          margin: 0;
          color: var(--text-muted);
          line-height: 1.45;
        }

        .summary-row {
          display: grid;
          grid-template-columns:
            repeat(2, minmax(0, 1fr));
          gap: 14px;
          margin-top: 26px;
        }

        .summary-card {
          padding: 18px;
          border: 1px solid var(--border);
          border-radius:
            var(--radius-large);
          background: white;
        }

        .summary-label {
          display: block;
          color: var(--text-muted);
          font-size: 12px;
          font-weight: 800;
          letter-spacing: 0.4px;
        }

        .summary-value {
          display: block;
          margin-top: 8px;
          font-size: 28px;
        }

        .filters-grid {
          display: grid;
          grid-template-columns:
            minmax(0, 1fr) 230px;
          gap: 12px;
          margin-top: 20px;
        }

        .catalogo-input {
          width: 100%;
          min-height: 48px;
          padding: 0 15px;
          border: 1px solid var(--border);
          border-radius: 12px;
          background: white;
          color: var(--text);
          font-size: 15px;
          outline: none;
        }

        .catalogo-input:focus {
          border-color: var(--primary);
          box-shadow: 0 0 0 3px
            rgba(92, 53, 111, 0.12);
        }

        .success-message,
        .error-message {
          margin-top: 18px;
          padding: 14px 16px;
          border-radius: 12px;
          font-weight: 700;
        }

        .success-message {
          background: #e8f8ee;
          color: #267546;
        }

        .error-message {
          background: #fff0f0;
          color: #b42318;
        }

        .empty-state {
          margin-top: 22px;
          padding: 50px 20px;
          border: 1px dashed var(--border);
          border-radius:
            var(--radius-large);
          color: var(--text-muted);
          text-align: center;
        }

        .products-list {
          display: grid;
          gap: 12px;
          margin-top: 22px;
        }

        .product-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 18px;
          padding: 18px;
          border: 1px solid var(--border);
          border-radius:
            var(--radius-large);
          background: white;
          box-shadow: 0 5px 18px
            rgba(35, 25, 43, 0.05);
        }

        .product-main {
          min-width: 0;
        }

        .product-name {
          display: block;
          overflow: hidden;
          font-size: 17px;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .product-details {
          display: flex;
          align-items: center;
          flex-wrap: wrap;
          gap: 8px 12px;
          margin-top: 9px;
        }

        .department-badge {
          padding: 5px 10px;
          border-radius: 999px;
          font-size: 11px;
          font-weight: 800;
          text-transform: uppercase;
        }

        .department-badge.extradoganali {
          background: #ede4f3;
          color: #603a72;
        }

        .department-badge.alimentari {
          background: #fff0d9;
          color: #9a5a00;
        }

        .expiry-count,
        .created-date {
          color: var(--text-muted);
          font-size: 13px;
        }

        .product-actions {
          display: flex;
          flex-shrink: 0;
          align-items: center;
          gap: 8px;
        }

        .edit-button,
        .delete-button {
          display: grid;
          width: 44px;
          height: 44px;
          place-items: center;
          border: 0;
          border-radius: 12px;
          font-size: 18px;
          cursor: pointer;
          transition: transform 0.15s ease;
        }

        .edit-button {
          background: #eee6f3;
        }

        .delete-button {
          background: #fde8e8;
        }

        .edit-button:hover,
        .delete-button:hover {
          transform: scale(1.05);
        }

        .modal-overlay {
          position: fixed;
          z-index: 1000;
          inset: 0;
          display: grid;
          place-items: center;
          padding: 20px;
          background: rgba(20, 12, 24, 0.55);
          backdrop-filter: blur(4px);
        }

        .modal-card {
          width: min(500px, 100%);
          padding: 24px;
          border-radius: 22px;
          background: white;
          box-shadow: 0 24px 70px
            rgba(20, 12, 24, 0.3);
        }

        .modal-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 16px;
        }

        .modal-header h2 {
          margin: 8px 0 0;
          font-size: 22px;
        }

        .modal-icon {
          font-size: 28px;
        }

        .modal-close {
          width: 40px;
          height: 40px;
          border: 0;
          border-radius: 10px;
          background: #f1edf3;
          color: var(--text);
          font-size: 25px;
          cursor: pointer;
        }

        .field-group {
          display: grid;
          gap: 8px;
          margin-top: 20px;
        }

        .field-group span {
          font-size: 13px;
          font-weight: 800;
        }

        .field-group input,
        .field-group select {
          width: 100%;
          min-height: 48px;
          padding: 0 14px;
          border: 1px solid var(--border);
          border-radius: 12px;
          background: white;
          color: var(--text);
          font-size: 15px;
        }

        .delete-question {
          margin: 22px 0 8px;
          color: var(--text-muted);
        }

        .delete-product-name {
          display: block;
          font-size: 20px;
        }

        .delete-warning {
          margin-top: 18px;
          padding: 14px;
          border-radius: 12px;
          background: #fff4df;
          color: #8a5700;
          font-size: 14px;
          font-weight: 700;
          line-height: 1.5;
        }

        .modal-actions {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          margin-top: 24px;
        }

        .cancel-button,
        .confirm-button,
        .danger-button {
          min-height: 48px;
          border: 0;
          border-radius: 12px;
          font-weight: 800;
          cursor: pointer;
        }

        .cancel-button {
          background: #efebf1;
          color: var(--text);
        }

        .confirm-button {
          background: var(--primary);
          color: white;
        }

        .danger-button {
          background: #c93636;
          color: white;
        }

        .cancel-button:disabled,
        .confirm-button:disabled,
        .danger-button:disabled {
          cursor: not-allowed;
          opacity: 0.55;
        }

        @media (max-width: 700px) {
          .summary-row,
          .filters-grid {
            grid-template-columns: 1fr;
          }

          .refresh-button {
            width: 100%;
          }

          .product-row {
            align-items: flex-start;
          }

          .product-details {
            align-items: flex-start;
            flex-direction: column;
          }
        }

        @media (max-width: 480px) {
          .product-row {
            flex-direction: column;
          }

          .product-actions {
            width: 100%;
          }

          .edit-button,
          .delete-button {
            width: 100%;
          }

          .modal-actions {
            grid-template-columns: 1fr;
          }
        }
      `}</style>
    </main>
  );
}