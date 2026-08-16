import { SettingsClient } from "@/components/settings-client";
import { toNumber } from "@/lib/format";
import { getStore } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const store = await getStore();
  return (
    <SettingsClient
      initial={{
        storeName: store.storeName,
        ownerName: store.ownerName,
        city: store.city,
        phone: store.phone,
        monthlyTarget: String(Math.round(toNumber(store.monthlyTarget))),
      }}
    />
  );
}
