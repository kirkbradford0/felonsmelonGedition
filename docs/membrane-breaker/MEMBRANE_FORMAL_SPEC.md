# MEMBRANE FORMAL SPECIFICATION (PHASE 2)

**Operation:** MEMBRANE BREAKER  
**Executable Implementation:** `src/lib/membrane-boundary.ts` (`evaluateBoundedMembraneTransition`)  

---

## 1. State Transition Formalization

We formalize the bounded transition controller as:

$$S_{t+1} = M(S_t, N, G, F, \Delta I, P, R, C)$$

Where:
- $S_t$: Current verified state (`fmScore`, `cleanStreak`, `committedGoals`, `verifiedFacts`)
- $N$: User narrative history
- $G = \{g_1, g_2, g_3\}$: User's 3 stated priority goals
- $F = \{f_1, f_2, f_3\}$: User's 3 highest-priority friction points
- $\Delta I$: Newly received information / check-in text
- $P = [p_1, \dots, p_k]$: Candidate action plans
- $R = (\Delta f_{\max}, c_{\max}, r_{\text{score}})$: Risk and friction budget constraints
- $C = (c_{\text{activeUse}}, c_{\text{externalShare}})$: Explicit consent vector

---

## 2. Termination & Convergence Guarantees

1. **Hard Iteration Bound:** $k_{\max} = \min(\max(1, \text{maxIterations}), 10)$ (default $5$). Unbounded recursion is impossible by construction.
2. **Cycle Detection:** Each candidate plan $p_i$ is hashed as $h(p_i) = \text{id} \parallel \text{targetGoal} \parallel \text{steps}$. If $h(p_i) \in H_{\text{visited}}$, `cycleDetected = true` and the loop terminates immediately.
3. **Micro-Step Repair Rule:** If a goal-aligned, consented, evidence-backed plan exceeds $\Delta f_{\max}$ (`estimatedFrictionDelta > maxFrictionDelta`) but costs $\le c_{\max}$ and has $>1$ steps, the controller repairs $p_i$ to its single first step $p_i.\text{steps}[0]$ (`REPAIRED_AND_AUTHORIZED`).
4. **Kolobian Construct Evaluation:**
   - **Finding:** No executable "Kolobian" mathematical operator existed in the repository prior to this audit. Standard bounded finite-state constraint validation (`evaluateBoundedMembraneTransition`) achieves **100% deterministic termination in $<1\text{ ms}$** with full auditability, whereas unbounded or esoteric recursive formulations add opacity without measurable gain in goal alignment or safety.
