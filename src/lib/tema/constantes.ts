export const COOKIE_TEMA = "tema";
export type Tema = "claro" | "escuro";

/**
 * Executado antes da pintura quando não há preferência salva:
 * segue o tema do sistema operacional, sem "piscar".
 */
export const SCRIPT_TEMA_SISTEMA =
  "try{if(matchMedia('(prefers-color-scheme: dark)').matches)document.documentElement.classList.add('dark')}catch(e){}";
