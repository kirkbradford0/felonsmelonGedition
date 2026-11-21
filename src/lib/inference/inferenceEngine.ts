import {
  preDisambiguation,
  type DisambiguationInput,
  type DisambiguationSignals,
} from "./preDisambiguation";
import { postDisambiguation, type DisambiguationRoute } from "./postDisambiguation";

export type EngineAInput = DisambiguationInput & {
  userId?: string;
};

export type EngineAResult = {
  signals: DisambiguationSignals;
  route: DisambiguationRoute;
};

export function runEngineA(input: EngineAInput): EngineAResult {
  const signals = preDisambiguation(input);
  const route = postDisambiguation(signals, input);
  return { signals, route };
}