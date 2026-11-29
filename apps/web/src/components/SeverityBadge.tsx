import type { AnomalySignal } from "@citrace/contracts";

interface SeverityBadgeProps {
  severity: AnomalySignal["severity"];
}

const severityClasses = {
  low: "bg-sky-100 text-sky-900",
  medium: "bg-amber-100 text-amber-950",
  high: "bg-rose-100 text-rose-900",
} satisfies Record<AnomalySignal["severity"], string>;

const SeverityBadge = ({ severity }: SeverityBadgeProps) => (
  <span
    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${severityClasses[severity]}`}
  >
    {severity}
  </span>
);

export default SeverityBadge;
