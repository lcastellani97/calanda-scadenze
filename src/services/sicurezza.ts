import { supabase } from "../lib/supabase";

type RisultatoOperazione = {
  successo: boolean;
  messaggio: string;
};

export async function cambiaPinPersonale(
  pinAttuale: string,
  nuovoPin: string
): Promise<RisultatoOperazione> {
  try {
    const { data, error } = await supabase.rpc(
      "cambia_pin_personale",
      {
        p_vecchio_pin: pinAttuale,
        p_nuovo_pin: nuovoPin,
      }
    );

    if (error) {
      console.error(
        "Errore durante il cambio del PIN:",
        error
      );

      return {
        successo: false,
        messaggio:
          error.message ||
          "Errore durante il cambio del PIN.",
      };
    }

    if (data !== true) {
      return {
        successo: false,
        messaggio: "Il PIN attuale non è corretto.",
      };
    }

    return {
      successo: true,
      messaggio:
        "PIN del personale modificato correttamente.",
    };
  } catch (error) {
    console.error(
      "Errore imprevisto durante il cambio del PIN:",
      error
    );

    return {
      successo: false,
      messaggio:
        "Impossibile modificare il PIN. Riprova.",
    };
  }
}

export async function cambiaPasswordAmministratore(
  passwordAttuale: string,
  nuovaPassword: string
): Promise<RisultatoOperazione> {
  try {
    const { data, error } = await supabase.rpc(
      "cambia_password_amministratore",
      {
        p_vecchia_password: passwordAttuale,
        p_nuova_password: nuovaPassword,
      }
    );

    if (error) {
      console.error(
        "Errore durante il cambio della password:",
        error
      );

      return {
        successo: false,
        messaggio:
          error.message ||
          "Errore durante il cambio della password.",
      };
    }

    if (data !== true) {
      return {
        successo: false,
        messaggio:
          "La password amministratore attuale non è corretta.",
      };
    }

    return {
      successo: true,
      messaggio:
        "Password amministratore modificata correttamente.",
    };
  } catch (error) {
    console.error(
      "Errore imprevisto durante il cambio della password:",
      error
    );

    return {
      successo: false,
      messaggio:
        "Impossibile modificare la password. Riprova.",
    };
  }
}