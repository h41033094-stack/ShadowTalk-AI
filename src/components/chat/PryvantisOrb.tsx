import { PryvantisLogo } from "@/components/brand/PryvantisLogo";

/** Approved Pryvantis logo — replaces legacy glow orb / plate in empty chat. */
export function PryvantisOrb() {
  return (
    <div className="mb-8 flex items-center justify-center" data-testid="pryvantis-hero-logo">
      <PryvantisLogo size={112} variant="icon" ambient animated />
    </div>
  );
}
