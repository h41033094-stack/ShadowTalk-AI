import { usePlatformMetrics } from "@/hooks/usePlatformMetrics";
import { formatTractionDaily, formatTractionUsers } from "@/lib/formatMetrics";

type BrandTractionLineProps = {
  /** Optional leading copy (e.g. manifesto traction sentence). */
  prefix?: string;
  className?: string;
};

/**
 * Live user/DAU traction labels for landing sections (replaces static BRAND_TRACTION).
 */
const BrandTractionLine = ({ prefix, className }: BrandTractionLineProps) => {
  const metrics = usePlatformMetrics();

  const labels = metrics.isLoading
    ? "Loading live metrics…"
    : `${formatTractionUsers(metrics.totalUsers)} · ${formatTractionDaily(metrics.dailyActiveUsers)}`;

  return (
    <span className={className}>
      {prefix ? (
        <>
          {prefix} · {labels}
        </>
      ) : (
        labels
      )}
    </span>
  );
};

export default BrandTractionLine;
