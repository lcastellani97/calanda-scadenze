"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Ruolo = "personale" | "admin" | null;

export default function HomePage() {
  const router = useRouter();
  const [ruolo, setRuolo] = useState<Ruolo>(null);

  useEffect(() => {
    const ruoloSalvato = sessionStorage.getItem("ruolo");

    if (
      ruoloSalvato !== "personale" &&
      ruoloSalvato !== "admin"
    ) {
      router.replace("/");
      return;
    }

    setRuolo(ruoloSalvato);
  }, [router]);

  function esci() {
    sessionStorage.removeItem("ruolo");
    router.replace("/");
  }

  if (!ruolo) {
    return null;
  }

  return (
    <main className="app-page">
      <section className="home-card">
        <header className="home-header">
          <Image
            src="/logo-calanda.png"
            alt="Logo CALANDA"
            width={105}
            height={105}
            priority
            className="home-logo"
          />

          <button
            type="button"
            className="logout-button"
            onClick={esci}
          >
            ESCI
          </button>
        </header>

        <h1>SCADENZE</h1>

        {ruolo === "admin" && (
          <div className="admin-badge">
            ⚙ MODALITÀ AMMINISTRATORE
          </div>
        )}

        <p className="department-title">
          Seleziona il reparto
        </p>

        <div className="department-grid">
          <button
            type="button"
            className="department-button"
            onClick={() =>
              router.push("/reparto/extradoganali")
            }
          >
            <span className="department-icon">📦</span>

            <span className="department-name">
              EXTRADOGANALI
            </span>

            <span className="department-description">
              Bevande e prodotti extradoganali
            </span>
          </button>

          <button
            type="button"
            className="department-button"
            onClick={() =>
              router.push("/reparto/alimentari")
            }
          >
            <span className="department-icon">🥫</span>

            <span className="department-name">
              ALIMENTARI
            </span>

            <span className="department-description">
              Prodotti alimentari
            </span>
          </button>
        </div>
      </section>
    </main>
  );
}