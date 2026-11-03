// Failure simulation for PR-XCT-10 states. Lives in the data layer so
// components never know whether a failure is real or simulated.
// Sources (later wins): VITE_SIMULATE env → ?simulate= URL param → setSimulation().
export type SimulationFlag = 'price-unavailable' | 'stock-unavailable' | 'slow';
const KNOWN: SimulationFlag[] = ['price-unavailable', 'stock-unavailable', 'slow'];
export const SLOW_MS = 2500;

let override: Set<SimulationFlag> | null = null;

const parse = (raw: string | null | undefined) =>
  new Set(
    (raw ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter((s): s is SimulationFlag => (KNOWN as string[]).includes(s)),
  );

export function simulationFlags(): Set<SimulationFlag> {
  if (override) return override;
  const fromUrl =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('simulate')
      : null;
  return parse(fromUrl ?? import.meta.env?.VITE_SIMULATE);
}

export function setSimulation(flags: SimulationFlag[]): void {
  override = new Set(flags);
}

export function isSimulated(flag: SimulationFlag): boolean {
  return simulationFlags().has(flag);
}

export async function simulatedLatency(): Promise<void> {
  if (isSimulated('slow')) await new Promise((r) => setTimeout(r, SLOW_MS));
}
