"use client";

import { useEffect, useMemo, useState } from "react";
import FMProductShell from "../fm/FMProductShell";
import { useFMShellState } from "../fm/useFMShellState";
import {
  DEFAULT_CONSENT_DRAFT,
  DEFAULT_SUPPORT_CONTACT_DRAFT,
  SHARED_DOMAIN_LABELS,
  SUPPORT_ROLE_LABELS,
  buildConsentSummary,
  createConsentGrant,
  createEmptySupportCircleState,
  createSupportContact,
  getActiveSupportContacts,
  getConsentGrantForContact,
  getSupportViewPath,
  loadSupportCircleState,
  revokeSupportContact,
  saveSupportCircleState,
  validateConsentGrantDraft,
  validateSupportContactDraft,
} from "../../lib/support-circle/support-circle-state";
import type {
  ConsentGrantDraft,
  ConsentGrantValidation,
  SupportCircleState,
  SupportCircleStep,
  SupportContactDraft,
  SupportContactValidation,
} from "../../lib/support-circle/support-circle-types";
import ConsentSettingsPanel from "./ConsentSettingsPanel";
import ConsentSummaryBlock from "./ConsentSummaryBlock";
import InviteContactForm from "./InviteContactForm";
import RevokeAccessButton from "./RevokeAccessButton";
import SupporterDashboard from "./SupporterDashboard";

function formatDate(value: string): string {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "numeric",
  }).format(new Date(value));
}

function hasErrors(errors: Record<string, string | undefined>): boolean {
  return Object.values(errors).some(Boolean);
}

export default function SupportCircleDashboard() {
  const shell = useFMShellState();
  const [state, setState] = useState<SupportCircleState>(() =>
    createEmptySupportCircleState(),
  );
  const [step, setStep] = useState<SupportCircleStep>("invite");
  const [contactDraft, setContactDraft] = useState<SupportContactDraft>(
    DEFAULT_SUPPORT_CONTACT_DRAFT,
  );
  const [grantDraft, setGrantDraft] =
    useState<ConsentGrantDraft>(DEFAULT_CONSENT_DRAFT);
  const [contactErrors, setContactErrors] = useState<SupportContactValidation>({});
  const [grantErrors, setGrantErrors] = useState<ConsentGrantValidation>({});
  const [selectedContactId, setSelectedContactId] = useState<string | undefined>();
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  useEffect(() => {
    const loadedState = loadSupportCircleState();
    const firstActiveContact = getActiveSupportContacts(loadedState)[0];
    setState(loadedState);
    setSelectedContactId(firstActiveContact?.id);
  }, []);

  const activeContacts = useMemo(() => getActiveSupportContacts(state), [state]);
  const selectedContact = useMemo(
    () =>
      activeContacts.find((contact) => contact.id === selectedContactId) ??
      activeContacts[0],
    [activeContacts, selectedContactId],
  );
  const selectedGrant = selectedContact
    ? getConsentGrantForContact(state, selectedContact.id)
    : undefined;

  function persistState(nextState: SupportCircleState): void {
    setState(nextState);
    saveSupportCircleState(nextState);
  }

  function handleInviteContinue(): void {
    const errors = validateSupportContactDraft(contactDraft);
    setContactErrors(errors);

    if (!hasErrors(errors)) {
      setStep("consent");
    }
  }

  function handleConsentReview(): void {
    const errors = validateConsentGrantDraft(grantDraft);
    setGrantErrors(errors);

    if (!hasErrors(errors)) {
      setStep("summary");
    }
  }

  function confirmAccess(): void {
    const contact = createSupportContact(contactDraft);
    const grant = createConsentGrant(contact.id, grantDraft);
    const nextState: SupportCircleState = {
      contacts: [contact, ...state.contacts],
      grants: [grant, ...state.grants],
      updatedAt: new Date().toISOString(),
    };

    persistState(nextState);
    setSelectedContactId(contact.id);
    setContactDraft(DEFAULT_SUPPORT_CONTACT_DRAFT);
    setGrantDraft(DEFAULT_CONSENT_DRAFT);
    setContactErrors({});
    setGrantErrors({});
    setStep("invite");
  }

  function revokeAccess(contactId: string): void {
    const nextState = revokeSupportContact(state, contactId);
    persistState(nextState);
    const nextActiveContact = getActiveSupportContacts(nextState)[0];
    setSelectedContactId(nextActiveContact?.id);
  }

  async function copySupportPath(path: string): Promise<void> {
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      setCopiedPath(path);
      return;
    }

    await navigator.clipboard.writeText(`${window.location.origin}${path}`);
    setCopiedPath(path);
  }

  return (
    <FMProductShell
      description="Invite a caseworker, sponsor, parent, mentor, or trusted person into a clear weekly picture. The user chooses what is shared, and access can be revoked anytime."
      eyebrow="Support Circle"
      title="Permissioned support, not surveillance."
      {...shell}
    >
      <div className="grid gap-5 xl:grid-cols-[0.9fr_1.1fr]">
        <div className="space-y-5">
          {step === "invite" ? (
            <InviteContactForm
              draft={contactDraft}
              errors={contactErrors}
              onChange={(draft) => {
                setContactDraft(draft);
                setContactErrors({});
              }}
              onContinue={handleInviteContinue}
            />
          ) : null}

          {step === "consent" ? (
            <ConsentSettingsPanel
              draft={grantDraft}
              errors={grantErrors}
              onBack={() => setStep("invite")}
              onChange={(draft) => {
                setGrantDraft(draft);
                setGrantErrors({});
              }}
              onReview={handleConsentReview}
            />
          ) : null}

          {step === "summary" ? (
            <ConsentSummaryBlock
              contactDraft={contactDraft}
              grantDraft={grantDraft}
              onChangeSettings={() => setStep("consent")}
              onConfirm={confirmAccess}
            />
          ) : null}

          <section className="rounded-lg border border-white/10 bg-[#0b0d10] p-5">
            <h2 className="text-lg font-black text-white">Consent rule</h2>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              User owns all access. Legal starts off. Drift signals start off.
              No invitation is sent automatically. Supporters get a read-only
              view only after access is confirmed.
            </p>
          </section>
        </div>

        <div className="grid gap-5">
          <section className="rounded-lg border border-white/10 bg-[#0b0d10] p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-lg font-black text-white">Support circle</h2>
                <p className="mt-1 text-sm leading-6 text-slate-400">
                  Each person gets only the access granted to them.
                </p>
              </div>
              <span className="rounded-md border border-[#00ff41]/25 bg-[#00ff41]/10 px-2.5 py-1 text-xs font-semibold text-[#e8c96d]">
                {activeContacts.length} active
              </span>
            </div>

            {activeContacts.length > 0 ? (
              <div className="mt-4 grid gap-3">
                {activeContacts.map((contact) => {
                  const grant = getConsentGrantForContact(state, contact.id);
                  const supportPath = getSupportViewPath(contact);
                  const active = selectedContact?.id === contact.id;

                  return (
                    <div
                      className={`rounded-lg border p-4 ${
                        active
                          ? "border-[#00ff41]/40 bg-[#00ff41]/10"
                          : "border-white/10 bg-black/25"
                      }`}
                      key={contact.id}
                    >
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                        <button
                          className="text-left focus:outline-none focus:ring-2 focus:ring-[#00ff41]/50"
                          onClick={() => setSelectedContactId(contact.id)}
                          type="button"
                        >
                          <p className="font-black text-white">{contact.name}</p>
                          <p className="mt-1 text-sm text-slate-400">
                            {SUPPORT_ROLE_LABELS[contact.role]}
                            {contact.email ? ` - ${contact.email}` : ""}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            Invited {formatDate(contact.invitedAt)}
                          </p>
                        </button>
                        <RevokeAccessButton
                          contactName={contact.name}
                          onRevoke={() => revokeAccess(contact.id)}
                        />
                      </div>

                      {grant ? (
                        <div className="mt-3">
                          <div className="flex flex-wrap gap-2">
                            {grant.domains.map((domain) => (
                              <span
                                className="rounded-md border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs font-semibold text-slate-300"
                                key={domain}
                              >
                                {SHARED_DOMAIN_LABELS[domain]}
                              </span>
                            ))}
                          </div>
                          <p className="mt-3 text-xs leading-5 text-slate-500">
                            {buildConsentSummary(contact, grant)}
                          </p>
                        </div>
                      ) : null}

                      {supportPath ? (
                        <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
                          <code className="min-w-0 flex-1 truncate rounded-md border border-white/10 bg-black/30 px-3 py-2 text-xs text-slate-300">
                            {supportPath}
                          </code>
                          <button
                            className="rounded-md border border-white/10 px-3 py-2 text-xs font-bold text-slate-200 transition hover:border-white/25 hover:bg-white/[0.03]"
                            onClick={() => void copySupportPath(supportPath)}
                            type="button"
                          >
                            {copiedPath === supportPath ? "Copied" : "Copy link"}
                          </button>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="mt-4 rounded-lg border border-white/10 bg-black/25 p-4">
                <p className="font-bold text-white">No active supporters</p>
                <p className="mt-2 text-sm leading-6 text-slate-400">
                  Start by inviting one trusted person and choosing exactly what
                  they can see.
                </p>
              </div>
            )}
          </section>

          <SupporterDashboard contact={selectedContact} grant={selectedGrant} />
        </div>
      </div>
    </FMProductShell>
  );
}
