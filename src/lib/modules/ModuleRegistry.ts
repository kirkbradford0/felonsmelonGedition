import type {
  ModuleDefinition,
  ModulePartDefinition,
  ModuleTheme,
} from "../../types/modules";

type ModulePartSeed = Omit<ModulePartDefinition, "narrative"> & {
  beats: string[];
};

type ModuleSeed = Omit<ModuleDefinition, "parts"> & {
  parts: ModulePartSeed[];
};

function buildNarrativeBlock(beats: string[]) {
  return beats.map((beat) => beat.trim()).filter(Boolean).join("\n\n");
}

function buildPart(seed: ModulePartSeed): ModulePartDefinition {
  return {
    ...seed,
    narrative: buildNarrativeBlock(seed.beats),
  };
}

function buildModule(seed: ModuleSeed): ModuleDefinition {
  return {
    ...seed,
    parts: seed.parts.map(buildPart),
  };
}

function sequentialPrerequisites(moduleNumber: number) {
  return moduleNumber > 1 ? [moduleNumber - 1] : [];
}

function moduleBadgeKey(moduleNumber: number, slug: string) {
  return `module-${String(moduleNumber).padStart(2, "0")}-${slug}`;
}

function moduleSlug(moduleNumber: number, title: string) {
  return `module-${String(moduleNumber).padStart(2, "0")}-${title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")}`;
}

function themeForModule(moduleNumber: number): ModuleTheme {
  const themes: ModuleTheme[] = ["green", "amber", "steel", "violet", "gold", "ice", "red"];
  return themes[(moduleNumber - 1) % themes.length];
}

function partSeed(input: ModulePartSeed): ModulePartSeed {
  return input;
}

export const MODULE_REGISTRY: ModuleDefinition[] = [
  buildModule({
    id: "module-01-first-read",
    slug: moduleSlug(1, "first-read"),
    moduleNumber: 1,
    title: "First Read",
    subtitle: "Perception under pressure",
    summary:
      "Shows how the brain makes a first guess, why that guess feels true, and how to slow the loop long enough to check the facts.",
    theme: themeForModule(1),
    badgeKey: moduleBadgeKey(1, "perception-decoder"),
    badgeLabel: "Perception Decoder",
    badgeDescription:
      "You can name the first read, separate it from the facts, and choose the next move on purpose.",
    aiToolMoment:
      "AI works here as a mirror. It helps compare the first read against the actual scene without pretending the scene is simple.",
    estimatedMinutes: 18,
    prerequisites: sequentialPrerequisites(1),
    exportTags: ["perception", "pattern", "first-read"],
    parts: [
      partSeed({
        id: "module-01-part-01",
        moduleNumber: 1,
        partNumber: 1,
        heading: "How the first read happens",
        beats: [
          "A fast read is not a flaw. It is the brain trying to save time when history says time matters.",
          "The problem starts when the first guess gets treated like a verdict before anything is checked.",
          "This module trains the pause between the first signal and the next move.",
        ],
        sparkyReflection:
          "Your brain adapted correctly to the wrong environment. The work is not to erase it; the work is to catch it before it drives the whole scene.",
        transitionBridge:
          "Name one recent moment where your first read showed up before the facts finished arriving.",
        aiToolMoment:
          "Use AI to slow the loop down. Ask it to restate the scene in plain language so the guess and the fact are not mixed together.",
        completionHint: "The first read is named in plain language.",
        unlockHint: "This part unlocks the next one once the scene is written down clearly.",
        interaction: {
          type: "textarea",
          label: "Describe a moment where your first read moved faster than the facts.",
          helper:
            "Keep it concrete. One scene, one guess, one thing that was actually happening.",
          placeholder: "What happened first, what did you assume, and what was the fact?",
          minLength: 40,
        },
      }),
      partSeed({
        id: "module-01-part-02",
        moduleNumber: 1,
        partNumber: 2,
        heading: "What the body flags first",
        beats: [
          "The body often spots pressure before the story catches up.",
          "That can look like speed, silence, hard eyes, a tight chest, or the urge to leave before the room gets louder.",
          "The signal is not the decision. It is just the alarm.",
        ],
        sparkyReflection:
          "If the body is already leaning, the mind will usually write a story that supports the lean. That is why the signal has to be seen first.",
        transitionBridge:
          "Pick the body signal that shows up first when pressure hits.",
        aiToolMoment:
          "AI can help label the physical signal without over-correcting it. Treat it like a sensor, not a moral failure.",
        completionHint: "The body signal is identified and named.",
        unlockHint: "Once the signal is named, the response can be translated.",
        interaction: {
          type: "card-selection",
          label: "Choose the signal that shows up first",
          helper: "Pick the one that most often appears before you make a move.",
          options: [
            {
              id: "tight-chest",
              label: "Tight chest",
              description: "Pressure shows up in the body before the words arrive.",
            },
            {
              id: "fast-talk",
              label: "Fast talk",
              description: "The mouth speeds up because the scene feels loaded.",
            },
            {
              id: "shut-down",
              label: "Shut down",
              description: "The system goes quiet to avoid giving anything away.",
            },
            {
              id: "move-first",
              label: "Move first",
              description: "The body wants out before the brain finishes reading.",
            },
          ],
        },
      }),
      partSeed({
        id: "module-01-part-03",
        moduleNumber: 1,
        partNumber: 3,
        heading: "Slow the loop",
        beats: [
          "The operator move is not complicated. Notice the guess, check the scene, then pick the next useful action.",
          "That small gap is where control starts to come back.",
          "The goal is not perfect calm. The goal is a cleaner next move.",
        ],
        sparkyReflection:
          "A reaction can be honest and still be wrong. The skill is learning to pause long enough for the record to matter.",
        transitionBridge:
          "Build one three-step reset you can use when the first read gets loud.",
        aiToolMoment:
          "Ask AI to turn your reset into a short field note. Short, repeatable, and easy to use under pressure.",
        completionHint: "A practical three-step reset is written down.",
        unlockHint: "This becomes the pattern you can carry into the next module.",
        interaction: {
          type: "structured-block",
          label: "Write your reset",
          helper:
            "Fill each field with a short, usable line that works in real life.",
          fields: [
            {
              key: "trigger",
              label: "What starts it",
              placeholder: "The scene that sets off the first read",
              kind: "text",
              required: true,
            },
            {
              key: "check",
              label: "What gets checked",
              placeholder: "What fact do you verify before moving?",
              kind: "textarea",
              required: true,
            },
            {
              key: "nextMove",
              label: "Next useful move",
              placeholder: "The first useful action after the pause",
              kind: "textarea",
              required: true,
            },
          ],
        },
      }),
    ],
  }),
  buildModule({
    id: "module-02-body-before-story",
    slug: moduleSlug(2, "body-before-story"),
    moduleNumber: 2,
    title: "Body Before Story",
    subtitle: "Pressure, arousal, and the body signal",
    summary:
      "Maps how pressure travels through the body before language catches up, and shows how to use that signal without letting it take the wheel.",
    theme: themeForModule(2),
    badgeKey: moduleBadgeKey(2, "pressure-translator"),
    badgeLabel: "Pressure Translator",
    badgeDescription:
      "You can tell the difference between a body alarm and a final conclusion.",
    aiToolMoment:
      "AI is useful as a pressure translator here. It can help separate the physical alarm from the meaning you attached to it.",
    estimatedMinutes: 18,
    prerequisites: sequentialPrerequisites(2),
    exportTags: ["pressure", "body", "translation"],
    parts: [
      partSeed({
        id: "module-02-part-01",
        moduleNumber: 2,
        partNumber: 1,
        heading: "Pressure shows up in the body first",
        beats: [
          "A loaded room can hit the body before the mind can explain what changed.",
          "That is why pressure often shows up as heat, pacing, jaw tension, or a need to control the room.",
          "When the body speaks first, the story usually arrives already biased.",
        ],
        sparkyReflection:
          "The body is not lying. It is reporting load. The report still has to be checked against the scene.",
        transitionBridge:
          "Use the slider to show how strong the pressure usually gets before you notice it.",
        aiToolMoment:
          "AI can help assign words to the pressure level without making the pressure bigger than it is.",
        completionHint: "The pressure level is named honestly.",
        unlockHint: "Once the load is visible, the story can be checked against it.",
        interaction: {
          type: "slider",
          label: "Pressure level before the story starts",
          helper:
            "Show where the body usually lands before the explanation catches up.",
          min: 0,
          max: 10,
          step: 1,
          minLabel: "Quiet",
          maxLabel: "Blazing",
        },
      }),
      partSeed({
        id: "module-02-part-02",
        moduleNumber: 2,
        partNumber: 2,
        heading: "Body signal versus story",
        beats: [
          "The body can say 'danger' when the actual scene says 'unfamiliar.'",
          "The job is to compare the alarm with the actual facts before you give the body the final vote.",
          "That comparison creates room for a different move.",
        ],
        sparkyReflection:
          "An alarm is information, not a court order. The scene still needs evidence.",
        transitionBridge:
          "Choose which side usually gets your attention first: the body alarm or the story it writes.",
        aiToolMoment:
          "AI can help check whether the story is matching the body or running ahead of it.",
        completionHint: "The difference between alarm and story is named.",
        unlockHint: "The next step turns the pressure into a concrete reset.",
        interaction: {
          type: "comparison",
          label: "What gets the first vote?",
          helper:
            "Pick the side that usually takes over when pressure starts climbing.",
          left: {
            id: "body",
            label: "Body alarm",
            description: "The signal arrives as tension, speed, or shutdown.",
          },
          right: {
            id: "story",
            label: "Story first",
            description: "The explanation starts before the facts are checked.",
          },
        },
      }),
      partSeed({
        id: "module-02-part-03",
        moduleNumber: 2,
        partNumber: 3,
        heading: "Build a reset the body can trust",
        beats: [
          "The body usually settles when it knows what happens next.",
          "A good reset is simple enough to remember when the pressure is up and the language is slipping.",
          "Simple beats fancy when the goal is to stay in the scene without feeding the spiral.",
        ],
        sparkyReflection:
          "The body will trust a pattern before it trusts a speech. Build the pattern.",
        transitionBridge:
          "Write one reset that works before the story starts arguing.",
        aiToolMoment:
          "Use AI to shorten the reset into a pocket-sized line you can actually repeat under pressure.",
        completionHint: "A pressure reset is written in usable language.",
        unlockHint: "That reset becomes a tool for the next pressure pattern.",
        interaction: {
          type: "structured-block",
          label: "Pressure reset plan",
          helper: "Keep the language short and field-ready.",
          fields: [
            {
              key: "signal",
              label: "Body signal",
              placeholder: "The first physical sign that shows up",
              kind: "text",
              required: true,
            },
            {
              key: "check",
              label: "Reality check",
              placeholder: "What fact do you verify before moving?",
              kind: "textarea",
              required: true,
            },
            {
              key: "reset",
              label: "Reset move",
              placeholder: "What you do next to keep control",
              kind: "textarea",
              required: true,
            },
          ],
        },
      }),
    ],
  }),
  buildModule({
    id: "module-03-clear-signal",
    slug: moduleSlug(3, "clear-signal"),
    moduleNumber: 3,
    title: "Clear Signal",
    subtitle: "Communication without overload",
    summary:
      "Shows how pressure turns into bad communication, then gives a way to send a cleaner message without over-explaining or going silent.",
    theme: themeForModule(3),
    badgeKey: moduleBadgeKey(3, "signal-writer"),
    badgeLabel: "Signal Writer",
    badgeDescription:
      "You can strip a message down to the part that actually needs to land.",
    aiToolMoment:
      "AI is a drafting tool here. It can help shape one clean sentence without turning it into a speech.",
    estimatedMinutes: 17,
    prerequisites: sequentialPrerequisites(3),
    exportTags: ["communication", "message", "clarity"],
    parts: [
      partSeed({
        id: "module-03-part-01",
        moduleNumber: 3,
        partNumber: 1,
        heading: "How communication gets jammed",
        beats: [
          "Pressure can make people talk too fast, go cold, or try to explain the whole history at once.",
          "None of those moves are random. They are survival habits that worked somewhere else.",
          "The skill is to notice the jam before it owns the message.",
        ],
        sparkyReflection:
          "A jammed message is usually a protection move, not a character flaw. The fix is structure.",
        transitionBridge:
          "Pick the communication habit that shows up first when the room gets hot.",
        aiToolMoment:
          "AI can help name the pattern without shaming it. That makes the fix easier to see.",
        completionHint: "The most common jam is identified.",
        unlockHint: "Once the jam is named, the message can be cleaned up.",
        interaction: {
          type: "multi-select",
          label: "Which habits usually show up under pressure?",
          helper:
            "Pick the habits that show up most often when the conversation gets loaded.",
          options: [
            {
              id: "over-explain",
              label: "Over-explain",
              description: "The message gets long because the room feels risky.",
            },
            {
              id: "go-silent",
              label: "Go silent",
              description: "The system shuts down to avoid saying the wrong thing.",
            },
            {
              id: "talk-fast",
              label: "Talk fast",
              description: "The pace climbs because the pressure is climbing.",
            },
            {
              id: "argue",
              label: "Argue",
              description: "The message turns into a fight for control.",
            },
            {
              id: "joke",
              label: "Hide in humor",
              description: "The body tries to lower the tension with a deflection.",
            },
          ],
          minSelected: 1,
        },
      }),
      partSeed({
        id: "module-03-part-02",
        moduleNumber: 3,
        partNumber: 2,
        heading: "Choose the channel on purpose",
        beats: [
          "Some messages need a text. Some need a face-to-face. Some need a delay before they are sent.",
          "The wrong channel creates extra damage even when the message is true.",
          "Good communication starts with choosing the channel that fits the risk.",
        ],
        sparkyReflection:
          "The channel is part of the message. If the channel is wrong, the message has to fight uphill.",
        transitionBridge:
          "Choose the communication channel that usually gives you the cleanest result.",
        aiToolMoment:
          "AI can compare the channel against the risk and help keep the message short enough to land.",
        completionHint: "A channel choice is made on purpose.",
        unlockHint: "The last step is the actual message.",
        interaction: {
          type: "branching",
          label: "When the message matters, what channel fits best?",
          helper: "Pick the channel that usually keeps the message safest and clearest.",
          branches: [
            {
              id: "text",
              label: "Text",
              description: "Good when the message needs to be brief and documented.",
              followUp: "Keep it short and leave out the extra history.",
            },
            {
              id: "call",
              label: "Call",
              description: "Good when tone matters and the situation can be clarified live.",
              followUp: "Use a two-sentence purpose statement before the details start.",
            },
            {
              id: "in-person",
              label: "In person",
              description: "Good when the room is safe enough for a direct conversation.",
              followUp: "Lead with the point, then stop talking long enough to hear the answer.",
            },
          ],
        },
      }),
      partSeed({
        id: "module-03-part-03",
        moduleNumber: 3,
        partNumber: 3,
        heading: "Write the clean version",
        beats: [
          "A clean message tells the truth without trying to carry the whole life story inside one sentence.",
          "That makes it easier for the other person to hear the point without getting pulled into the weather around it.",
          "Short can be strong when the structure is right.",
        ],
        sparkyReflection:
          "People trust clear more than they trust extra. Give them clear.",
        transitionBridge:
          "Write one message you could actually send today.",
        aiToolMoment:
          "Ask AI to compress the message into one sentence, then a second sentence only if it truly needs it.",
        completionHint: "A real, usable message is drafted.",
        unlockHint: "That message becomes the template for the next hard conversation.",
        interaction: {
          type: "textarea",
          label: "Draft the clean message",
          helper:
            "Two sentences max if possible. Use plain words. No speech. No apology tour.",
          placeholder: "What do you need to say, and what is the next step?",
          minLength: 35,
        },
      }),
    ],
  }),
  buildModule({
    id: "module-04-shame-record",
    slug: moduleSlug(4, "shame-record"),
    moduleNumber: 4,
    title: "Shame and the Record",
    subtitle: "Identity under pressure",
    summary:
      "Separates what happened from what it means about you, then turns shame into a fact-based story you can actually stand on.",
    theme: themeForModule(4),
    badgeKey: moduleBadgeKey(4, "shame-breaker"),
    badgeLabel: "Shame Breaker",
    badgeDescription:
      "You can tell the difference between a mistake and an identity.",
    aiToolMoment:
      "AI helps here by keeping the event and the identity separate. It can mirror the facts without turning them into a verdict.",
    estimatedMinutes: 18,
    prerequisites: sequentialPrerequisites(4),
    exportTags: ["shame", "identity", "story"],
    parts: [
      partSeed({
        id: "module-04-part-01",
        moduleNumber: 4,
        partNumber: 1,
        heading: "The shame script",
        beats: [
          "Shame usually speaks in absolutes: I am the problem, I always do this, nothing changes.",
          "That script feels powerful because it is loud, not because it is true.",
          "The first move is to hear the script without letting it write the record.",
        ],
        sparkyReflection:
          "Shame likes to collapse one event into a whole identity. That collapse is where the damage grows.",
        transitionBridge:
          "Rank the shame script that hits you hardest when things go sideways.",
        aiToolMoment:
          "AI can help sort the loud script from the smaller, usable facts underneath it.",
        completionHint: "The strongest shame script is identified.",
        unlockHint: "Once the script is visible, it can be challenged with facts.",
        interaction: {
          type: "ranking",
          label: "Rank the scripts that show up most often",
          helper:
            "Put the most common script at the top. Keep the order honest.",
          limit: 4,
          options: [
            { id: "broken", label: "I am broken", description: "The whole self gets treated like the mistake." },
            { id: "behind", label: "I am behind", description: "The record becomes proof that the race is lost." },
            { id: "bad", label: "I am bad", description: "One event gets turned into a moral identity." },
            { id: "stuck", label: "I am stuck", description: "The moment gets treated like a permanent state." },
          ],
        },
      }),
      partSeed({
        id: "module-04-part-02",
        moduleNumber: 4,
        partNumber: 2,
        heading: "Event versus identity",
        beats: [
          "An event is something that happened. Identity is the ongoing story you keep attaching to it.",
          "Those are not the same thing, even when they feel welded together in the moment.",
          "The record gets clearer when the event is named without turning it into your whole name.",
        ],
        sparkyReflection:
          "What happened can be serious without becoming who you are. Keep the categories separate.",
        transitionBridge:
          "Choose the version that stays with the event instead of collapsing into identity.",
        aiToolMoment:
          "AI can help compare the event language with the identity language so they do not get fused together.",
        completionHint: "The event and identity are separated.",
        unlockHint: "The last step is a cleaner self-story built from the facts.",
        interaction: {
          type: "comparison",
          label: "Which version sounds more accurate?",
          helper:
            "Choose the side that feels more like a fact than a verdict.",
          left: {
            id: "event",
            label: "Event",
            description: "A specific thing that happened in a specific moment.",
          },
          right: {
            id: "identity",
            label: "Identity",
            description: "A global label that turns one event into a life sentence.",
          },
        },
      }),
      partSeed({
        id: "module-04-part-03",
        moduleNumber: 4,
        partNumber: 3,
        heading: "Rewrite the record",
        beats: [
          "The rewrite is not a fake positive version. It is a better fit for the facts.",
          "It says what happened, what you own, and what changed without turning the whole thing into shame theater.",
          "That kind of language survives contact with real people.",
        ],
        sparkyReflection:
          "A strong record does not need to sound dramatic. It needs to sound true and steady.",
        transitionBridge:
          "Write a short line that describes the event without making it your identity.",
        aiToolMoment:
          "AI can turn the rewrite into a plain sentence that keeps accountability and drops the collapse.",
        completionHint: "A fact-based self-story is written.",
        unlockHint: "That self-story becomes the base for trust work later.",
        interaction: {
          type: "structured-block",
          label: "Rewrite the record",
          helper: "Keep it simple, honest, and not dramatic.",
          fields: [
            {
              key: "event",
              label: "What happened",
              placeholder: "The event, in plain language",
              kind: "textarea",
              required: true,
            },
            {
              key: "own",
              label: "What I own",
              placeholder: "The part you are responsible for",
              kind: "textarea",
              required: true,
            },
            {
              key: "current",
              label: "What is true now",
              placeholder: "The current fact that matters most",
              kind: "textarea",
              required: true,
            },
          ],
        },
      }),
    ],
  }),
  buildModule({
    id: "module-05-trust-proof",
    slug: moduleSlug(5, "trust-proof"),
    moduleNumber: 5,
    title: "Trust, Proof, and Patience",
    subtitle: "Why people wait for evidence",
    summary:
      "Explains why trust takes time, how proof changes the read, and how to ask for fairness without asking people to ignore reality.",
    theme: themeForModule(5),
    badgeKey: moduleBadgeKey(5, "trust-builder"),
    badgeLabel: "Trust Builder",
    badgeDescription:
      "You can show the difference between a promise and a pattern.",
    aiToolMoment:
      "AI can help turn scattered proof into a clean pattern without inventing progress that is not there yet.",
    estimatedMinutes: 18,
    prerequisites: sequentialPrerequisites(5),
    exportTags: ["trust", "proof", "patience"],
    parts: [
      partSeed({
        id: "module-05-part-01",
        moduleNumber: 5,
        partNumber: 1,
        heading: "Why people wait for proof",
        beats: [
          "People do not usually distrust just to be difficult.",
          "They wait because the cost of being wrong is real, and your record may have taught them to be careful.",
          "That does not mean you are frozen. It means trust has to be built in view of the facts.",
        ],
        sparkyReflection:
          "The wait is often a risk check, not a personal attack. Knowing that keeps you from reading every delay as a rejection.",
        transitionBridge:
          "Choose the trust repair that actually matters in your world right now.",
        aiToolMoment:
          "AI can help sort the repair move from the apology move so the next step is practical.",
        completionHint: "The trust repair lane is identified.",
        unlockHint: "The next step is the proof stack that supports the repair.",
        interaction: {
          type: "card-selection",
          label: "What repair matters most right now?",
          helper:
            "Pick the trust repair that would change the situation the most.",
          options: [
            {
              id: "consistency",
              label: "Consistency",
              description: "The same move happens often enough to be believed.",
            },
            {
              id: "follow-through",
              label: "Follow-through",
              description: "What was said gets finished on time.",
            },
            {
              id: "clarity",
              label: "Clarity",
              description: "The explanation is direct and does not drift.",
            },
            {
              id: "proof",
              label: "Proof",
              description: "Documents or history back the claim up.",
            },
          ],
        },
      }),
      partSeed({
        id: "module-05-part-02",
        moduleNumber: 5,
        partNumber: 2,
        heading: "What counts as proof",
        beats: [
          "Proof can be a document, a timestamp, a repeated action, a clean record, or a person who saw the move happen.",
          "The point is not to collect everything. The point is to collect the pieces that actually change the read.",
          "Good proof lowers uncertainty instead of asking people to ignore it.",
        ],
        sparkyReflection:
          "The right proof answers the right question. Random evidence is just noise.",
        transitionBridge:
          "Select the proof sources that already exist in your record.",
        aiToolMoment:
          "AI can help turn proof into a list that a stranger can scan quickly.",
        completionHint: "The usable proof sources are mapped.",
        unlockHint: "The last step turns proof into a fair ask.",
        interaction: {
          type: "multi-select",
          label: "Which proof sources are already real?",
          helper:
            "Pick every source that actually exists and could be shown if needed.",
          minSelected: 1,
          options: [
            { id: "docs", label: "Documents", description: "Letters, forms, logs, receipts, or records." },
            { id: "timestamps", label: "Timestamps", description: "Dates, time logs, or dated receipts." },
            { id: "witness", label: "Witnesses", description: "A person who saw the action happen." },
            { id: "pattern", label: "Patterns", description: "The same action repeated over time." },
            { id: "work", label: "Work history", description: "Job moves or work proof that can be checked." },
          ],
        },
      }),
      partSeed({
        id: "module-05-part-03",
        moduleNumber: 5,
        partNumber: 3,
        heading: "Ask for a fair read",
        beats: [
          "A fair ask is direct. It says what is true, what proof exists, and what you want the reader to notice.",
          "That is different from begging for belief.",
          "The stronger move is to make the evidence easy to review.",
        ],
        sparkyReflection:
          "Do not ask people to trust a blank story. Give them a record worth trusting.",
        transitionBridge:
          "Write the sentence you would use to ask for a fair review.",
        aiToolMoment:
          "AI can turn your ask into a cleaner line that does not sound defensive or fake.",
        completionHint: "A fair, direct ask is written down.",
        unlockHint: "The trust work now has a usable line attached to it.",
        interaction: {
          type: "textarea",
          label: "Write the fair ask",
          helper: "One short paragraph. Plain language. No over-arguing.",
          placeholder: "What are you asking the reader to do with the proof?",
          minLength: 40,
        },
      }),
    ],
  }),
  buildModule({
    id: "module-06-emotional-regulation",
    slug: moduleSlug(6, "emotional-regulation"),
    moduleNumber: 6,
    title: "Emotional Regulation Under Pressure",
    subtitle: "Stay in the scene without feeding the spiral",
    summary:
      "Shows how emotion gets louder under pressure and how to keep the system online long enough to make a decent move.",
    theme: themeForModule(6),
    badgeKey: moduleBadgeKey(6, "regulation-engine"),
    badgeLabel: "Regulation Engine",
    badgeDescription:
      "You can notice the heat without letting it make the decision.",
    aiToolMoment:
      "AI works as a pacing tool here. It helps slow the moment down without pretending the pressure is fake.",
    estimatedMinutes: 19,
    prerequisites: sequentialPrerequisites(6),
    exportTags: ["regulation", "pressure", "emotion"],
    parts: [
      partSeed({
        id: "module-06-part-01",
        moduleNumber: 6,
        partNumber: 1,
        heading: "When pressure spikes",
        beats: [
          "Emotion is not the enemy. Unchecked emotion under a loaded scene is what causes the damage.",
          "Pressure can turn a small issue into a full-body event fast.",
          "The operator skill is to catch the spike without turning it into a second fight.",
        ],
        sparkyReflection:
          "A spike is a signal, not a command. You do not have to obey it instantly.",
        transitionBridge:
          "Mark the level of pressure you usually hit before you lose the thread.",
        aiToolMoment:
          "Use AI to name the pressure level in plain language so it is easier to track later.",
        completionHint: "The pressure level is visible on a scale.",
        unlockHint: "Once the spike is measurable, the response can be chosen.",
        interaction: {
          type: "slider",
          label: "How high does the pressure get?",
          helper: "Slide to the level that matches the moment before you start slipping.",
          min: 0,
          max: 10,
          step: 1,
          minLabel: "Low",
          maxLabel: "High",
        },
      }),
      partSeed({
        id: "module-06-part-02",
        moduleNumber: 6,
        partNumber: 2,
        heading: "Choose the response lane",
        beats: [
          "Some pressure asks for a pause. Some asks for distance. Some asks for a short sentence and a clean exit.",
          "What matters is not looking strong. What matters is keeping the situation from getting worse.",
          "Good regulation is tactical, not theatrical.",
        ],
        sparkyReflection:
          "There is no medal for staying inside a bad moment longer than needed. Get tactical.",
        transitionBridge:
          "Choose the move that usually lowers the risk fastest.",
        aiToolMoment:
          "AI can compare the moves and help pick the one that lowers the risk without adding drama.",
        completionHint: "A practical response lane is selected.",
        unlockHint: "Now write the exact move.",
        interaction: {
          type: "branching",
          label: "Which response lane fits best?",
          helper: "Pick the lane that actually lowers the temperature.",
          branches: [
            {
              id: "pause",
              label: "Pause",
              description: "Stop talking long enough for the pressure to drop.",
              followUp: "Use one sentence to buy time and keep your footing.",
            },
            {
              id: "distance",
              label: "Create distance",
              description: "Leave the room or change the scene before it escalates.",
              followUp: "Say the exit line and move before the loop tightens.",
            },
            {
              id: "clarify",
              label: "Clarify",
              description: "Ask one direct question to stop the confusion from growing.",
              followUp: "Keep the question short and do not stack a speech onto it.",
            },
          ],
        },
      }),
      partSeed({
        id: "module-06-part-03",
        moduleNumber: 6,
        partNumber: 3,
        heading: "Write the pressure move",
        beats: [
          "The move should be short enough to remember when the body is loud.",
          "One line can be enough if it protects the record and the room.",
          "The cleaner the line, the easier it is to repeat.",
        ],
        sparkyReflection:
          "Keep the line field-ready. If it sounds like a speech, it is too long.",
        transitionBridge:
          "Write one sentence you can actually use when the heat goes up.",
        aiToolMoment:
          "Ask AI to trim the line until it is short, direct, and usable in real time.",
        completionHint: "A usable pressure line exists.",
        unlockHint: "That line becomes the template for conflict work next.",
        interaction: {
          type: "textarea",
          label: "Write your pressure line",
          helper: "Make it short enough to speak or send without editing in the moment.",
          placeholder: "What do you say when pressure spikes?",
          minLength: 25,
        },
      }),
    ],
  }),
  buildModule({
    id: "module-07-conflict-escalation",
    slug: moduleSlug(7, "conflict-escalation"),
    moduleNumber: 7,
    title: "Conflict and Escalation",
    subtitle: "Read the climb before it gets expensive",
    summary:
      "Maps how conflict escalates, why people miss the climb, and how to step out without looking weak or feeding the fight.",
    theme: themeForModule(7),
    badgeKey: moduleBadgeKey(7, "conflict-navigator"),
    badgeLabel: "Conflict Navigator",
    badgeDescription:
      "You can read the climb and make a cleaner exit before the cost grows.",
    aiToolMoment:
      "AI helps here by simulating the conversation at a slower speed so the escalation pattern is easier to see.",
    estimatedMinutes: 19,
    prerequisites: sequentialPrerequisites(7),
    exportTags: ["conflict", "escalation", "boundary"],
    parts: [
      partSeed({
        id: "module-07-part-01",
        moduleNumber: 7,
        partNumber: 1,
        heading: "What escalation looks like",
        beats: [
          "Escalation rarely starts with a shout. It usually starts with small signals that get ignored because they seem manageable.",
          "Tight language, sharper tone, talking over each other, and posture changes are often the early climb.",
          "Catching those signals early is the whole game.",
        ],
        sparkyReflection:
          "By the time the room is loud, the climb has already happened. Read the climb sooner.",
        transitionBridge:
          "Pick the early signs that usually show up before the conflict gets big.",
        aiToolMoment:
          "AI can sort the early signs into a pattern so they are easier to catch next time.",
        completionHint: "The early climb signals are named.",
        unlockHint: "The next part turns the climb into a choice.",
        interaction: {
          type: "multi-select",
          label: "Which signs usually show up first?",
          helper:
            "Pick the signs that appear before the conflict is already out of hand.",
          minSelected: 1,
          options: [
            { id: "tone", label: "Tone gets tighter", description: "The room starts sounding sharper." },
            { id: "volume", label: "Volume rises", description: "The pressure gets louder than the facts." },
            { id: "posture", label: "Posture changes", description: "The body starts leaning into the fight." },
            { id: "interruptions", label: "Interruptions", description: "People start cutting each other off." },
            { id: "one-up", label: "One-up language", description: "The goal shifts from solving to winning." },
          ],
        },
      }),
      partSeed({
        id: "module-07-part-02",
        moduleNumber: 7,
        partNumber: 2,
        heading: "Win the moment or reduce the damage",
        beats: [
          "Conflict can pull you toward proving a point when the smarter move is to lower the damage.",
          "Those are different goals, and the room usually gets worse when they get mixed together.",
          "The operator chooses the goal before choosing the line.",
        ],
        sparkyReflection:
          "Winning the moment can cost more than it pays. Damage control is often the smarter trade.",
        transitionBridge:
          "Choose the framing that keeps the damage lower.",
        aiToolMoment:
          "AI can compare the two frames and show which one reduces the risk of an unnecessary blow-up.",
        completionHint: "The lower-damage frame is selected.",
        unlockHint: "The final part is the exit line.",
        interaction: {
          type: "comparison",
          label: "Which frame is safer?",
          helper:
            "Choose the side that lowers the damage instead of trying to win the whole exchange.",
          left: {
            id: "win",
            label: "Win the point",
            description: "Push hard so the other side sees the point clearly.",
          },
          right: {
            id: "reduce-damage",
            label: "Reduce the damage",
            description: "Lower the cost and leave the room in one piece.",
          },
        },
      }),
      partSeed({
        id: "module-07-part-03",
        moduleNumber: 7,
        partNumber: 3,
        heading: "Write the exit line",
        beats: [
          "A good exit line is calm, short, and final enough to stop the loop from growing.",
          "It does not explain the whole case. It states the boundary and moves.",
          "That is often the strongest move in the room.",
        ],
        sparkyReflection:
          "A clean exit is not defeat. It is control.",
        transitionBridge:
          "Write one line that lets you leave without making the fight bigger.",
        aiToolMoment:
          "AI can compress the exit line until it sounds like a line you would actually say out loud.",
        completionHint: "An exit line is drafted.",
        unlockHint: "That line becomes useful whenever the room starts climbing.",
        interaction: {
          type: "textarea",
          label: "Draft your exit line",
          helper: "One line only if possible. Keep it calm and final.",
          placeholder: "What do you say when you need to step out?",
          minLength: 20,
        },
      }),
    ],
  }),
  buildModule({
    id: "module-08-authority-power",
    slug: moduleSlug(8, "authority-power"),
    moduleNumber: 8,
    title: "Authority and Power",
    subtitle: "Read the room without handing over your center",
    summary:
      "Shows how authority changes behavior, why power dynamics trigger old survival patterns, and how to stay direct without getting small.",
    theme: themeForModule(8),
    badgeKey: moduleBadgeKey(8, "power-reader"),
    badgeLabel: "Power Reader",
    badgeDescription:
      "You can see the difference between authority and automatic obedience.",
    aiToolMoment:
      "AI is useful as a power-dynamics scanner here. It can help separate the rule from the fear response.",
    estimatedMinutes: 18,
    prerequisites: sequentialPrerequisites(8),
    exportTags: ["authority", "power", "boundaries"],
    parts: [
      partSeed({
        id: "module-08-part-01",
        moduleNumber: 8,
        partNumber: 1,
        heading: "How authority lands",
        beats: [
          "Authority can trigger old patterns fast because the body remembers what happened when power was uneven.",
          "Sometimes the response is compliance. Sometimes it is defiance. Sometimes it is the urge to disappear.",
          "The pattern matters because it changes the way the message gets delivered.",
        ],
        sparkyReflection:
          "Authority is not automatically good or bad. The real question is how the power is being used and what you do next.",
        transitionBridge:
          "Choose the authority response that shows up first for you.",
        aiToolMoment:
          "AI can help identify whether you are reacting to the person, the role, or the power behind it.",
        completionHint: "The first authority response is named.",
        unlockHint: "The next step is to rank the pressure points.",
        interaction: {
          type: "card-selection",
          label: "What shows up first when authority enters the room?",
          helper: "Choose the response that happens most often.",
          options: [
            { id: "comply", label: "Comply fast", description: "Move quickly to avoid friction." },
            { id: "push-back", label: "Push back", description: "Push against the role or demand." },
            { id: "shut-down", label: "Shut down", description: "Go quiet and make the moment smaller." },
            { id: "test", label: "Test the limits", description: "Push to see how much room exists." },
          ],
        },
      }),
      partSeed({
        id: "module-08-part-02",
        moduleNumber: 8,
        partNumber: 2,
        heading: "Rank the pressure points",
        beats: [
          "Power dynamics usually hit more than one nerve at once.",
          "A title, a uniform, a formal office, or a person with decision power can all change the body signal.",
          "Ranking the pressure points helps show which one is actually running the response.",
        ],
        sparkyReflection:
          "Not every authority trigger is about the person in front of you. Sometimes it is about the system the person represents.",
        transitionBridge:
          "Rank the authority pressure points from strongest to weakest.",
        aiToolMoment:
          "AI can help turn the rank into a useful map instead of a vague feeling.",
        completionHint: "The power points are ranked.",
        unlockHint: "The final step is a boundary that respects the room and keeps your center.",
        interaction: {
          type: "ranking",
          label: "Rank the pressure points",
          helper:
            "Put the most activating authority trigger at the top.",
          limit: 4,
          options: [
            { id: "title", label: "The title", description: "The role alone changes how the body reacts." },
            { id: "tone", label: "Tone of voice", description: "The way they speak changes the pressure." },
            { id: "uniform", label: "Uniform / office / setting", description: "The environment itself carries power." },
            { id: "decision", label: "Decision power", description: "The person can actually affect the outcome." },
          ],
        },
      }),
      partSeed({
        id: "module-08-part-03",
        moduleNumber: 8,
        partNumber: 3,
        heading: "Hold your center",
        beats: [
          "The boundary line should be respectful, short, and clear enough to keep the conversation inside the rails.",
          "It does not need to sound submissive to be safe.",
          "The point is to keep your own thinking active while still reading the room correctly.",
        ],
        sparkyReflection:
          "Respect is not the same as shrinking. Keep your center while staying readable.",
        transitionBridge:
          "Write one boundary line that keeps the room steady and keeps you steady too.",
        aiToolMoment:
          "AI can compress the boundary into a short line that still sounds like you.",
        completionHint: "A respectful boundary line is written.",
        unlockHint: "That line is the bridge into identity work.",
        interaction: {
          type: "textarea",
          label: "Draft your boundary line",
          helper: "Direct, calm, and not hostile. One line if possible.",
          placeholder: "What do you say to stay direct without losing your center?",
          minLength: 24,
        },
      }),
    ],
  }),
  buildModule({
    id: "module-09-identity-story",
    slug: moduleSlug(9, "identity-story"),
    moduleNumber: 9,
    title: "Shame, Identity, and Self-Story",
    subtitle: "Rewrite the story without lying about the record",
    summary:
      "Builds a usable self-story that owns the record, keeps the facts intact, and stops shame from pretending to be the whole truth.",
    theme: themeForModule(9),
    badgeKey: moduleBadgeKey(9, "identity-rewrite"),
    badgeLabel: "Identity Rewrite",
    badgeDescription:
      "You can describe yourself without collapsing into the worst day.",
    aiToolMoment:
      "AI can help draft a self-story that is grounded, accountable, and not built out of shame language.",
    estimatedMinutes: 18,
    prerequisites: sequentialPrerequisites(9),
    exportTags: ["identity", "self-story", "shame"],
    parts: [
      partSeed({
        id: "module-09-part-01",
        moduleNumber: 9,
        partNumber: 1,
        heading: "Old story, new cost",
        beats: [
          "People often keep a story about themselves long after the story stops being useful.",
          "That story can be made out of shame, old labels, or the record that other people kept repeating.",
          "The first step is to hear the old story clearly enough to stop mistaking it for the truth.",
        ],
        sparkyReflection:
          "Old stories can become automatic. Automatic does not mean accurate.",
        transitionBridge:
          "Write the old story in plain words so it can be checked instead of absorbed.",
        aiToolMoment:
          "AI can help strip the old story down to the actual words so the pattern is easier to see.",
        completionHint: "The old story is written down plainly.",
        unlockHint: "Once it is visible, it can be compared to the facts.",
        interaction: {
          type: "textarea",
          label: "Write the old story",
          helper: "What does the old label say about you when it shows up?",
          placeholder: "The line that keeps repeating in your head...",
          minLength: 40,
        },
      }),
      partSeed({
        id: "module-09-part-02",
        moduleNumber: 9,
        partNumber: 2,
        heading: "Label versus behavior",
        beats: [
          "A label is a shortcut. Behavior is what actually happened.",
          "When those get fused, people start living inside a sentence instead of inside the facts.",
          "Separating them gives the operator more room to work.",
        ],
        sparkyReflection:
          "One behavior does not deserve the whole identity. Keep the label from swallowing the record.",
        transitionBridge:
          "Pick the version that keeps the behavior separate from the label.",
        aiToolMoment:
          "AI can compare the label language and the behavior language so the mismatch is obvious.",
        completionHint: "The label and behavior are separated.",
        unlockHint: "The final part turns that separation into a living self-story.",
        interaction: {
          type: "comparison",
          label: "Which version is more accurate?",
          helper:
            "Choose the side that sounds like a fact instead of a permanent label.",
          left: {
            id: "behavior",
            label: "Behavior",
            description: "A thing that happened and can be changed or repeated.",
          },
          right: {
            id: "label",
            label: "Label",
            description: "A global sentence that turns one event into an identity.",
          },
        },
      }),
      partSeed({
        id: "module-09-part-03",
        moduleNumber: 9,
        partNumber: 3,
        heading: "Build the self-story",
        beats: [
          "The self-story should own the record without living inside it.",
          "It should say what you know now, what changed, and what pattern you are building next.",
          "That version can survive a hard conversation because it is anchored in facts.",
        ],
        sparkyReflection:
          "A better self-story is not hype. It is a stable explanation that does not fall apart under pressure.",
        transitionBridge:
          "Write the self-story you want to be able to stand behind.",
        aiToolMoment:
          "AI can help shape the story into something short enough to use and strong enough to trust.",
        completionHint: "A grounded self-story is written.",
        unlockHint: "That story can now be used in relationship work.",
        interaction: {
          type: "structured-block",
          label: "Write the self-story",
          helper: "Three short lines are enough if they are true.",
          fields: [
            {
              key: "past",
              label: "What happened before",
              placeholder: "One honest line about the past",
              kind: "textarea",
              required: true,
            },
            {
              key: "change",
              label: "What changed",
              placeholder: "What is different now?",
              kind: "textarea",
              required: true,
            },
            {
              key: "now",
              label: "What is true now",
              placeholder: "The current fact you can stand behind",
              kind: "textarea",
              required: true,
            },
          ],
        },
      }),
    ],
  }),
  buildModule({
    id: "module-10-trust-hypervigilance",
    slug: moduleSlug(10, "trust-hypervigilance"),
    moduleNumber: 10,
    title: "Trust and Hypervigilance",
    subtitle: "Stay alert without treating every signal like proof",
    summary:
      "Explains why hypervigilance feels smart, how it can poison trust, and how to check the evidence before the alarm becomes the story.",
    theme: themeForModule(10),
    badgeKey: moduleBadgeKey(10, "alertness-filter"),
    badgeLabel: "Alertness Filter",
    badgeDescription:
      "You can stay aware without treating every signal like a threat.",
    aiToolMoment:
      "AI can help you compare the alarm with the evidence, which keeps alertness from turning into a false story.",
    estimatedMinutes: 19,
    prerequisites: sequentialPrerequisites(10),
    exportTags: ["trust", "hypervigilance", "evidence"],
    parts: [
      partSeed({
        id: "module-10-part-01",
        moduleNumber: 10,
        partNumber: 1,
        heading: "Why hypervigilance feels intelligent",
        beats: [
          "Hypervigilance often got rewarded somewhere in the past.",
          "The body learned to keep looking because looking helped.",
          "The same skill becomes expensive when the environment changes but the alarm does not.",
        ],
        sparkyReflection:
          "The skill was useful. The cost shows up when it keeps running after the threat has changed.",
        transitionBridge:
          "Choose the alert pattern that shows up first when trust starts to wobble.",
        aiToolMoment:
          "AI can name the pattern without making you defend it.",
        completionHint: "The first trust alarm is identified.",
        unlockHint: "The next step is to filter the alarm against evidence.",
        interaction: {
          type: "card-selection",
          label: "What happens first when trust wobbles?",
          helper: "Choose the pattern that appears fastest.",
          options: [
            { id: "scan", label: "Scan harder", description: "The system starts hunting for the catch." },
            { id: "test", label: "Test them", description: "You push for proof before you relax." },
            { id: "withdraw", label: "Withdraw", description: "You pull back before the situation can bite." },
            { id: "assume", label: "Assume the worst", description: "The alarm wins before the evidence arrives." },
          ],
        },
      }),
      partSeed({
        id: "module-10-part-02",
        moduleNumber: 10,
        partNumber: 2,
        heading: "Filter the alarm",
        beats: [
          "Alertness is useful when it is filtered. Unfiltered alertness becomes a story generator.",
          "The filter is simple: what is the evidence, what is the pattern, and what is the actual risk right now?",
          "That check protects trust without turning naive.",
        ],
        sparkyReflection:
          "If the evidence is thin, say it is thin. Do not upgrade it into a fact just because the body is loud.",
        transitionBridge:
          "Pick the kind of evidence you trust most when your guard is up.",
        aiToolMoment:
          "AI can compare evidence types and help you keep the alarm from outrunning the record.",
        completionHint: "The evidence filter is defined.",
        unlockHint: "The final step is a trust line you can use in real life.",
        interaction: {
          type: "multi-select",
          label: "What evidence actually calms the system?",
          helper:
            "Pick the signals that truly lower the alarm, not just the ones that feel loud.",
          minSelected: 1,
          options: [
            { id: "history", label: "History", description: "Repeated good behavior over time." },
            { id: "documents", label: "Documents", description: "A record that can be checked later." },
            { id: "direct-answer", label: "Direct answer", description: "A clear response without extra fog." },
            { id: "consistency", label: "Consistency", description: "The same thing shows up more than once." },
            { id: "time", label: "Time", description: "Enough time passes to prove it was not a one-off." },
          ],
        },
      }),
      partSeed({
        id: "module-10-part-03",
        moduleNumber: 10,
        partNumber: 3,
        heading: "Write the trust line",
        beats: [
          "The trust line should say what you need without pretending the system has no reason to be careful.",
          "That keeps the conversation honest.",
          "Honesty is what gives trust somewhere to grow.",
        ],
        sparkyReflection:
          "Trust does not need a speech. It needs a clear line and a track record behind it.",
        transitionBridge:
          "Write the line that matches your actual trust threshold.",
        aiToolMoment:
          "AI can compress the trust line into a single usable sentence.",
        completionHint: "A trust line exists in usable form.",
        unlockHint: "That line helps with attachment work next.",
        interaction: {
          type: "textarea",
          label: "Write your trust line",
          helper: "One or two sentences. Honest about risk, clear about the ask.",
          placeholder: "What would you say when trust needs to be checked?",
          minLength: 30,
        },
      }),
    ],
  }),
  buildModule({
    id: "module-11-relationships-attachment",
    slug: moduleSlug(11, "relationships-attachment"),
    moduleNumber: 11,
    title: "Relationships and Attachment Patterns",
    subtitle: "Closeness, distance, and the moves that protect both",
    summary:
      "Shows how attachment patterns shape closeness and conflict, then gives a cleaner way to show up without chasing, freezing, or hiding.",
    theme: themeForModule(11),
    badgeKey: moduleBadgeKey(11, "attachment-map"),
    badgeLabel: "Attachment Map",
    badgeDescription:
      "You can see your relationship move instead of only feeling its pull.",
    aiToolMoment:
      "AI works well as a pattern mirror here. It can help you slow down the closeness/distance reaction before it drives the response.",
    estimatedMinutes: 18,
    prerequisites: sequentialPrerequisites(11),
    exportTags: ["relationships", "attachment", "pattern"],
    parts: [
      partSeed({
        id: "module-11-part-01",
        moduleNumber: 11,
        partNumber: 1,
        heading: "How closeness lands",
        beats: [
          "Closeness can feel like comfort, pressure, danger, or a job to do depending on history.",
          "That is why the same relationship can trigger very different responses on different days.",
          "The pattern matters more than the label.",
        ],
        sparkyReflection:
          "If closeness feels expensive, the system may be protecting itself too hard. If distance feels unbearable, the system may be chasing safety.",
        transitionBridge:
          "Pick the attachment move that shows up first when closeness gets real.",
        aiToolMoment:
          "AI can help label the move without turning it into a diagnosis.",
        completionHint: "The first attachment move is named.",
        unlockHint: "The next part compares pursuit and withdrawal.",
        interaction: {
          type: "branching",
          label: "What is the first move when closeness gets real?",
          helper: "Choose the move that feels most automatic.",
          branches: [
            {
              id: "pursue",
              label: "Pursue",
              description: "Move closer fast to keep the connection alive.",
              followUp: "Slow the ask so it does not turn into pressure.",
            },
            {
              id: "withdraw",
              label: "Withdraw",
              description: "Step back to avoid getting trapped or exposed.",
              followUp: "Name the distance without disappearing inside it.",
            },
            {
              id: "test",
              label: "Test",
              description: "Push for proof before relaxing into the connection.",
              followUp: "Separate the test from the need underneath it.",
            },
          ],
        },
      }),
      partSeed({
        id: "module-11-part-02",
        moduleNumber: 11,
        partNumber: 2,
        heading: "Pursuit versus withdrawal",
        beats: [
          "Pursuit and withdrawal are both protection moves.",
          "One tries to keep connection by moving in. The other tries to keep safety by moving out.",
          "Both can become expensive when they run without review.",
        ],
        sparkyReflection:
          "The move is not the identity. It is the pattern the system learned to use.",
        transitionBridge:
          "Choose the side that describes your pattern more honestly.",
        aiToolMoment:
          "AI can help compare the two moves and show which one steals more from the relationship.",
        completionHint: "The pattern side is selected.",
        unlockHint: "The final part is a steadier move you can actually use.",
        interaction: {
          type: "comparison",
          label: "Which move takes over faster?",
          helper: "Pick the side that usually happens first.",
          left: {
            id: "pursuit",
            label: "Pursuit",
            description: "Move in fast to secure the connection.",
          },
          right: {
            id: "withdrawal",
            label: "Withdrawal",
            description: "Move out to keep the distance safe.",
          },
        },
      }),
      partSeed({
        id: "module-11-part-03",
        moduleNumber: 11,
        partNumber: 3,
        heading: "One steadier move",
        beats: [
          "The steadier move is usually smaller than the survival move.",
          "It says what is needed, leaves room for the other person, and does not force the issue.",
          "That is often enough to change the tone of the relationship.",
        ],
        sparkyReflection:
          "Small and steady beats loud and desperate. Give the relationship room to breathe.",
        transitionBridge:
          "Write one steadier move you could practice this week.",
        aiToolMoment:
          "AI can help compress the move into one line that still sounds like you.",
        completionHint: "A steadier relationship move is written.",
        unlockHint: "That move can now be used in communication work.",
        interaction: {
          type: "textarea",
          label: "Write the steadier move",
          helper: "One short move. Simple enough to repeat in a real moment.",
          placeholder: "What do you do instead of the old attachment move?",
          minLength: 24,
        },
      }),
    ],
  }),
  buildModule({
    id: "module-12-masking-communication",
    slug: moduleSlug(12, "masking-communication"),
    moduleNumber: 12,
    title: "Masking and Communication",
    subtitle: "What you hide, what it costs, and what to say instead",
    summary:
      "Shows how masking helps you survive, why it becomes expensive, and how to move toward communication that is direct without being reckless.",
    theme: themeForModule(12),
    badgeKey: moduleBadgeKey(12, "signal-without-mask"),
    badgeLabel: "Signal Without Mask",
    badgeDescription:
      "You can keep dignity without hiding the whole signal.",
    aiToolMoment:
      "AI can be a drafting partner here. It helps translate the hidden message into one direct line without turning it into a performance.",
    estimatedMinutes: 18,
    prerequisites: sequentialPrerequisites(12),
    exportTags: ["masking", "communication", "directness"],
    parts: [
      partSeed({
        id: "module-12-part-01",
        moduleNumber: 12,
        partNumber: 1,
        heading: "What masking protects",
        beats: [
          "Masking usually protects against judgment, conflict, rejection, or exposure.",
          "The problem is not that it exists. The problem is the cost when it never comes off.",
          "If the mask stays on all the time, the signal never gets clean.",
        ],
        sparkyReflection:
          "Masking is a tool, not a personality. Tools have a cost when they never get put down.",
        transitionBridge:
          "Choose the masking move that shows up most often.",
        aiToolMoment:
          "AI can help name the mask without shaming the reason it exists.",
        completionHint: "The main masking move is identified.",
        unlockHint: "The next part measures the cost.",
        interaction: {
          type: "multi-select",
          label: "Which masks show up most?",
          helper:
            "Pick the ones that feel familiar and costly.",
          minSelected: 1,
          options: [
            { id: "smile", label: "Smile through it", description: "Look fine even when the scene is not fine." },
            { id: "joke", label: "Joke it away", description: "Use humor to lower the risk." },
            { id: "flat", label: "Go flat", description: "Remove the signal so nobody can read it." },
            { id: "overwork", label: "Overwork the answer", description: "Add too much detail so the real point is buried." },
            { id: "agree", label: "Auto-agree", description: "Keep the peace by giving up the real view." },
          ],
        },
      }),
      partSeed({
        id: "module-12-part-02",
        moduleNumber: 12,
        partNumber: 2,
        heading: "The cost of the mask",
        beats: [
          "Masking can keep the room safe in the short term and still drain the system over time.",
          "It costs energy, clarity, and sometimes respect when it makes the message too hard to find.",
          "The cost matters because it changes how much you can sustain.",
        ],
        sparkyReflection:
          "You can survive on a mask for a while. You cannot build a stable life on one forever.",
        transitionBridge:
          "Rank the parts of masking that cost you the most.",
        aiToolMoment:
          "AI can help rank the cost without making the pattern sound dramatic.",
        completionHint: "The biggest mask cost is ranked.",
        unlockHint: "The final step is a direct sentence with less disguise.",
        interaction: {
          type: "ranking",
          label: "Rank the cost",
          helper:
            "Put the most expensive cost at the top.",
          limit: 4,
          options: [
            { id: "energy", label: "Energy drain", description: "It takes too much work to keep up." },
            { id: "clarity", label: "Clarity loss", description: "The real message gets buried." },
            { id: "connection", label: "Connection loss", description: "People cannot really meet the real signal." },
            { id: "truth", label: "Truth loss", description: "The signal becomes smaller than the facts." },
          ],
        },
      }),
      partSeed({
        id: "module-12-part-03",
        moduleNumber: 12,
        partNumber: 3,
        heading: "Say it direct",
        beats: [
          "Direct does not mean rude.",
          "It means the message is small enough to be understood and honest enough to matter.",
          "That is the target.",
        ],
        sparkyReflection:
          "A direct line is often kinder than a masked one. People can work with what they can actually hear.",
        transitionBridge:
          "Write one direct sentence you could use instead of the mask.",
        aiToolMoment:
          "Ask AI to cut the sentence down until it is plain, honest, and not overworked.",
        completionHint: "A direct replacement sentence is written.",
        unlockHint: "That directness helps with the prison-to-outside shift next.",
        interaction: {
          type: "textarea",
          label: "Write the direct sentence",
          helper: "One sentence. Plain and useful. No extra fog.",
          placeholder: "What would you say without the mask?",
          minLength: 20,
        },
      }),
    ],
  }),
  buildModule({
    id: "module-13-inside-outside",
    slug: moduleSlug(13, "inside-outside"),
    moduleNumber: 13,
    title: "Prison Conditioning vs Outside Life",
    subtitle: "Translate the rules that used to keep you alive",
    summary:
      "Shows which prison survival rules still help, which ones get expensive outside, and how to translate the useful ones into outside life.",
    theme: themeForModule(13),
    badgeKey: moduleBadgeKey(13, "outside-translator"),
    badgeLabel: "Outside Translator",
    badgeDescription:
      "You can tell which old rule still works and which one needs a new home.",
    aiToolMoment:
      "AI can translate the inside rule into outside language without mocking why it existed.",
    estimatedMinutes: 19,
    prerequisites: sequentialPrerequisites(13),
    exportTags: ["prison", "outside", "translation"],
    parts: [
      partSeed({
        id: "module-13-part-01",
        moduleNumber: 13,
        partNumber: 1,
        heading: "Inside rules that still echo",
        beats: [
          "Inside rules were built for a different environment.",
          "Some of them saved energy, protected the body, or kept the record quiet.",
          "Outside life often asks for different rules even when the old ones still feel automatic.",
        ],
        sparkyReflection:
          "A rule can be useful in one place and expensive in another. The move is translation, not denial.",
        transitionBridge:
          "Compare the inside rule to the outside need.",
        aiToolMoment:
          "AI can help you write the inside rule in a way that makes the outside problem clearer.",
        completionHint: "An inside rule is identified.",
        unlockHint: "The next part compares inside and outside directly.",
        interaction: {
          type: "comparison",
          label: "Which frame fits the current world better?",
          helper:
            "Pick the side that matches the outside life you are living now.",
          left: {
            id: "inside",
            label: "Inside rule",
            description: "A survival rule that made sense in prison.",
          },
          right: {
            id: "outside",
            label: "Outside need",
            description: "A move that fits the current world and current risk.",
          },
        },
      }),
      partSeed({
        id: "module-13-part-02",
        moduleNumber: 13,
        partNumber: 2,
        heading: "What needs translation",
        beats: [
          "Not every old rule can be used as-is outside.",
          "The point is to keep the useful part and change the form so it works in the current world.",
          "That keeps you from throwing away a skill that still has value.",
        ],
        sparkyReflection:
          "Translation protects the skill while changing the context. That is how you keep the good parts and drop the harm.",
        transitionBridge:
          "Choose the rule that needs translation most urgently.",
        aiToolMoment:
          "AI can help rewrite the rule in outside language that still respects why it existed.",
        completionHint: "The translation target is selected.",
        unlockHint: "The final part is a translation plan.",
        interaction: {
          type: "card-selection",
          label: "Which rule needs translation now?",
          helper: "Pick the rule that has the biggest outside cost.",
          options: [
            { id: "silence", label: "Keep silent", description: "Quiet is safe inside but can block clarity outside." },
            { id: "read-room", label: "Read the room first", description: "Good skill, but it can turn into over-guarding." },
            { id: "stay-hard", label: "Stay hard", description: "Useful in danger, expensive in normal life." },
            { id: "move-first", label: "Move first", description: "Fast movement that may need more checking outside." },
          ],
        },
      }),
      partSeed({
        id: "module-13-part-03",
        moduleNumber: 13,
        partNumber: 3,
        heading: "Write the outside translation",
        beats: [
          "The translation should keep the protection but drop the prison assumption.",
          "That usually means more clarity, more checking, and less automatic hardness.",
          "The move is not soft. It is fit for the current world.",
        ],
        sparkyReflection:
          "The outside move can still be tough. It just has to fit the environment you are actually in.",
        transitionBridge:
          "Write one inside rule in its outside form.",
        aiToolMoment:
          "AI can turn the prison version into an outside version that still sounds grounded.",
        completionHint: "An outside translation is written.",
        unlockHint: "That translation feeds future planning.",
        interaction: {
          type: "structured-block",
          label: "Translate the rule",
          helper: "Keep the old function, but rewrite the form.",
          fields: [
            {
              key: "insideRule",
              label: "Inside rule",
              placeholder: "The rule that used to keep you safe",
              kind: "textarea",
              required: true,
            },
            {
              key: "outsideRule",
              label: "Outside version",
              placeholder: "How the rule should work now",
              kind: "textarea",
              required: true,
            },
            {
              key: "benefit",
              label: "What stays useful",
              placeholder: "The part you are keeping",
              kind: "textarea",
              required: true,
            },
          ],
        },
      }),
    ],
  }),
  buildModule({
    id: "module-14-future-planning",
    slug: moduleSlug(14, "future-planning"),
    moduleNumber: 14,
    title: "Future Planning and Delayed Gratification",
    subtitle: "Hold the long game without losing the current day",
    summary:
      "Shows how short-term pressure steals future value and how to make decisions that still look smart two weeks from now.",
    theme: themeForModule(14),
    badgeKey: moduleBadgeKey(14, "long-game"),
    badgeLabel: "Long Game",
    badgeDescription:
      "You can move for today without sacrificing the next month.",
    aiToolMoment:
      "AI can help model the short-term gain against the future cost so the tradeoff is visible.",
    estimatedMinutes: 18,
    prerequisites: sequentialPrerequisites(14),
    exportTags: ["future", "planning", "delayed-gratification"],
    parts: [
      partSeed({
        id: "module-14-part-01",
        moduleNumber: 14,
        partNumber: 1,
        heading: "The future gets stolen by today",
        beats: [
          "When the present gets loud, tomorrow gets easy to ignore.",
          "That trade feels normal in the moment and expensive later.",
          "Planning is the skill of making tomorrow visible enough to matter now.",
        ],
        sparkyReflection:
          "Short-term relief can tax the future hard. The operator checks the future before taking the relief.",
        transitionBridge:
          "Mark how far ahead you usually think when things get tight.",
        aiToolMoment:
          "AI can help you compare the immediate relief with the longer cost.",
        completionHint: "The current time horizon is visible.",
        unlockHint: "The next part ranks the wins by distance.",
        interaction: {
          type: "slider",
          label: "How far ahead do you usually think under pressure?",
          helper:
            "Show the usual planning horizon when stress is high.",
          min: 0,
          max: 10,
          step: 1,
          minLabel: "Now only",
          maxLabel: "Long view",
        },
      }),
      partSeed({
        id: "module-14-part-02",
        moduleNumber: 14,
        partNumber: 2,
        heading: "Rank short wins and long wins",
        beats: [
          "Some wins pay off instantly and cost more than they should.",
          "Other wins take longer but hold value better.",
          "The ranking helps show which tradeoff you keep making.",
        ],
        sparkyReflection:
          "The short win is tempting because it is near. The long win is usually the one that keeps the system stable.",
        transitionBridge:
          "Rank the wins from nearest to farthest future value.",
        aiToolMoment:
          "AI can help turn the ranking into a planning view instead of a guilt trip.",
        completionHint: "The win order is mapped.",
        unlockHint: "The final part is a plan that protects the future.",
        interaction: {
          type: "ranking",
          label: "Rank the gains",
          helper:
            "Put the fastest reward at the top if that is the one you usually chase.",
          limit: 4,
          options: [
            { id: "money-now", label: "Money now", description: "Instant relief that can cost later." },
            { id: "peace-now", label: "Peace now", description: "A quick calm that may avoid the harder task." },
            { id: "stability", label: "Stability", description: "A slower gain that holds better." },
            { id: "credibility", label: "Credibility", description: "A longer-term win that makes future doors easier." },
          ],
        },
      }),
      partSeed({
        id: "module-14-part-03",
        moduleNumber: 14,
        partNumber: 3,
        heading: "Plan for the future, not just the mood",
        beats: [
          "A real plan makes the future easier to see in the middle of a rough day.",
          "It gives the current day a job that does not blow up the next one.",
          "That is how delayed gratification starts to feel practical instead of abstract.",
        ],
        sparkyReflection:
          "A future-friendly move can be small. Small still counts if it keeps the path open.",
        transitionBridge:
          "Write one move that protects tomorrow from today's pressure.",
        aiToolMoment:
          "AI can compress the plan into a short line that keeps the future in view.",
        completionHint: "A future-protecting move is written.",
        unlockHint: "That move helps build stability systems next.",
        interaction: {
          type: "textarea",
          label: "Write your future-protecting move",
          helper: "One line. Make it real enough to do this week.",
          placeholder: "What can you do now that helps the next week?",
          minLength: 24,
        },
      }),
    ],
  }),
  buildModule({
    id: "module-15-stability-systems",
    slug: moduleSlug(15, "stability-systems"),
    moduleNumber: 15,
    title: "Building Stability Systems",
    subtitle: "Make the good move easier to repeat",
    summary:
      "Turns stability from a vague hope into a system of routines, supports, and checkpoints that can survive a bad day.",
    theme: themeForModule(15),
    badgeKey: moduleBadgeKey(15, "stability-systems"),
    badgeLabel: "Stability Systems",
    badgeDescription:
      "You can build a repeatable system instead of relying on mood.",
    aiToolMoment:
      "AI can help you build a simple system map and keep the pieces from becoming too vague.",
    estimatedMinutes: 19,
    prerequisites: sequentialPrerequisites(15),
    exportTags: ["stability", "systems", "routine"],
    parts: [
      partSeed({
        id: "module-15-part-01",
        moduleNumber: 15,
        partNumber: 1,
        heading: "Stability is a system, not a mood",
        beats: [
          "A good day can look like stability without being stable.",
          "The better test is whether the same support and routine can still work when the day is ugly.",
          "Systems survive mood. Mood does not survive every day.",
        ],
        sparkyReflection:
          "If the plan only works when you feel good, it is not a system yet.",
        transitionBridge:
          "Pick the supports that already hold you up on a normal day.",
        aiToolMoment:
          "AI can help sort supports into categories so the system is easier to see.",
        completionHint: "The current supports are named.",
        unlockHint: "The next step is to group the supports into a system.",
        interaction: {
          type: "card-selection",
          label: "Which support matters most right now?",
          helper: "Choose the support that actually changes the day.",
          options: [
            { id: "sleep", label: "Sleep", description: "Better rest changes the whole operating system." },
            { id: "money", label: "Money", description: "A tighter money lane reduces daily chaos." },
            { id: "calls", label: "Calls / reminders", description: "A reminder system keeps things from slipping." },
            { id: "food", label: "Food / routine", description: "Basic structure keeps the day from unraveling." },
          ],
        },
      }),
      partSeed({
        id: "module-15-part-02",
        moduleNumber: 15,
        partNumber: 2,
        heading: "Group the supports",
        beats: [
          "Stability gets stronger when the pieces are grouped and repeated.",
          "A routine is not perfect because it is repetitive. It is powerful because repetition lowers friction.",
          "The goal is to make the good move easier than the random move.",
        ],
        sparkyReflection:
          "What gets repeated gets easier. That is why the system has to be simple enough to survive a bad day.",
        transitionBridge:
          "Select the routines that already hold the day together.",
        aiToolMoment:
          "AI can help turn the support list into a stable routine map.",
        completionHint: "The routine set is selected.",
        unlockHint: "The final part is a working stability map.",
        interaction: {
          type: "multi-select",
          label: "Which routines keep things stable?",
          helper: "Pick the routines that matter when life gets messy.",
          minSelected: 1,
          options: [
            { id: "wake", label: "Wake / sleep window", description: "A time anchor that keeps the day from drifting." },
            { id: "check", label: "Check-ins", description: "A quick review keeps pressure visible." },
            { id: "calendar", label: "Calendar / reminders", description: "A system that keeps dates from disappearing." },
            { id: "prep", label: "Prep the next day", description: "Small prep lowers the morning cost." },
            { id: "reset", label: "Daily reset", description: "A repeatable close-out routine for the day." },
          ],
        },
      }),
      partSeed({
        id: "module-15-part-03",
        moduleNumber: 15,
        partNumber: 3,
        heading: "Write the stability map",
        beats: [
          "A stability map says what you do, what it protects, and what breaks if it is skipped.",
          "That is enough to make the system real.",
          "Real systems can be repeated and improved.",
        ],
        sparkyReflection:
          "Make the map practical. If it cannot be used, it is just a nice idea.",
        transitionBridge:
          "Write one simple stability map you can use this week.",
        aiToolMoment:
          "AI can help turn the map into a short operational checklist.",
        completionHint: "A stability map is written.",
        unlockHint: "That map can now support manipulation detection.",
        interaction: {
          type: "structured-block",
          label: "Stability map",
          helper: "Use the fields to lock the system into something repeatable.",
          fields: [
            {
              key: "routine",
              label: "Routine",
              placeholder: "The repeatable move",
              kind: "text",
              required: true,
            },
            {
              key: "protects",
              label: "What it protects",
              placeholder: "What gets better when this happens",
              kind: "textarea",
              required: true,
            },
            {
              key: "breaks",
              label: "What breaks if skipped",
              placeholder: "The cost when this routine disappears",
              kind: "textarea",
              required: true,
            },
          ],
        },
      }),
    ],
  }),
  buildModule({
    id: "module-16-manipulation-detection",
    slug: moduleSlug(16, "manipulation-detection"),
    moduleNumber: 16,
    title: "Manipulation and Influence Detection",
    subtitle: "Spot the pressure before it looks like consent",
    summary:
      "Shows how manipulation hides inside pressure, urgency, and guilt, then gives a clean way to check the move before you agree.",
    theme: themeForModule(16),
    badgeKey: moduleBadgeKey(16, "manipulation-detector"),
    badgeLabel: "Manipulation Detector",
    badgeDescription:
      "You can spot pressure, guilt, and bait before they become a bad agreement.",
    aiToolMoment:
      "AI can act like a flashlight here. It helps spot the pressure pattern without turning every request into a threat.",
    estimatedMinutes: 19,
    prerequisites: sequentialPrerequisites(16),
    exportTags: ["manipulation", "influence", "pressure"],
    parts: [
      partSeed({
        id: "module-16-part-01",
        moduleNumber: 16,
        partNumber: 1,
        heading: "How influence gets hidden",
        beats: [
          "Manipulation often shows up as urgency, guilt, flattery, confusion, or a story that makes you feel behind before you even answer.",
          "The pressure is often the point.",
          "When the pressure is the point, the request needs a harder look.",
        ],
        sparkyReflection:
          "If the room is trying to make you rush, the room may be steering you more than it is informing you.",
        transitionBridge:
          "Choose the influence pattern that catches you fastest.",
        aiToolMoment:
          "AI can help label the pressure pattern so it is easier to catch next time.",
        completionHint: "The influence pattern is named.",
        unlockHint: "The next step compares pressure to a real request.",
        interaction: {
          type: "card-selection",
          label: "What hides the influence most often?",
          helper: "Pick the pattern that gets you to say yes too fast.",
          options: [
            { id: "urgency", label: "Urgency", description: "Everything needs a yes right now." },
            { id: "guilt", label: "Guilt", description: "Saying no is framed as being selfish or disloyal." },
            { id: "flattery", label: "Flattery", description: "Praise is used to lower the guard." },
            { id: "confusion", label: "Confusion", description: "Too many words make the room hard to read." },
          ],
        },
      }),
      partSeed({
        id: "module-16-part-02",
        moduleNumber: 16,
        partNumber: 2,
        heading: "Pressure versus request",
        beats: [
          "A real request can handle a pause.",
          "A manipulative move usually hates the pause because the pause exposes it.",
          "That distinction helps you see whether the ask is clean or loaded.",
        ],
        sparkyReflection:
          "A healthy request can wait for your brain to catch up. Pressure hates that.",
        transitionBridge:
          "Choose the frame that feels more like a real request than a pressure move.",
        aiToolMoment:
          "AI can compare the request and the pressure so the difference is obvious.",
        completionHint: "The cleaner frame is selected.",
        unlockHint: "The final part is an exit line and a test line.",
        interaction: {
          type: "comparison",
          label: "Which frame is cleaner?",
          helper:
            "Pick the side that feels like an honest request, not a shove.",
          left: {
            id: "request",
            label: "Request",
            description: "The ask leaves room for thought and answer.",
          },
          right: {
            id: "pressure",
            label: "Pressure",
            description: "The ask tries to remove your space to choose.",
          },
        },
      }),
      partSeed({
        id: "module-16-part-03",
        moduleNumber: 16,
        partNumber: 3,
        heading: "Write the exit and test line",
        beats: [
          "The exit line stops the bad move. The test line checks the request before you agree.",
          "Both need to be short and calm.",
          "That keeps the decision in your hands.",
        ],
        sparkyReflection:
          "Do not let a loaded ask become a default yes. Read it first.",
        transitionBridge:
          "Write one line to slow the ask and one line to exit if needed.",
        aiToolMoment:
          "Ask AI to compress the two lines so they stay short and usable.",
        completionHint: "An exit line and a test line are written.",
        unlockHint: "That helps decision-making under stress next.",
        interaction: {
          type: "structured-block",
          label: "Pressure response lines",
          helper: "Write both lines like you may need them in the real world.",
          fields: [
            {
              key: "testLine",
              label: "Test line",
              placeholder: "The line that buys time to think",
              kind: "textarea",
              required: true,
            },
            {
              key: "exitLine",
              label: "Exit line",
              placeholder: "The line that ends the exchange if needed",
              kind: "textarea",
              required: true,
            },
            {
              key: "risk",
              label: "What risk this avoids",
              placeholder: "What happens if you agree too fast",
              kind: "textarea",
              required: true,
            },
          ],
        },
      }),
    ],
  }),
  buildModule({
    id: "module-17-decision-making",
    slug: moduleSlug(17, "decision-making"),
    moduleNumber: 17,
    title: "Decision Making Under Stress",
    subtitle: "Choose with the whole picture, not just the heat",
    summary:
      "Builds a stress-tested decision process that looks at consequence, timing, and risk before the reaction takes over.",
    theme: themeForModule(17),
    badgeKey: moduleBadgeKey(17, "decision-filter"),
    badgeLabel: "Decision Filter",
    badgeDescription:
      "You can slow the choice long enough to see the cost.",
    aiToolMoment:
      "AI can help score the options against consequence and timing so the decision gets less foggy.",
    estimatedMinutes: 18,
    prerequisites: sequentialPrerequisites(17),
    exportTags: ["decision-making", "stress", "choice"],
    parts: [
      partSeed({
        id: "module-17-part-01",
        moduleNumber: 17,
        partNumber: 1,
        heading: "Stress narrows the field",
        beats: [
          "When stress rises, the brain often sees fewer options than are actually there.",
          "That narrowing can make a bad choice feel like the only choice.",
          "The operator job is to widen the field before moving.",
        ],
        sparkyReflection:
          "Stress is a filter. Useful sometimes, misleading other times.",
        transitionBridge:
          "Mark the stress level that narrows your choices the most.",
        aiToolMoment:
          "AI can help label the stress level so the decision process is easier to track.",
        completionHint: "The stress narrow point is identified.",
        unlockHint: "The next part ranks the choices, not just the feelings.",
        interaction: {
          type: "slider",
          label: "How high does stress need to get before choices shrink?",
          helper: "Show the point where you start seeing fewer options.",
          min: 0,
          max: 10,
          step: 1,
          minLabel: "Wide",
          maxLabel: "Narrow",
        },
      }),
      partSeed({
        id: "module-17-part-02",
        moduleNumber: 17,
        partNumber: 2,
        heading: "Rank by consequence",
        beats: [
          "Fast choices are not always good choices.",
          "The better move is often to rank by consequence, not just by comfort.",
          "That ranking keeps you from trading away the future for a small relief.",
        ],
        sparkyReflection:
          "Comfort is a factor. It is not the whole scoreboard.",
        transitionBridge:
          "Rank the option set by consequence.",
        aiToolMoment:
          "AI can help score the options so consequence is visible instead of vague.",
        completionHint: "The consequence order is mapped.",
        unlockHint: "The final part is the decision check.",
        interaction: {
          type: "ranking",
          label: "Rank the options",
          helper: "Put the highest consequence option first if that is the one you keep choosing.",
          limit: 4,
          options: [
            { id: "fast-relief", label: "Fast relief", description: "Feels good now, may cost later." },
            { id: "keep-peace", label: "Keep peace", description: "Avoids conflict but may hide the issue." },
            { id: "protect-record", label: "Protect the record", description: "Keeps the long-term story cleaner." },
            { id: "protect-future", label: "Protect the future", description: "The choice that pays off later." },
          ],
        },
      }),
      partSeed({
        id: "module-17-part-03",
        moduleNumber: 17,
        partNumber: 3,
        heading: "Use the decision check",
        beats: [
          "A decision check is just a short series of questions that keep the reaction from deciding alone.",
          "What is the cost, what is the timing, what is the record, and what happens if you wait a little longer?",
          "That is enough to change a lot of bad outcomes.",
        ],
        sparkyReflection:
          "The pause is part of the decision. Use it.",
        transitionBridge:
          "Write one decision check you can use when the pressure spikes.",
        aiToolMoment:
          "AI can compress the decision check into a simple field card.",
        completionHint: "A decision check exists in usable form.",
        unlockHint: "That check helps with credibility work next.",
        interaction: {
          type: "structured-block",
          label: "Decision check",
          helper: "Keep it short and repeatable.",
          fields: [
            {
              key: "cost",
              label: "Cost",
              placeholder: "What does this choice cost now and later?",
              kind: "textarea",
              required: true,
            },
            {
              key: "wait",
              label: "Wait question",
              placeholder: "What changes if I wait 10 minutes?",
              kind: "textarea",
              required: true,
            },
            {
              key: "record",
              label: "Record",
              placeholder: "What does this choice do to the record?",
              kind: "textarea",
              required: true,
            },
          ],
        },
      }),
    ],
  }),
  buildModule({
    id: "module-18-credibility-trust",
    slug: moduleSlug(18, "credibility-trust"),
    moduleNumber: 18,
    title: "Rebuilding Credibility and Trust",
    subtitle: "Make the record easier to believe",
    summary:
      "Focuses on the moves that actually rebuild credibility: repetition, clarity, accountability, and visible follow-through.",
    theme: themeForModule(18),
    badgeKey: moduleBadgeKey(18, "credibility-rebuilder"),
    badgeLabel: "Credibility Rebuilder",
    badgeDescription:
      "You can show a stronger pattern without overselling it.",
    aiToolMoment:
      "AI can help organize the credibility pattern into a short, believable summary.",
    estimatedMinutes: 19,
    prerequisites: sequentialPrerequisites(18),
    exportTags: ["credibility", "trust", "follow-through"],
    parts: [
      partSeed({
        id: "module-18-part-01",
        moduleNumber: 18,
        partNumber: 1,
        heading: "Words versus proof",
        beats: [
          "People do not rebuild trust from words alone.",
          "Words matter, but proof is what makes the words believable.",
          "The gap between words and proof is where credibility gets tested.",
        ],
        sparkyReflection:
          "A clean statement without proof is just a statement. The pattern is what changes the read.",
        transitionBridge:
          "Choose the side that feels more credible in real life.",
        aiToolMoment:
          "AI can help compare the statement against the proof pattern so the gap is visible.",
        completionHint: "The credibility side is identified.",
        unlockHint: "The next part maps what actually repairs credibility.",
        interaction: {
          type: "comparison",
          label: "Which matters more for credibility right now?",
          helper: "Pick the side that the room would trust more.",
          left: {
            id: "words",
            label: "Words",
            description: "The explanation or promise being made.",
          },
          right: {
            id: "proof",
            label: "Proof",
            description: "The repeated pattern that can be checked.",
          },
        },
      }),
      partSeed({
        id: "module-18-part-02",
        moduleNumber: 18,
        partNumber: 2,
        heading: "What actually repairs credibility",
        beats: [
          "Repeated follow-through repairs credibility faster than speeches do.",
          "Clear timelines, clean updates, and visible completion matter because they reduce uncertainty.",
          "Repair is a pattern, not a performance.",
        ],
        sparkyReflection:
          "Credibility is rebuilt by making the next move easy to verify.",
        transitionBridge:
          "Select the credibility repairs that matter most now.",
        aiToolMoment:
          "AI can help sort repair moves from image moves.",
        completionHint: "The credibility repair pattern is selected.",
        unlockHint: "The final part is a direct accountability line.",
        interaction: {
          type: "multi-select",
          label: "Which repairs matter most?",
          helper: "Pick the moves that would actually change the read.",
          minSelected: 1,
          options: [
            { id: "show-up", label: "Show up on time", description: "The schedule becomes believable." },
            { id: "update", label: "Give clear updates", description: "People are not left guessing." },
            { id: "finish", label: "Finish what you start", description: "Completion becomes visible." },
            { id: "own", label: "Own mistakes cleanly", description: "Accountability lowers the spin." },
            { id: "repeat", label: "Repeat the pattern", description: "The move has to happen more than once." },
          ],
        },
      }),
      partSeed({
        id: "module-18-part-03",
        moduleNumber: 18,
        partNumber: 3,
        heading: "Write the accountability line",
        beats: [
          "A credibility line does not beg. It says what is true, what changed, and what the next proof point will be.",
          "That gives the other person something concrete to watch.",
          "Concrete is stronger than vague reassurance.",
        ],
        sparkyReflection:
          "Do not try to sound perfect. Sound specific and steady.",
        transitionBridge:
          "Write one accountability line that a real person could verify later.",
        aiToolMoment:
          "AI can trim the accountability line until it is clean and not inflated.",
        completionHint: "An accountability line is written.",
        unlockHint: "That line feeds purpose and direction next.",
        interaction: {
          type: "textarea",
          label: "Write the accountability line",
          helper: "One short paragraph. State the fact and the proof point.",
          placeholder: "What is true, what changed, and what can be checked?",
          minLength: 35,
        },
      }),
    ],
  }),
  buildModule({
    id: "module-19-purpose-direction",
    slug: moduleSlug(19, "purpose-direction"),
    moduleNumber: 19,
    title: "Meaning, Purpose, and Direction",
    subtitle: "Give the work a reason that lasts",
    summary:
      "Connects the rebuild to a direction so the work is not just reaction management but a real path with a reason behind it.",
    theme: themeForModule(19),
    badgeKey: moduleBadgeKey(19, "direction-setter"),
    badgeLabel: "Direction Setter",
    badgeDescription:
      "You can name the reason and keep the work pointed somewhere useful.",
    aiToolMoment:
      "AI can help you turn scattered reasons into a shorter direction statement that actually holds up.",
    estimatedMinutes: 18,
    prerequisites: sequentialPrerequisites(19),
    exportTags: ["purpose", "direction", "meaning"],
    parts: [
      partSeed({
        id: "module-19-part-01",
        moduleNumber: 19,
        partNumber: 1,
        heading: "What gives the work meaning",
        beats: [
          "The work needs a reason bigger than just not messing up.",
          "A real reason can be family, freedom, work, dignity, money, stability, or just not handing the next year to the old pattern.",
          "Without a reason, the system gets tired faster.",
        ],
        sparkyReflection:
          "Purpose is fuel. If the fuel is weak, the engine starts to stall.",
        transitionBridge:
          "Choose the reason that actually gives this work weight.",
        aiToolMoment:
          "AI can help name the purpose without making it sound fake or inflated.",
        completionHint: "The main reason is identified.",
        unlockHint: "The next part ranks the values behind the reason.",
        interaction: {
          type: "branching",
          label: "What gives this work meaning right now?",
          helper: "Pick the reason that feels most real.",
          branches: [
            {
              id: "family",
              label: "Family",
              description: "The work is about becoming safer and more reliable for others.",
              followUp: "Use that reason to shape the next choice.",
            },
            {
              id: "freedom",
              label: "Freedom",
              description: "The work is about protecting future options and space.",
              followUp: "Keep the future open with the next move.",
            },
            {
              id: "dignity",
              label: "Dignity",
              description: "The work is about standing on a record that you can respect.",
              followUp: "Use dignity as the standard for the next decision.",
            },
          ],
        },
      }),
      partSeed({
        id: "module-19-part-02",
        moduleNumber: 19,
        partNumber: 2,
        heading: "Rank the values",
        beats: [
          "Values matter when they show up in a hard tradeoff.",
          "Ranking them helps you see which one is actually driving the choice.",
          "That makes the direction stronger.",
        ],
        sparkyReflection:
          "If every value is ranked first, none of them are really guiding the move.",
        transitionBridge:
          "Rank the values that guide your direction.",
        aiToolMoment:
          "AI can turn the value order into a sharper direction map.",
        completionHint: "The value order is visible.",
        unlockHint: "The final part turns the values into a direction statement.",
        interaction: {
          type: "ranking",
          label: "Rank the values",
          helper: "Put the most important value at the top.",
          limit: 4,
          options: [
            { id: "freedom", label: "Freedom", description: "The ability to keep options open." },
            { id: "stability", label: "Stability", description: "The ability to keep life from wobbling." },
            { id: "family", label: "Family", description: "The people who feel the effects of the pattern." },
            { id: "dignity", label: "Dignity", description: "The feeling of being able to stand on the record." },
          ],
        },
      }),
      partSeed({
        id: "module-19-part-03",
        moduleNumber: 19,
        partNumber: 3,
        heading: "Write the direction statement",
        beats: [
          "The direction statement should sound like a real path, not a slogan.",
          "It says where the work is going and why it matters.",
          "That gives the operator something to steer toward.",
        ],
        sparkyReflection:
          "Direction is what keeps the system from living only in reaction mode.",
        transitionBridge:
          "Write one direction statement that could hold for the next season of your life.",
        aiToolMoment:
          "AI can help compress the direction into one line that still feels true.",
        completionHint: "A direction statement is written.",
        unlockHint: "The final module is the integration pass.",
        interaction: {
          type: "textarea",
          label: "Write your direction statement",
          helper: "One short paragraph. Make it specific enough to matter.",
          placeholder: "Where is this work pointed, and why?",
          minLength: 35,
        },
      }),
    ],
  }),
  buildModule({
    id: "module-20-integration-operator",
    slug: moduleSlug(20, "integration-operator"),
    moduleNumber: 20,
    title: "Integration",
    subtitle: "Be the operator instead of the reaction",
    summary:
      "Pulls the earlier modules together into a working operating style: clear, grounded, and able to choose the next move without losing the record.",
    theme: themeForModule(20),
    badgeKey: moduleBadgeKey(20, "operator-state"),
    badgeLabel: "Operator State",
    badgeDescription:
      "You can run the system instead of getting run by the first reaction.",
    aiToolMoment:
      "AI is the final mirror here. It helps you review the whole pattern so you can see where the operator already showed up.",
    estimatedMinutes: 20,
    prerequisites: sequentialPrerequisites(20),
    exportTags: ["integration", "operator", "systems"],
    parts: [
      partSeed({
        id: "module-20-part-01",
        moduleNumber: 20,
        partNumber: 1,
        heading: "What changed",
        beats: [
          "Integration starts by seeing what changed across the whole system, not just one module at a time.",
          "The pattern is the point. The pattern is what tells you the work is becoming usable.",
          "That is how the build stops being theory and starts being operating logic.",
        ],
        sparkyReflection:
          "The record is useful when it shows movement that holds across scenes. That is the point of the full system.",
        transitionBridge:
          "Write the biggest change you see in yourself across the modules so far.",
        aiToolMoment:
          "AI can help summarize the change without turning it into a victory speech.",
        completionHint: "The biggest change is named.",
        unlockHint: "The next part compares reaction mode and operator mode directly.",
        interaction: {
          type: "textarea",
          label: "What changed most?",
          helper: "One honest paragraph about the biggest shift you see.",
          placeholder: "What is different now compared with the start?",
          minLength: 40,
        },
      }),
      partSeed({
        id: "module-20-part-02",
        moduleNumber: 20,
        partNumber: 2,
        heading: "Reaction mode versus operator mode",
        beats: [
          "Reaction mode moves first and explains later.",
          "Operator mode checks the scene, checks the record, and then moves.",
          "That difference changes the outcome more than any single trick does.",
        ],
        sparkyReflection:
          "Operator mode is not cold. It is deliberate. That is the whole advantage.",
        transitionBridge:
          "Choose the mode that describes your best real-world move.",
        aiToolMoment:
          "AI can help compare your reaction mode and your operator mode so the difference stays visible.",
        completionHint: "Operator mode is selected as the better frame.",
        unlockHint: "The final part is the operating standard you want to keep.",
        interaction: {
          type: "comparison",
          label: "Which mode fits the work you want now?",
          helper:
            "Choose the side that matches the way you want to operate.",
          left: {
            id: "reaction",
            label: "Reaction mode",
            description: "Fast, automatic, and driven by the first alarm.",
          },
          right: {
            id: "operator",
            label: "Operator mode",
            description: "Measured, checked, and guided by the record.",
          },
        },
      }),
      partSeed({
        id: "module-20-part-03",
        moduleNumber: 20,
        partNumber: 3,
        heading: "Set the operating standard",
        beats: [
          "The operating standard is what you promise to yourself the next time pressure shows up.",
          "It should be small, repeatable, and clear enough to survive the moment.",
          "That is how the whole system becomes usable outside the app.",
        ],
        sparkyReflection:
          "Operator mode is built from repeatable standards, not from one good day.",
        transitionBridge:
          "Write your operating standard in one short block.",
        aiToolMoment:
          "Ask AI to tighten the standard into a short operator rule you can keep.",
        completionHint: "The operating standard is written.",
        unlockHint: "This completes the module path and closes the loop.",
        interaction: {
          type: "structured-block",
          label: "Operating standard",
          helper:
            "Write the rule you want to live by when the next hard scene hits.",
          fields: [
            {
              key: "rule",
              label: "Operating rule",
              placeholder: "The rule you will follow under pressure",
              kind: "textarea",
              required: true,
            },
            {
              key: "proof",
              label: "Proof point",
              placeholder: "What will show the rule is being used?",
              kind: "textarea",
              required: true,
            },
            {
              key: "next",
              label: "Next move",
              placeholder: "The next real-world move after this module",
              kind: "textarea",
              required: true,
            },
          ],
        },
      }),
    ],
  }),
];

export const MODULE_COUNT = MODULE_REGISTRY.length;
export const MODULE_NUMBER_SEQUENCE = MODULE_REGISTRY.map((module) => module.moduleNumber);
export const MODULE_BADGE_CATALOG = MODULE_REGISTRY.map((module) => ({
  badgeKey: module.badgeKey,
  badgeLabel: module.badgeLabel,
  badgeDescription: module.badgeDescription,
  moduleNumber: module.moduleNumber,
}));

export function getModuleDefinition(moduleNumberOrSlug: number | string) {
  if (typeof moduleNumberOrSlug === "number") {
    return MODULE_REGISTRY.find((module) => module.moduleNumber === moduleNumberOrSlug) ?? null;
  }

  const normalized = moduleNumberOrSlug.trim().toLowerCase();
  return (
    MODULE_REGISTRY.find(
      (module) =>
        module.slug === normalized ||
        module.id === normalized ||
        String(module.moduleNumber) === normalized,
    ) ?? null
  );
}

export function getModuleByNumber(moduleNumber: number) {
  return getModuleDefinition(moduleNumber);
}

export function getModuleIndex(moduleNumber: number) {
  return MODULE_REGISTRY.findIndex((module) => module.moduleNumber === moduleNumber);
}

export function getSequentialModuleNumbers() {
  return [...MODULE_NUMBER_SEQUENCE];
}

export function getPreviousModuleNumber(moduleNumber: number) {
  return moduleNumber > 1 ? moduleNumber - 1 : null;
}

export function getNextModuleNumber(moduleNumber: number) {
  return moduleNumber < MODULE_COUNT ? moduleNumber + 1 : null;
}
