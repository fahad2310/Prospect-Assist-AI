import { getSummaries, getStats } from "@/lib/data";
import { CampaignSimulator } from "@/components/campaign-simulator";

export const metadata = { title: "Campaign Simulator · ProspectIQ" };

export default function CampaignPage() {
  const rows = getSummaries();
  const s = getStats();

  return (
    <div className="rise">
      <div className="mb-6">
        <div className="eyebrow">Retail Lending · Planning</div>
        <h1 className="display mt-1 text-3xl text-ink">Campaign ROI Simulator</h1>
        <p className="mt-1 max-w-2xl text-sm text-ink-soft">
          Pick a product and how many customers you can realistically contact this cycle. ProspectIQ projects the
          conversions, disbursals, and lift you get by calling the <b>right</b> customers — and hands you the call list.
        </p>
      </div>
      <CampaignSimulator rows={rows} baseConversion={s.baseConversion} />
    </div>
  );
}
