type FMDocumentSignatureBlockProps = {
  primaryLabel: string;
  primaryHint: string;
  secondaryLabel?: string;
  secondaryHint?: string;
};

export default function FMDocumentSignatureBlock({
  primaryLabel,
  primaryHint,
  secondaryLabel,
  secondaryHint,
}: FMDocumentSignatureBlockProps) {
  return (
    <div className="grid gap-6 border-t border-black/10 pt-8 md:grid-cols-2">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.24em] text-black/45">
          {primaryLabel}
        </p>
        <div className="mt-8 h-px w-72 max-w-full bg-black/40" />
        <p className="mt-3 text-sm text-black/60">{primaryHint}</p>
      </div>
      {secondaryLabel ? (
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.24em] text-black/45">
            {secondaryLabel}
          </p>
          <div className="mt-8 h-px w-72 max-w-full bg-black/40" />
          <p className="mt-3 text-sm text-black/60">{secondaryHint}</p>
        </div>
      ) : null}
    </div>
  );
}
