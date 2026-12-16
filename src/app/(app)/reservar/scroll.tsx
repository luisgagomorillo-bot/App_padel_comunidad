"use client";

import { useEffect } from "react";

/** Centra en pantalla el día seleccionado dentro de la tira horizontal. */
export function ScrollIntoView({ id }: { id: string }) {
  useEffect(() => {
    document
      .getElementById(id)
      ?.scrollIntoView({ inline: "center", block: "nearest" });
  });
  return null;
}
