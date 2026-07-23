"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Ruolo = "admin" | null;

export default function AmministrazionePage() {
  const router = useRouter();

  const [ruolo, setRuolo] =
    useState<Ruolo>(null);

  useEffect(() => {
    const ruoloSalvato =
      sessionStorage.getItem("ruolo");

    if (ruoloSalvato !== "admin") {
      router.replace("/");
      return;
    }

    setRuolo("admin");
  }, [router]);

  function esci() {
    sessionStorage.removeItem("ruolo");
    router.replace("/");
  }

  if (!ruolo) {
    return null;
  }

  return (
    <main className="admin-page">
      <section className="admin-container">
        <header className="admin-header">
          <button
            type="button"
            className="back-button"
            onClick={() =>
              router.push("/home")
            }
          >
            ← HOME
          </button>

          <button
            type="button"
            className="logout-button"
            onClick={esci}
          >
            ESCI
          </button>
        </header>

        <section className="admin-hero">
          <p className="small-heading">
            AREA RISERVATA
          </p>

          <h1>AMMINISTRAZIONE</h1>

          <p>
            Gestisci catalogo, archivio
            e impostazioni di sicurezza.
          </p>
        </section>

        <section className="admin-grid">
          <button
            type="button"
            className="admin-menu-card"
            onClick={() =>
              router.push(
                "/amministrazione/catalogo"
              )
            }
          >
            <span className="admin-menu-icon">
              📦
            </span>

            <span className="admin-menu-content">
              <strong>
                CATALOGO PRODOTTI
              </strong>

              <small>
                Gestisci i prodotti
                disponibili nei reparti.
              </small>
            </span>

            <span className="admin-menu-arrow">
              →
            </span>
          </button>

          <button
            type="button"
            className="admin-menu-card"
            onClick={() =>
              router.push("/archivio")
            }
          >
            <span className="admin-menu-icon">
              🗂️
            </span>

            <span className="admin-menu-content">
              <strong>
                ARCHIVIO SCADUTI
              </strong>

              <small>
                Consulta i prodotti
                registrati come scaduti.
              </small>
            </span>

            <span className="admin-menu-arrow">
              →
            </span>
          </button>

          <button
            type="button"
            className="admin-menu-card"
            onClick={() =>
              router.push(
                "/amministrazione/sicurezza"
              )
            }
          >
            <span className="admin-menu-icon">
              🔐
            </span>

            <span className="admin-menu-content">
              <strong>
                SICUREZZA
              </strong>

              <small>
                Modifica PIN personale
                e password amministratore.
              </small>
            </span>

            <span className="admin-menu-arrow">
              →
            </span>
          </button>
        </section>
      </section>
    </main>
  );
}