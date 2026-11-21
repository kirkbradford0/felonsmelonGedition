import {
  getStripeOperatorEmailLabel,
  getStripeOperatorMailtoHref,
} from "../../lib/fm-billing-config";

type FMStripeBillingContactProps = {
  className?: string;
};

export default function FMStripeBillingContact({ className = "" }: FMStripeBillingContactProps) {
  return (
    <a className={className} href={getStripeOperatorMailtoHref()}>
      {getStripeOperatorEmailLabel()}
    </a>
  );
}