"use client";

import { useEffect, useState } from "react";
import { loadFMUserProfile } from "../../lib/fm-profile-storage";
import { hydrateDraftsForAuthenticatedUser } from "../../lib/fm-user-scope";
import { getReferral } from "../../lib/fmkb-referrals";
import {
  fetchUserPlan,
  getCachedUserPlan,
  type PlanStatus,
} from "../../lib/fmkb-subscription";

export function useFMShellState() {
  const [userName, setUserName] = useState("Member");
  const [planStatus, setPlanStatus] = useState<PlanStatus>(getCachedUserPlan());
  const [referralsCount, setReferralsCount] = useState(0);

  useEffect(() => {
    void hydrateDraftsForAuthenticatedUser().then((userId) => {
      const profile = loadFMUserProfile();
      setUserName(profile.preferredName || profile.fullName?.split(" ")[0] || "Member");
      setReferralsCount(userId ? getReferral(userId)?.referralsCount ?? 0 : 0);
      void fetchUserPlan().then(setPlanStatus);
    });
  }, []);

  return {
    userName,
    planStatus,
    referralsCount,
  };
}
