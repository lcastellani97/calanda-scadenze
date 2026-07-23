"use client";

import Image from "next/image";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();

  const [modalitaAdmin, setModalitaAdmin] = useState(false);
  const [password, setPassword] = useState("");
  const [errore, setErrore] = useState("");

  function gestisciAccesso(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (modalitaAdmin) {
      if (!password.trim()) {
        setErrore("Inserisci la password amministratore.");
        return;
      }

      sessionStorage.setItem("ruolo", "admin");
    } else {
      if (!/^\d{4}$/.test(password)) {
        setErrore("Inserisci un PIN di 4 cifre.");
        return;
      }

      sessionStorage.setItem("ruolo", "personale");
    }

    router.push("/home");
  }

  function cambiaModalita() {
    setModalitaAdmin((valoreAttuale) => !valoreAttuale);
    setPassword("");
    setErrore("");
  }

  function gestisciCambioPassword(valore: string) {
    setErrore("");

    if (modalitaAdmin) {
      setPassword(valore);
      return;
    }

    setPassword(valore.replace(/\D/g, "").slice(0, 4));
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <button
          type="button"
          className={`admin-button ${modalitaAdmin ? "active" : ""}`}
          onClick={cambiaModalita}
          aria-label="Accesso amministratore"
          title="Accesso amministratore"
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

        <form onSubmit={gestisciAccesso}>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(event) =>
              gestisciCambioPassword(event.target.value)
            }
            placeholder={
              modalitaAdmin
                ? "Password amministratore"
                : "PIN di 4 cifre"
            }
            inputMode={modalitaAdmin ? undefined : "numeric"}
            pattern={modalitaAdmin ? undefined : "[0-9]*"}
            maxLength={modalitaAdmin ? undefined : 4}
            autoComplete="current-password"
          />

          <button type="submit" className="login-button">
            ENTRA
          </button>
        </form>

        {errore && <p className="error-message">{errore}</p>}
      </section>
    </main>
  );
}