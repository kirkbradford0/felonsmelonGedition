"use client";

import { useEffect, useState } from "react";
import { getUserPlan } from "../../lib/fmkb-subscription";

interface PaymentDue {
  amount: number;
  currency: string;
  dueDate: Date;
  isUrgent: boolean;
}

export default function UrgentPaymentReminder() {
  const [paymentDue, setPaymentDue] = useState<PaymentDue | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    const plan = getUserPlan();

    // Check localStorage for pending payment
    if (typeof window !== "undefined") {
      try {
        const pending = localStorage.getItem("fm-payment-pending");
        if (pending) {
          const data = JSON.parse(pending);
          setPaymentDue({
            amount: data.amount || 18.04,
            currency: data.currency || "USD",
            dueDate: new Date(data.dueDate || Date.now() + 24 * 60 * 60 * 1000),
            isUrgent: data.isUrgent ?? true,
          });
        }
      } catch (e) {
        console.error("Failed to parse payment data:", e);
      }
    }
  }, []);

  if (!paymentDue || dismissed) {
    return null;
  }

  const hoursLeft = Math.max(0, Math.ceil((paymentDue.dueDate.getTime() - Date.now()) / (1000 * 60 * 60)));
  const daysLeft = Math.floor(hoursLeft / 24);

  return (
    <div className="fixed inset-x-0 top-0 z-40 bg-gradient-to-r from-red-950 via-red-900 to-red-950 border-b border-red-700 px-4 py-3 shadow-2xl">
      <div className="mx-auto flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="text-2xl font-black text-red-400">⚠</div>
          <div>
            <div className="text-sm font-black text-red-100 tracking-wide">
              YOU AIN'T GOING TO JAIL THIS MONTH
            </div>
            <div className="text-base font-bold text-red-50 mt-1">
              ${paymentDue.amount.toFixed(2)} due {daysLeft > 0 ? `in ${daysLeft} day${daysLeft === 1 ? "" : "s"}` : "TODAY"}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              window.location.href = "/billing";
            }}
            className="px-4 py-2 bg-red-600 hover:bg-red-500 text-white font-bold rounded text-sm transition-colors active:scale-95"
          >
            PAY NOW
          </button>
          <button
            onClick={() => setDismissed(true)}
            aria-label="Dismiss"
            className="px-3 py-2 text-red-300 hover:text-red-100 font-semibold transition-colors"
          >
            ×
          </button>
        </div>
      </div>
    </div>
  );
}
