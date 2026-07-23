"use client";

import Image from "next/image";
import {
  FormEvent,
  useState,
} from "react";
import { useRouter } from "next/navigation";

import { supabase } from "../src/lib/supabase";

export default function LoginPage() {
  const router = useRouter();

  const [
    modalitaAdmin,
    setModalitaAdmin,
  ] = useState(false);

  const [password, setPassword] =
    useState("");

  const [
    mostraPassword,
    setMostraPassword,
  ] = useState(false);

  const [errore, setErrore] =
    useState("");

  const [
    caricamento,
    setCaricamento,
  ] = useState(false);

  async function gestisciAccesso(
    event: FormEvent<HTMLFormElement>
  ) {
    event.preventDefault();

    if (caricamento) {
      return;
    }

    setErrore("");

    if (modalitaAdmin) {
      if (!password.trim()) {
        setErrore(
          "Inserisci la password amministratore."
        );

        return;
      }
    } else if (
      !/^\d{4}$/.test(password)
    ) {
      setErrore(
        "Inserisci un PIN di 4 cifre."
      );

      return;
    }

    try {
      setCaricamento(true);

      if (modalitaAdmin) {
        const { data, error } =
          await supabase.rpc(
            "verifica_password_amministratore",
            {
              p_password: password,
            }
          );

        if (error) {
          console.error(
            "Errore Supabase amministratore:",
            error
          );

          throw new Error(error.message);
        }

        if (data !== true) {
          setErrore(
            "Password amministratore errata."
          );

          return;
        }

        sessionStorage.clear();

        sessionStorage.setItem(
          "ruolo",
          "admin"
        );
      } else {
        const { data, error } =
          await supabase.rpc(
            "verifica_pin_personale",
            {
              p_pin: password,
            }
          );

        if (error) {
          console.error(
            "Errore Supabase personale:",
            error
          );

          throw new Error(error.message);
        }

        if (data !== true) {
          setErrore(
            "PIN personale errato."
          );

          return;
        }

        sessionStorage.clear();

        sessionStorage.setItem(
          "ruolo",
          "personale"
        );
      }

      router.replace("/home");
      router.refresh();
    } catch (error) {
      console.error(
        "Errore durante l'accesso:",
        error
      );

      setErrore(
        error instanceof Error
          ? `Errore di collegamento: ${error.message}`
          : "Impossibile effettuare l'accesso."
      );
    } finally {
      setCaricamento(false);
    }
  }

  function cambiaModalita() {
    if (caricamento) {
      return;
    }

    setModalitaAdmin(
      (valoreAttuale) =>
        !valoreAttuale
    );

    setPassword("");
    setErrore("");
    setMostraPassword(false);
  }

  function gestisciCambioPassword(
    valore: string
  ) {
    setErrore("");

    if (modalitaAdmin) {
      setPassword(valore);
      return;
    }

    setPassword(
      valore
        .replace(/\D/g, "")
        .slice(0, 4)
    );
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <button
          type="button"
          className={`admin-button ${
            modalitaAdmin
              ? "active"
              : ""
          }`}
          onClick={cambiaModalita}
          disabled={caricamento}
          aria-label={
            modalitaAdmin
              ? "Torna all'accesso personale"
              : "Accesso amministratore"
          }
          title={
            modalitaAdmin
              ? "Torna all'accesso personale"
              : "Accesso amministratore"
          }
        >
          ⚙
        </button>

        <div className="logo-container">
          <Image
            src="/logo-calanda.png"
            alt="Logo CALANDA"
            width={220}
            height={220}
            priority
            className="logo"
          />
        </div>

        <h1>CALANDA SCADENZE</h1>

        <p className="subtitle">
          {modalitaAdmin
            ? "Accesso amministratore"
            : "Gestione scadenze interne"}
        </p>

        {modalitaAdmin && (
          <div className="admin-badge">
            MODALITÀ AMMINISTRATORE
          </div>
        )}

        <form
          onSubmit={gestisciAccesso}
        >
          <div className="password-wrapper">
            <input
              id="password"
              type={
                mostraPassword
                  ? "text"
                  : "password"
              }
              value={password}
              onChange={(event) =>
                gestisciCambioPassword(
                  event.target.value
                )
              }
              placeholder={
                modalitaAdmin
                  ? "Password amministratore"
                  : "PIN di 4 cifre"
              }
              inputMode={
                modalitaAdmin
                  ? undefined
                  : "numeric"
              }
              pattern={
                modalitaAdmin
                  ? undefined
                  : "[0-9]{4}"
              }
              maxLength={
                modalitaAdmin
                  ? undefined
                  : 4
              }
              autoComplete="current-password"
              disabled={caricamento}
              autoFocus
            />

            {modalitaAdmin && (
              <button
                type="button"
                className="show-password-button"
                onClick={() =>
                  setMostraPassword(
                    (valore) => !valore
                  )
                }
                disabled={caricamento}
                aria-label={
                  mostraPassword
                    ? "Nascondi password"
                    : "Mostra password"
                }
                title={
                  mostraPassword
                    ? "Nascondi password"
                    : "Mostra password"
                }
              >
                {mostraPassword
                  ? "🙈"
                  : "👁️"}
              </button>
            )}
          </div>

          <button
            type="submit"
            className="login-button"
            disabled={caricamento}
          >
            {caricamento
              ? "ACCESSO..."
              : "ENTRA"}
          </button>
        </form>

        {errore && (
          <p className="error-message">
            {errore}
          </p>
        )}
      </section>

      <style jsx>{`
        .password-wrapper {
          position: relative;
          width: 100%;
        }

        .password-wrapper input {
          width: 100%;
          padding-right: 58px;
        }

        .show-password-button {
          position: absolute;
          top: 50%;
          right: 8px;
          display: grid;
          width: 42px;
          height: 42px;
          place-items: center;
          padding: 0;
          border: 0;
          border-radius: 10px;
          background: transparent;
          font-size: 20px;
          cursor: pointer;
          transform: translateY(-50%);
        }

        .show-password-button:hover {
          background: rgba(
            92,
            53,
            111,
            0.1
          );
        }

        .show-password-button:disabled {
          cursor: not-allowed;
          opacity: 0.5;
        }
      `}</style>
    </main>
  );
}