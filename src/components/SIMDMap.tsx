import { MapPin, ExternalLink } from "lucide-react";

interface SIMDMapProps {
  lat: number;
  lng: number;
  label: string;
}

export default function SIMDMap({ lat, lng, label }: SIMDMapProps) {
  const osmUrl = `https://www.openstreetmap.org/#map=15/${lat}/${lng}`;

  return (
    <a
      href={osmUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="flex h-[200px] w-full items-center justify-center gap-2 rounded-xl border border-border bg-muted text-sm text-muted-foreground hover:bg-muted/80 transition-colors"
    >
      <MapPin className="h-5 w-5 text-primary" />
      <span className="font-medium text-foreground">{label}</span>
      <ExternalLink className="h-3.5 w-3.5 ml-1" />
    </a>
  );
}
