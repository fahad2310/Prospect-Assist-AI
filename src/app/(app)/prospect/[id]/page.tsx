import { notFound } from "next/navigation";
import { getCustomer } from "@/lib/data";
import { ProspectView } from "@/components/prospect-view";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const c = getCustomer(id);
  return { title: c ? `${c.name} · ProspectIQ` : "Prospect · ProspectIQ" };
}

export default async function ProspectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const customer = getCustomer(id);
  if (!customer) notFound();
  return <ProspectView customer={customer} />;
}
