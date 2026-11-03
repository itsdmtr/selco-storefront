// Data-access module – the ONLY way components get data (CLAUDE.md, ADR 0002).
// Swap point for Adobe Commerce GraphQL / D365 adapters.
export { getProducts } from './catalogue';
export { resolveLocation } from './location';
export { signInAsPersona, getCurrentCustomer } from './auth';
export { setSimulation, simulationFlags, type SimulationFlag } from './simulate';
export * from './types';
