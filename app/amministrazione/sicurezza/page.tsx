"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import {
  cambiaPasswordAmministratore,
  cambiaPinPersonale,
} from "../../../src/services/sicurezza";

type StatoMessaggio = {
  tipo: "successo" | "errore";
  testo: string;
} | null;

export default function SicurezzaPage() {
  const router = useRouter();

  const [autorizzato, setAutorizzato] = useState(false);

  const [pinAttuale, setPinAttuale] = useState("");
  const [nuovoPin, setNuovoPin] = useState("");
  const [confermaPin, setConfermaPin] = useState("");

  const [passwordAttuale, setPasswordAttuale] = useState("");
  const [nuovaPassword, setNuovaPassword] = useState("");
  const [confermaPassword, setConfermaPassword] = useState("");

  const [mostraPasswordAttuale, setMostraPasswordAttuale] =
    useState(false);

  const [mostraNuovaPassword, setMostraNuovaPassword] =
    useState(false);

  const [mostraConfermaPassword, setMostraConfermaPassword] =
    useState(false);

  const [salvataggioPin, setSalvataggioPin] = useState(false);

  const [salvataggioPassword, setSalvataggioPassword] =
    useState(false);

  const [messaggioPin, setMessaggioPin] =
    useState<StatoMessaggio>(null);

  const [messaggioPassword, setMessaggioPassword] =
    useState<StatoMessaggio>(null);

  useEffect(() => {
    const ruolo = sessionStorage.getItem("ruolo");

    if (ruolo !== "admin") {
      router.replace("/");
      return;
    }

    setAutorizzato(true);
  }, [router]);

  function gestisciCampoPin(
    valore: string,
    aggiorna: (valore: string) => void
  ) {
    aggiorna(
      valore
        .replace(/\D/g, "")
        .slice(0, 4)
    );
  }

  async function gestisciCambioPin(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (salvataggioPin) {
      return;
    }

    setMessaggioPin(null);

    if (!/^\d{4}$/.test(pinAttuale)) {
      setMessaggioPin({
        tipo: "errore",
        testo: "Il PIN attuale deve contenere 4 cifre.",
      });

      return;
    }

    if (!/^\d{4}$/.test(nuovoPin)) {
      setMessaggioPin({
        tipo: "errore",
        testo: "Il nuovo PIN deve contenere 4 cifre.",
      });

      return;
    }

    if (nuovoPin !== confermaPin) {
      setMessaggioPin({
        tipo: "errore",
        testo: "La conferma del nuovo PIN non corrisponde.",
      });

      return;
    }

    if (pinAttuale === nuovoPin) {
      setMessaggioPin({
        tipo: "errore",
        testo: "Il nuovo PIN deve essere diverso da quello attuale.",
      });

      return;
    }

    try {
      setSalvataggioPin(true);

      const risultato = await cambiaPinPersonale(
        pinAttuale,
        nuovoPin
      );

      if (!risultato.successo) {
        setMessaggioPin({
          tipo: "errore",
          testo: risultato.messaggio,
        });

        return;
      }

      setMessaggioPin({
        tipo: "successo",
        testo: risultato.messaggio,
      });

      setPinAttuale("");
      setNuovoPin("");
      setConfermaPin("");
    } finally {
      setSalvataggioPin(false);
    }
  }

  async function gestisciCambioPassword(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (salvataggioPassword) {
      return;
    }

    setMessaggioPassword(null);

    if (!passwordAttuale.trim()) {
      setMessaggioPassword({
        tipo: "errore",
        testo: "Inserisci la password amministratore attuale.",
      });

      return;
    }

    if (nuovaPassword.length < 8) {
      setMessaggioPassword({
        tipo: "errore",
        testo:
          "La nuova password deve contenere almeno 8 caratteri.",
      });

      return;
    }

    if (nuovaPassword !== confermaPassword) {
      setMessaggioPassword({
        tipo: "errore",
        testo:
          "La conferma della nuova password non corrisponde.",
      });

      return;
    }

    if (passwordAttuale === nuovaPassword) {
      setMessaggioPassword({
        tipo: "errore",
        testo:
          "La nuova password deve essere diversa da quella attuale.",
      });

      return;
    }

    try {
      setSalvataggioPassword(true);

      const risultato =
        await cambiaPasswordAmministratore(
          passwordAttuale,
          nuovaPassword
        );

      if (!risultato.successo) {
        setMessaggioPassword({
          tipo: "errore",
          testo: risultato.messaggio,
        });

        return;
      }

      setMessaggioPassword({
        tipo: "successo",
        testo: risultato.messaggio,
      });

      setPasswordAttuale("");
      setNuovaPassword("");
      setConfermaPassword("");

      setMostraPasswordAttuale(false);
      setMostraNuovaPassword(false);
      setMostraConfermaPassword(false);
    } finally {
      setSalvataggioPassword(false);
    }
  }

  function eseguiLogout() {
    sessionStorage.clear();
    router.replace("/");
  }

  if (!autorizzato) {
    return (
      <main className="security-loading">
        <p>Verifica accesso...</p>
      </main>
    );
  }

  return (
    <main className="security-page">
      <section className="security-container">
        <header className="security-header">
          <div>
            <p className="security-eyebrow">
              AMMINISTRAZIONE
            </p>

            <h1>Sicurezza</h1>

            <p className="security-subtitle">
              Modifica il PIN condiviso del personale e la password
              amministratore.
            </p>
          </div>

          <button
            type="button"
            className="back-button"
            onClick={() => router.push("/amministrazione")}
          >
            ← Indietro
          </button>
        </header>

        <section className="security-grid">
          <article className="security-card">
            <div className="card-heading">
              <span className="card-icon">🔢</span>

              <div>
                <h2>PIN personale</h2>

                <p>
                  Il PIN è unico e viene utilizzato da tutto il
                  personale.
                </p>
              </div>
            </div>

            <form onSubmit={gestisciCambioPin}>
              <label htmlFor="pin-attuale">
                PIN attuale
              </label>

              <input
                id="pin-attuale"
                type="password"
                inputMode="numeric"
                autoComplete="current-password"
                maxLength={4}
                value={pinAttuale}
                onChange={(event) =>
                  gestisciCampoPin(
                    event.target.value,
                    setPinAttuale
                  )
                }
                placeholder="4 cifre"
                disabled={salvataggioPin}
              />

              <label htmlFor="nuovo-pin">
                Nuovo PIN
              </label>

              <input
                id="nuovo-pin"
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                maxLength={4}
                value={nuovoPin}
                onChange={(event) =>
                  gestisciCampoPin(
                    event.target.value,
                    setNuovoPin
                  )
                }
                placeholder="4 cifre"
                disabled={salvataggioPin}
              />

              <label htmlFor="conferma-pin">
                Conferma nuovo PIN
              </label>

              <input
                id="conferma-pin"
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                maxLength={4}
                value={confermaPin}
                onChange={(event) =>
                  gestisciCampoPin(
                    event.target.value,
                    setConfermaPin
                  )
                }
                placeholder="Ripeti il nuovo PIN"
                disabled={salvataggioPin}
              />

              <button
                type="submit"
                className="primary-button"
                disabled={salvataggioPin}
              >
                {salvataggioPin
                  ? "SALVATAGGIO..."
                  : "CAMBIA PIN"}
              </button>
            </form>

            {messaggioPin && (
              <p
                className={`status-message ${
                  messaggioPin.tipo === "successo"
                    ? "success"
                    : "error"
                }`}
              >
                {messaggioPin.testo}
              </p>
            )}
          </article>

          <article className="security-card">
            <div className="card-heading">
              <span className="card-icon">🔐</span>

              <div>
                <h2>Password amministratore</h2>

                <p>
                  La password deve contenere almeno 8 caratteri.
                </p>
              </div>
            </div>

            <form onSubmit={gestisciCambioPassword}>
              <label htmlFor="password-attuale">
                Password attuale
              </label>

              <div className="password-field">
                <input
                  id="password-attuale"
                  type={
                    mostraPasswordAttuale
                      ? "text"
                      : "password"
                  }
                  autoComplete="current-password"
                  value={passwordAttuale}
                  onChange={(event) =>
                    setPasswordAttuale(event.target.value)
                  }
                  placeholder="Password attuale"
                  disabled={salvataggioPassword}
                />

                <button
                  type="button"
                  onClick={() =>
                    setMostraPasswordAttuale(
                      (valore) => !valore
                    )
                  }
                  disabled={salvataggioPassword}
                  aria-label={
                    mostraPasswordAttuale
                      ? "Nascondi password attuale"
                      : "Mostra password attuale"
                  }
                  title={
                    mostraPasswordAttuale
                      ? "Nascondi password attuale"
                      : "Mostra password attuale"
                  }
                >
                  {mostraPasswordAttuale ? "🙈" : "👁️"}
                </button>
              </div>

              <label htmlFor="nuova-password">
                Nuova password
              </label>

              <div className="password-field">
                <input
                  id="nuova-password"
                  type={
                    mostraNuovaPassword
                      ? "text"
                      : "password"
                  }
                  autoComplete="new-password"
                  value={nuovaPassword}
                  onChange={(event) =>
                    setNuovaPassword(event.target.value)
                  }
                  placeholder="Almeno 8 caratteri"
                  disabled={salvataggioPassword}
                />

                <button
                  type="button"
                  onClick={() =>
                    setMostraNuovaPassword(
                      (valore) => !valore
                    )
                  }
                  disabled={salvataggioPassword}
                  aria-label={
                    mostraNuovaPassword
                      ? "Nascondi nuova password"
                      : "Mostra nuova password"
                  }
                  title={
                    mostraNuovaPassword
                      ? "Nascondi nuova password"
                      : "Mostra nuova password"
                  }
                >
                  {mostraNuovaPassword ? "🙈" : "👁️"}
                </button>
              </div>

              <label htmlFor="conferma-password">
                Conferma nuova password
              </label>

              <div className="password-field">
                <input
                  id="conferma-password"
                  type={
                    mostraConfermaPassword
                      ? "text"
                      : "password"
                  }
                  autoComplete="new-password"
                  value={confermaPassword}
                  onChange={(event) =>
                    setConfermaPassword(event.target.value)
                  }
                  placeholder="Ripeti la nuova password"
                  disabled={salvataggioPassword}
                />

                <button
                  type="button"
                  onClick={() =>
                    setMostraConfermaPassword(
                      (valore) => !valore
                    )
                  }
                  disabled={salvataggioPassword}
                  aria-label={
                    mostraConfermaPassword
                      ? "Nascondi conferma password"
                      : "Mostra conferma password"
                  }
                  title={
                    mostraConfermaPassword
                      ? "Nascondi conferma password"
                      : "Mostra conferma password"
                  }
                >
                  {mostraConfermaPassword ? "🙈" : "👁️"}
                </button>
              </div>

              <button
                type="submit"
                className="primary-button"
                disabled={salvataggioPassword}
              >
                {salvataggioPassword
                  ? "SALVATAGGIO..."
                  : "CAMBIA PASSWORD"}
              </button>
            </form>

            {messaggioPassword && (
              <p
                className={`status-message ${
                  messaggioPassword.tipo === "successo"
                    ? "success"
                    : "error"
                }`}
              >
                {messaggioPassword.testo}
              </p>
            )}
          </article>
        </section>

        <section className="logout-section">
          <div>
            <h2>Termina sessione amministratore</h2>

            <p>
              Torna alla schermata iniziale e rimuove il ruolo salvato
              nel browser.
            </p>
          </div>

          <button
            type="button"
            className="logout-button"
            onClick={eseguiLogout}
          >
            ESCI
          </button>
        </section>
      </section>

      <style jsx>{`
        .security-page {
          min-height: 100vh;
          padding: 32px 20px;
          background:
            radial-gradient(
              circle at top left,
              rgba(143, 92, 170, 0.16),
              transparent 34%
            ),
            #f6f3f8;
        }

        .security-loading {
          display: grid;
          min-height: 100vh;
          place-items: center;
          background: #f6f3f8;
          color: #56366a;
          font-weight: 700;
        }

        .security-container {
          width: min(1080px, 100%);
          margin: 0 auto;
        }

        .security-header {
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 24px;
          margin-bottom: 28px;
        }

        .security-eyebrow {
          margin: 0 0 6px;
          color: #8b5ca7;
          font-size: 13px;
          font-weight: 800;
          letter-spacing: 0.12em;
        }

        .security-header h1 {
          margin: 0;
          color: #382144;
          font-size: clamp(32px, 5vw, 48px);
        }

        .security-subtitle {
          max-width: 680px;
          margin: 10px 0 0;
          color: #725f7d;
          line-height: 1.6;
        }

        .back-button {
          flex-shrink: 0;
          padding: 12px 16px;
          border: 1px solid #d7c7df;
          border-radius: 12px;
          background: white;
          color: #56366a;
          font-weight: 800;
          cursor: pointer;
        }

        .security-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 22px;
        }

        .security-card {
          padding: 26px;
          border: 1px solid rgba(126, 86, 145, 0.16);
          border-radius: 22px;
          background: rgba(255, 255, 255, 0.92);
          box-shadow: 0 18px 45px rgba(77, 49, 91, 0.1);
        }

        .card-heading {
          display: flex;
          gap: 14px;
          margin-bottom: 24px;
        }

        .card-icon {
          display: grid;
          width: 48px;
          height: 48px;
          flex-shrink: 0;
          place-items: center;
          border-radius: 14px;
          background: #f0e7f4;
          font-size: 24px;
        }

        .card-heading h2 {
          margin: 0;
          color: #422650;
          font-size: 22px;
        }

        .card-heading p {
          margin: 6px 0 0;
          color: #7b6a84;
          line-height: 1.5;
        }

        form {
          display: grid;
          gap: 10px;
        }

        label {
          margin-top: 6px;
          color: #51325f;
          font-size: 14px;
          font-weight: 800;
        }

        input {
          width: 100%;
          min-height: 50px;
          padding: 0 15px;
          border: 1px solid #d8cadf;
          border-radius: 12px;
          outline: none;
          background: white;
          color: #2e1d35;
          font-size: 16px;
          transition:
            border-color 0.2s ease,
            box-shadow 0.2s ease;
        }

        input:focus {
          border-color: #8b5ca7;
          box-shadow: 0 0 0 4px rgba(139, 92, 167, 0.12);
        }

        input:disabled {
          cursor: not-allowed;
          opacity: 0.65;
        }

        .password-field {
          position: relative;
        }

        .password-field input {
          padding-right: 58px;
        }

        .password-field button {
          position: absolute;
          top: 50%;
          right: 7px;
          display: grid;
          width: 42px;
          height: 42px;
          place-items: center;
          padding: 0;
          border: 0;
          border-radius: 10px;
          background: transparent;
          font-size: 19px;
          cursor: pointer;
          transform: translateY(-50%);
        }

        .password-field button:hover {
          background: #f0e7f4;
        }

        .primary-button {
          min-height: 50px;
          margin-top: 12px;
          border: 0;
          border-radius: 13px;
          background: #6f4383;
          color: white;
          font-weight: 900;
          letter-spacing: 0.03em;
          cursor: pointer;
        }

        .primary-button:hover {
          background: #5c356e;
        }

        .primary-button:disabled {
          cursor: not-allowed;
          opacity: 0.65;
        }

        .status-message {
          margin: 18px 0 0;
          padding: 12px 14px;
          border-radius: 12px;
          font-weight: 700;
          line-height: 1.45;
        }

        .status-message.success {
          border: 1px solid #acd8ba;
          background: #edf9f1;
          color: #27643a;
        }

        .status-message.error {
          border: 1px solid #e4b5bc;
          background: #fff0f2;
          color: #9b2f3d;
        }

        .logout-section {
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 24px;
          margin-top: 22px;
          padding: 22px 24px;
          border: 1px solid #e1c8cd;
          border-radius: 18px;
          background: #fff8f9;
        }

        .logout-section h2 {
          margin: 0;
          color: #6c2732;
          font-size: 19px;
        }

        .logout-section p {
          margin: 6px 0 0;
          color: #8b6369;
        }

        .logout-button {
          flex-shrink: 0;
          padding: 13px 22px;
          border: 0;
          border-radius: 12px;
          background: #aa3e4e;
          color: white;
          font-weight: 900;
          cursor: pointer;
        }

        @media (max-width: 780px) {
          .security-page {
            padding: 22px 14px;
          }

          .security-header {
            flex-direction: column;
          }

          .security-grid {
            grid-template-columns: 1fr;
          }

          .back-button {
            width: 100%;
          }

          .logout-section {
            align-items: stretch;
            flex-direction: column;
          }

          .logout-button {
            width: 100%;
          }
        }
      `}</style>
    </main>
  );
}