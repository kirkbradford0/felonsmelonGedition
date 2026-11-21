export type FMConsentRow = {
  user_id: string;
  consent_active_use: boolean;
  consent_data_use: boolean;
  consented_at: string;
};

export type FMConsentInsert = FMConsentRow;

export type FMConsentStatusResponse = {
  ok: true;
  consent: FMConsentRow | null;
};

export type FMConsentCreateRequest = {
  consentActiveUse: boolean;
  consentDataUse: boolean;
};

export type FMConsentCreateResponse = {
  ok: true;
  consent: FMConsentRow;
};

export type FMConsentErrorResponse = {
  ok: false;
  error: string;
};
