"use client";

import { Select } from "@/components/ui/select";
import { useBillingPlans } from "@/hooks/useBilling";
import { activePlansFirstFeatured } from "@/lib/billing-labels";
import { formatFcfa } from "@/lib/plan-pricing";

/**
 * L'offre d'un code ou d'un abonnement offert (24/12/2026). `null` : celle
 * mise en avant, comme le serveur sans `plan_id`.
 */
export function PlanSelect({
  id,
  value,
  onChange,
  disabled,
}: {
  id: string;
  value: number | null;
  onChange: (planId: number | null) => void;
  disabled?: boolean;
}) {
  const { data, isLoading } = useBillingPlans();
  const plans = activePlansFirstFeatured(data);
  const featured = plans.find((p) => Number(p.isFeatured) === 1);
  return (
    <Select
      id={id}
      value={value == null ? "" : String(value)}
      disabled={disabled || isLoading}
      onChange={(e) => onChange(e.target.value === "" ? null : Number(e.target.value))}
    >
      {featured && (
        <option value="">
          {featured.nameI18n?.fr || featured.code} (mise en avant) · {formatFcfa(featured.priceAmount)}
        </option>
      )}
      {!featured && <option value="">Offre mise en avant</option>}
      {plans
        .filter((p) => p !== featured)
        .map((p) => (
          <option key={p.id} value={p.id}>
            {p.nameI18n?.fr || p.code} · {formatFcfa(p.priceAmount)}
          </option>
        ))}
    </Select>
  );
}
