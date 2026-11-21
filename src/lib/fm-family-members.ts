import type { FMFamilyMember } from "../types/fm-family";

export const FM_FAMILY_MEMBERS: FMFamilyMember[] = [
  {
    id: "joyce-callister",
    firstName: "Joyce",
    lastName: "Callister",
    fullName: "Joyce Callister",
    role: "grandmother",
    side: "extended",
    isLiving: true,
    notes:
      "Kirk's grandmother. Keep recognition gentle, private, and useful only as quiet context.",
    aliases: ["Grandma Joyce"],
    easterEggLine:
      "Quiet family context: Joyce should be recognized with warmth, restraint, and privacy.",
  },
  {
    id: "wiley",
    firstName: "Wiley",
    fullName: "Wiley",
    role: "grandfather",
    side: "extended",
    isLiving: false,
    notes:
      "Kirk's grandfather and Joyce's husband. Wiley passed a few years ago, and Joyce misses him dearly.",
    aliases: ["Grandpa Wiley"],
    easterEggLine:
      "Quiet family context: Wiley carries memory, respect, and care around Joyce.",
  },
  {
    id: "ray-bradford",
    firstName: "Ray",
    lastName: "Bradford",
    fullName: "Ray Bradford",
    role: "father",
    side: "immediate",
    isLiving: true,
    notes: "Kirk's father. Recognition should stay practical and private.",
    aliases: ["Dad"],
    easterEggLine:
      "Quiet family context: Ray should be treated as close family without making it public.",
  },
  {
    id: "laurie-bradford",
    firstName: "Laurie",
    lastName: "Bradford",
    fullName: "Laurie Bradford",
    role: "mother",
    side: "immediate",
    isLiving: true,
    notes: "Kirk's mother. Recognition should stay grounded, respectful, and private.",
    aliases: ["Mom"],
    easterEggLine:
      "Quiet family context: Laurie should be recognized with calm, practical warmth.",
  },
  {
    id: "jessica-bradford",
    firstName: "Jessica",
    lastName: "Bradford",
    fullName: "Jessica Bradford",
    role: "sister",
    side: "immediate",
    isLiving: true,
    notes: "Kirk's sister. Keep any recognition subtle and behind the scenes.",
    aliases: [],
    easterEggLine:
      "Quiet family context: Jessica is family; keep the tone familiar without calling attention to it.",
  },
  {
    id: "brittany-bradford",
    firstName: "Brittany",
    lastName: "Bradford",
    fullName: "Brittany Bradford",
    role: "sister",
    side: "immediate",
    isLiving: true,
    notes: "Kirk's sister. Keep any recognition subtle and behind the scenes.",
    aliases: [],
    easterEggLine:
      "Quiet family context: Brittany is family; keep the recognition private and useful.",
  },
  {
    id: "victoria-bradford",
    firstName: "Victoria",
    lastName: "Bradford",
    fullName: "Victoria Bradford",
    role: "sister",
    side: "immediate",
    isLiving: true,
    notes: "Kirk's sister. Keep any recognition subtle and behind the scenes.",
    aliases: [],
    easterEggLine:
      "Quiet family context: Victoria is family; stay warm, calm, and understated.",
  },
  {
    id: "garrett-bradford",
    firstName: "Garrett",
    lastName: "Bradford",
    fullName: "Garrett Bradford",
    role: "brother",
    side: "immediate",
    isLiving: true,
    notes: "Kirk's brother. Keep any recognition subtle and behind the scenes.",
    aliases: [],
    easterEggLine:
      "Quiet family context: Garrett is family; keep the app response grounded and low-key.",
  },
  {
    id: "dillon-bradford",
    firstName: "Dillon",
    lastName: "Bradford",
    fullName: "Dillon Bradford",
    role: "brother",
    side: "immediate",
    isLiving: true,
    notes:
      "Kirk's little brother. Keep recognition subtle, private, and steady-support oriented.",
    aliases: [],
    easterEggLine:
      "Quiet family context: Dillon is Kirk's little brother and should be handled with warmth, restraint, and practical support.",
  },
];

export function getFMFamilyMembers(): FMFamilyMember[] {
  return FM_FAMILY_MEMBERS.slice();
}

export function getFMFamilyMemberById(id: string): FMFamilyMember | undefined {
  return FM_FAMILY_MEMBERS.find((member) => member.id === id);
}
