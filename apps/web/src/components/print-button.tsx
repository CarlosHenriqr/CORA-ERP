"use client";

import { buttonClass } from "./domain-shell";

export function PrintButton() {
  return <button type="button" className={`${buttonClass} print:hidden`} onClick={() => window.print()}>Imprimir comprovante</button>;
}
