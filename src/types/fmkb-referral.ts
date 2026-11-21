export type Referral = {
  code: string;
  ownerUserId: string;
  referralsCount: number;
  rewards: {
    printDiscount?: boolean;
    proDiscount?: boolean;
    freeMonth?: boolean;
  };
  createdAt: string;
};
