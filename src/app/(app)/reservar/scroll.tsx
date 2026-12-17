"use client";

import { useEffect } from "react";

/** Centra en pantalla un elemento (el día elegido en la tira, o la reserva recién hecha). */
export function ScrollIntoView({
  id,
  block = "nearest",
}: {
  id: string;
  block?: ScrollLogicalPosition;
}) {
  useEffect(() => {
    document.getElementById(id)?.scrollIntoView({ inline: "center", block });
  });
  return null;
}
