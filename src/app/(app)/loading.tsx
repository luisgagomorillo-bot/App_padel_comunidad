import { Screen } from "../chrome";

/** Respuesta inmediata al cambiar de pantalla mientras llegan los datos. */
export default function Loading() {
  const bar = "animate-pulse rounded-2xl bg-surface";
  return (
    <Screen
      title={
        <span className="block h-6 w-40 animate-pulse rounded-lg bg-white/15" />
      }
    >
      <div aria-busy="true" aria-label="Cargando" className="space-y-3">
        <div className={`${bar} h-7 w-2/3`} />
        <div className={`${bar} h-4 w-1/2`} />
        <div className="space-y-2 pt-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className={`${bar} h-14`} />
          ))}
        </div>
      </div>
    </Screen>
  );
}
