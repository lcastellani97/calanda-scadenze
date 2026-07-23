"use client";

import Image from "next/image";

import {
  useEffect,
  useState,
} from "react";

import { useRouter } from "next/navigation";

import styles from "./HomePage.module.css";

type Ruolo =
  | "personale"
  | "admin"
  | null;

export default function HomePage() {
  const router = useRouter();

  const [ruolo, setRuolo] =
    useState<Ruolo>(null);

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
    <main className={styles.page}>
      <section className={styles.shell}>
        <header className={styles.header}>
          <Image
            src="/logo-calanda.png"
            alt="Logo CALANDA"
            width={105}
            height={105}
            priority
            className={styles.logo}
          />

          <button
            type="button"
            className={
              styles.logoutButton
            }
            onClick={esci}
          >
            ESCI
          </button>
        </header>

        <section className={styles.hero}>
          <div
            className={styles.heroContent}
          >
            <p className={styles.eyebrow}>
              CALANDA
            </p>

            <h1 className={styles.title}>
              SCADENZE
            </h1>

            <p className={styles.subtitle}>
              Controlla e registra le
              scadenze dei prodotti in
              modo semplice e veloce.
            </p>

            {ruolo === "admin" && (
              <div
                className={
                  styles.adminBadge
                }
              >
                <span aria-hidden="true">
                  ⚙
                </span>

                MODALITÀ AMMINISTRATORE
              </div>
            )}
          </div>
        </section>

        <div className={styles.content}>
          <header
            className={
              styles.sectionHeader
            }
          >
            <p
              className={
                styles.sectionEyebrow
              }
            >
              REPARTI
            </p>

            <h2
              className={
                styles.sectionTitle
              }
            >
              Seleziona il reparto
            </h2>

            <p
              className={
                styles.sectionDescription
              }
            >
              Scegli la sezione che vuoi
              controllare.
            </p>
          </header>

          <div
            className={
              styles.departmentGrid
            }
          >
            <button
              type="button"
              className={
                styles.departmentCard
              }
              onClick={() =>
                router.push(
                  "/reparto/extradoganali"
                )
              }
            >
              <div
                className={
                  styles.departmentTop
                }
              >
                <span
                  className={
                    styles.departmentIcon
                  }
                  aria-hidden="true"
                >
                  📦
                </span>

                <span
                  className={
                    styles.departmentArrow
                  }
                  aria-hidden="true"
                >
                  →
                </span>
              </div>

              <span
                className={
                  styles.departmentText
                }
              >
                <span
                  className={
                    styles.departmentName
                  }
                >
                  EXTRADOGANALI
                </span>

                <span
                  className={
                    styles.departmentDescription
                  }
                >
                  Bevande e prodotti del
                  reparto extradoganale.
                </span>
              </span>
            </button>

            <button
              type="button"
              className={
                styles.departmentCard
              }
              onClick={() =>
                router.push(
                  "/reparto/alimentari"
                )
              }
            >
              <div
                className={
                  styles.departmentTop
                }
              >
                <span
                  className={
                    styles.departmentIcon
                  }
                  aria-hidden="true"
                >
                  🥫
                </span>

                <span
                  className={
                    styles.departmentArrow
                  }
                  aria-hidden="true"
                >
                  →
                </span>
              </div>

              <span
                className={
                  styles.departmentText
                }
              >
                <span
                  className={
                    styles.departmentName
                  }
                >
                  ALIMENTARI
                </span>

                <span
                  className={
                    styles.departmentDescription
                  }
                >
                  Prodotti alimentari e
                  relative scadenze.
                </span>
              </span>
            </button>
          </div>

          {ruolo === "admin" && (
            <div
              className={
                styles.adminSection
              }
            >
              <button
                type="button"
                className={
                  styles.adminCard
                }
                onClick={() =>
                  router.push(
                    "/amministrazione"
                  )
                }
              >
                <span
                  className={
                    styles.adminCardMain
                  }
                >
                  <span
                    className={
                      styles.adminIcon
                    }
                    aria-hidden="true"
                  >
                    ⚙
                  </span>

                  <span
                    className={
                      styles.adminText
                    }
                  >
                    <span
                      className={
                        styles.adminName
                      }
                    >
                      AMMINISTRAZIONE
                    </span>

                    <span
                      className={
                        styles.adminDescription
                      }
                    >
                      Gestione catalogo,
                      archivio e sicurezza.
                    </span>
                  </span>
                </span>

                <span
                  className={
                    styles.adminArrow
                  }
                  aria-hidden="true"
                >
                  →
                </span>
              </button>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}