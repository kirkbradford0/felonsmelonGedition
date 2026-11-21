import type { FMFinancialLearningModule } from "../types/fm-financial";

export const FM_FINANCIAL_LEARNING_MODULES: FMFinancialLearningModule[] = [
  {
    id: "money_is_a_tool",
    title: "Money is a Tool",
    summary: "Money is not identity or worth. It is a tool that can create choices.",
    body: [
      "Money is not who you are. It is not your value as a person, and it is not proof that you are ahead or behind anyone else.",
      "Money can buy time, safety, flexibility, and breathing room. Those things matter when you are rebuilding structure.",
      "Stability matters more than image. Each dollar can either stabilize life or add pressure later, depending on how it gets used.",
    ],
    example:
      "Using $30 to keep gas in the car for work can protect income and options. Spending the same $30 to look okay for one night may leave tomorrow harder.",
    actionStep:
      "Before spending money today, ask: does this create more room for me, or does it make tomorrow tighter?",
  },
  {
    id: "debt_reduces_options",
    title: "Debt Reduces Options",
    summary: "Debt is future money already assigned before you get there.",
    body: [
      "Debt is not just a number. It can become pressure that follows you into housing, transportation, work, stress, and recovery.",
      "When future money is already spoken for, flexibility gets smaller. Smaller flexibility can make normal decisions feel urgent or trapped.",
      "Learning your debt situation is not about shame. It is a first step toward getting more room to move.",
    ],
    example:
      "A payment that looks small on paper can still block a bus pass, gas, a phone bill, or a needed appointment when the month is already tight.",
    actionStep:
      "Write down one debt or payment that creates pressure. Do not solve it yet. Just name it clearly.",
  },
];

export const FM_FINANCIAL_CARD_INTRO =
  "Money is a tool. Debt can reduce your options. Learning how both work can help you build more breathing room and better decisions over time.";

export function getFMFinancialLearningModule(moduleId: string) {
  return FM_FINANCIAL_LEARNING_MODULES.find((module) => module.id === moduleId) ?? null;
}
