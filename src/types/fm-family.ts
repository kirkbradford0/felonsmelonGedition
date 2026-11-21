export type FMFamilyRole =
  | "grandmother"
  | "grandfather"
  | "mother"
  | "father"
  | "sister"
  | "brother";

export type FMFamilySide = "immediate" | "extended" | "maternal" | "paternal" | "unknown";

export type FMFamilyMember = {
  id: string;
  firstName: string;
  lastName?: string;
  fullName: string;
  role: FMFamilyRole;
  side: FMFamilySide;
  isLiving?: boolean;
  notes?: string;
  aliases?: string[];
  easterEggLine: string;
};
