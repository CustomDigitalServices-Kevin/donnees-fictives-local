import type { Dictionary } from "./language";

const fr = {
  language: "Langue de l'interface",
  licenses: "Licences",
  close: "Retour à l'outil",
  restart: "Recommencer",
  internalError: "Une erreur interne a interrompu l'outil.",
  copy: "Copier",
  copied: "Copié",
  copyFailed: "Copie refusée par le navigateur. Téléchargez plutôt le fichier.",
};

const en: Dictionary<typeof fr> = {
  language: "Interface language",
  licenses: "Licenses",
  close: "Back to the tool",
  restart: "Start again",
  internalError: "An internal error stopped the tool.",
  copy: "Copy",
  copied: "Copied",
  copyFailed: "The browser refused to copy. Download the file instead.",
};

export const shell = { fr, en };
