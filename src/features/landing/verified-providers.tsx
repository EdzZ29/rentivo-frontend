import { Suspense } from "react";
import { connection } from "next/server";
import { ProviderCard, ProviderCardSkeleton } from "@/components/marketplace/provider-card";
import { SectionHeader } from "@/components/marketplace/section-header";
import { SectionLoading } from "@/components/marketplace/section-state";
import { getVerifiedProviders } from "@/services/catalog";
import { LandingSection, loadSection } from "./section";

const ID = "providers";
const TITLE = "Verified rental providers";
const LIMIT = 8;
const GRID = "grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4";

function Header() {
  return (
    <SectionHeader
      id={`${ID}-title`}
      title={TITLE}
      description="Individuals and businesses whose identity Rentivo has checked"
    />
  );
}

/** Non-essential section: hidden when empty or unavailable (ui-contract states table). */
async function Content() {
  await connection();
  const result = await loadSection(ID, () => getVerifiedProviders(LIMIT));
  if (!result.ok || result.data.length === 0) return null;
  return (
    <LandingSection id={ID} tone="surface">
      <Header />
      <ul className={GRID}>
        {result.data.slice(0, LIMIT).map((provider) => (
          <li key={provider.id}>
            <ProviderCard provider={provider} />
          </li>
        ))}
      </ul>
    </LandingSection>
  );
}

function Loading() {
  return (
    <LandingSection id={ID} tone="surface">
      <Header />
      <SectionLoading label="verified providers">
        <ul className={GRID}>
          {Array.from({ length: 4 }, (_, index) => (
            <li key={index}>
              <ProviderCardSkeleton />
            </li>
          ))}
        </ul>
      </SectionLoading>
    </LandingSection>
  );
}

/** "Verified rental providers" (FR-015). */
export function VerifiedProviders() {
  return (
    <Suspense fallback={<Loading />}>
      <Content />
    </Suspense>
  );
}
