import heroCourtyard from "@/assets/hero-courtyard.jpg";
import banerGrand from "@/assets/venue-baner-grand.jpg";
import koregaonTerrace from "@/assets/venue-koregaon-terrace.jpg";
import wakadLawn from "@/assets/venue-wakad-lawn.jpg";
import hinjewadiSummit from "@/assets/venue-hinjewadi-summit.jpg";

export const VENUE_IMAGE_OPTIONS = [
  { key: "hero-courtyard", label: "Heritage Courtyard & Lawn", src: heroCourtyard },
  { key: "baner-grand", label: "Grand Indoor Ballroom", src: banerGrand },
  { key: "koregaon-terrace", label: "Rooftop Glass Pavilion", src: koregaonTerrace },
  { key: "wakad-lawn", label: "Open-Air Wedding Lawn", src: wakadLawn },
  { key: "hinjewadi-summit", label: "Corporate Summit Hall", src: hinjewadiSummit },
] as const;

const IMAGE_MAP: Record<string, string> = {
  "hero-courtyard": heroCourtyard,
  "baner-grand": banerGrand,
  "koregaon-terrace": koregaonTerrace,
  "wakad-lawn": wakadLawn,
  "hinjewadi-summit": hinjewadiSummit,
};

export function getVenueImageSrc(key: string | null | undefined): string {
  if (!key) return banerGrand;
  return IMAGE_MAP[key] ?? banerGrand;
}

export { heroCourtyard };