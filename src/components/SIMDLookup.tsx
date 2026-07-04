import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Search, ExternalLink, AlertTriangle, MapPin } from "lucide-react";
import SIMDMap from "@/components/SIMDMap";


interface PostcodeData {
  postcode: string;
  council: string;
  constituency: string;
  ward: string;
  lat: number | null;
  lng: number | null;
  simdMapUrl: string | null;
}

export function SIMDLookup() {
  const [postcode, setPostcode] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PostcodeData | null>(null);

  const lookup = async () => {
    const cleaned = postcode.trim().toUpperCase().replace(/\s+/g, "");
    if (cleaned.length < 5) {
      setError("Please enter a full Scottish postcode (e.g. EH1 1YZ)");
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const scotRes = await fetch(`https://api.postcodes.io/scotland/postcodes/${encodeURIComponent(cleaned)}`);
      
      if (!scotRes.ok) {
        if (scotRes.status === 404) {
          setError("Postcode not found — try a full Scottish postcode (e.g. EH1 1YZ, G12 8QQ)");
        } else {
          setError("Lookup failed — please try again");
        }
        setLoading(false);
        return;
      }

      const scotData = await scotRes.json();
      const scot = scotData.result;

      const mainRes = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(cleaned)}`);
      
      if (!mainRes.ok) {
        setError("Couldn't retrieve area data — try again");
        setLoading(false);
        return;
      }

      const mainData = await mainRes.json();
      const main = mainData.result;

      const lat = main?.latitude ?? null;
      const lng = main?.longitude ?? null;
      const simdMapUrl = lat && lng
        ? `https://simd.scot/#/simd2020/BTTTFTT/14/${lng}/${lat}/`
        : null;

      setResult({
        postcode: main?.postcode || cleaned,
        council: main?.admin_district || "Unknown",
        constituency: scot?.scottish_parliamentary_constituency || main?.parliamentary_constituency || "Unknown",
        ward: main?.admin_ward || "Unknown",
        lat,
        lng,
        simdMapUrl,
      });
    } catch {
      setError("Network error — check your connection and try again");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-card border border-border rounded-xl p-5 space-y-4">
      <div>
        <h3 className="font-heading font-semibold text-foreground text-sm">
          Area Deprivation Check (SIMD)
        </h3>
        <p className="text-xs text-muted-foreground mt-1">
          Enter a postcode to view the area on a map and check SIMD deprivation data
        </p>
      </div>

      <div className="flex gap-2">
        <input
          type="text"
          value={postcode}
          onChange={(e) => setPostcode(e.target.value.toUpperCase())}
          onKeyDown={(e) => { if (e.key === "Enter") lookup(); }}
          placeholder="e.g. EH1 1YZ"
          maxLength={8}
          className="flex-1 rounded-xl border-2 border-border bg-background px-4 py-2.5 text-foreground font-medium focus:border-primary focus:outline-none transition-colors text-sm uppercase tracking-wider"
        />
        <Button
          onClick={lookup}
          disabled={loading || !postcode.trim()}
          className="h-auto rounded-xl px-4"
        >
          {loading ? (
            <span className="animate-spin">...</span>
          ) : (
            <Search className="h-4 w-4" />
          )}
        </Button>
      </div>

      {error && (
        <div className="flex items-start gap-2 text-sm text-destructive">
          <AlertTriangle className="h-4 w-4 mt-0.5 flex-shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {result && (
        <div className="space-y-4 animate-fade-in-up">
          {/* Map preview */}
          {result.lat && result.lng && (
             <SIMDMap lat={result.lat} lng={result.lng} label={`${result.postcode} — ${result.council}`} />
          )}

          {/* Area details */}
          <div className="bg-muted rounded-lg p-3 space-y-1.5">
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Postcode</span>
              <span className="font-medium text-foreground">{result.postcode}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Council area</span>
              <span className="font-medium text-foreground">{result.council}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Constituency</span>
              <span className="font-medium text-foreground">{result.constituency}</span>
            </div>
            <div className="flex justify-between text-xs">
              <span className="text-muted-foreground">Ward</span>
              <span className="font-medium text-foreground">{result.ward}</span>
            </div>
          </div>

          {/* SIMD map link */}
          {result.simdMapUrl && (
            <a
              href={result.simdMapUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-3 p-4 rounded-xl border-2 border-primary/30 bg-primary/5 hover:bg-primary/10 transition-colors group"
            >
              <div className="bg-primary/10 rounded-lg p-2">
                <MapPin className="h-5 w-5 text-primary" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-foreground">View SIMD score on official map</p>
                <p className="text-xs text-muted-foreground">See the exact deprivation decile for this area on simd.scot</p>
              </div>
              <ExternalLink className="h-4 w-4 text-primary group-hover:translate-x-0.5 transition-transform" />
            </a>
          )}

          {/* Explainer */}
          <div className="text-xs text-muted-foreground space-y-1">
            <p>
              Map shows the general area. SIMD is based on wider data zones, not exact properties.
            </p>
            <p>
              SIMD measures area-level deprivation across income, employment, health, education, access, crime, and housing.
              A higher decile (1–10) means a less deprived area.
            </p>
          </div>

          <a
            href="https://simd.scot"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline font-medium"
          >
            Learn more at simd.scot <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      )}
    </div>
  );
}
