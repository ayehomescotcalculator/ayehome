const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface RightmoveResult {
  title: string;
  price: string;
  priceNum: number;
  address: string;
  beds: string;
  url: string;
  imageUrl?: string;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { locationId, maxPrice, areaName } = await req.json();

    if (!locationId || !maxPrice) {
      return new Response(
        JSON.stringify({ success: false, error: 'locationId and maxPrice required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const apiKey = Deno.env.get('FIRECRAWL_API_KEY');
    if (!apiKey) {
      return new Response(
        JSON.stringify({ success: false, error: 'Firecrawl not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Cap Rightmove search at a rounded-down price to account for offers over
    const searchCap = Math.round((maxPrice - 15000) / 5000) * 5000;
    const rightmoveUrl = `https://www.rightmove.co.uk/property-for-sale/find.html?maxPrice=${searchCap}&locationIdentifier=${locationId}&sortType=6&propertyTypes=&includeSSTC=false`;

    console.log(`Scraping Rightmove for ${areaName || 'area'}: ${rightmoveUrl}`);

    const response = await fetch('https://api.firecrawl.dev/v1/scrape', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        url: rightmoveUrl,
        formats: ['markdown'],
        onlyMainContent: true,
        waitFor: 3000,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      console.error('Firecrawl error:', data);
      return new Response(
        JSON.stringify({ success: false, error: data.error || `Firecrawl failed: ${response.status}` }),
        { status: response.status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Parse the markdown to extract listing data
    const markdown = data.data?.markdown || data.markdown || '';
    const listings = parseRightmoveMarkdown(markdown, maxPrice);

    console.log(`Found ${listings.length} listings for ${areaName || 'area'}`);

    return new Response(
      JSON.stringify({ success: true, listings, count: listings.length, areaName }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ success: false, error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function parseRightmoveMarkdown(markdown: string, maxPrice: number): RightmoveResult[] {
  const listings: RightmoveResult[] = [];
  
  // Rightmove markdown typically has listings with price, beds, and address
  // Pattern: price lines followed by property details
  const lines = markdown.split('\n');
  let currentListing: Partial<RightmoveResult> = {};

  for (const line of lines) {
    const trimmed = line.trim();
    
    // Match price patterns like "£185,000" or "Offers Over £185,000"
    const priceMatch = trimmed.match(/£([\d,]+)/);
    if (priceMatch) {
      const priceNum = parseInt(priceMatch[1].replace(/,/g, ''));
      if (priceNum >= 50000 && priceNum <= maxPrice * 1.2) {
        if (currentListing.priceNum) {
          // Save previous listing
          if (currentListing.title && currentListing.priceNum) {
            listings.push(currentListing as RightmoveResult);
          }
        }
        currentListing = {
          price: `£${priceMatch[1]}`,
          priceNum,
        };
      }
    }

    // Match bedroom patterns
    const bedMatch = trimmed.match(/(\d+)\s*bed/i);
    if (bedMatch && currentListing.priceNum) {
      currentListing.beds = `${bedMatch[1]}-bed`;
    }

    // Match property type patterns
    const typeMatch = trimmed.match(/(flat|apartment|house|semi-detached|detached|terraced|bungalow|cottage|maisonette|villa)/i);
    if (typeMatch && currentListing.priceNum && !currentListing.title) {
      const beds = currentListing.beds || '';
      currentListing.title = `${beds} ${typeMatch[1]}`.trim();
    }

    // Match address-like lines (contains comma, typically area names)
    if (trimmed.includes(',') && trimmed.length > 10 && trimmed.length < 100 && currentListing.priceNum && !currentListing.address) {
      currentListing.address = trimmed.replace(/\[.*?\]/g, '').replace(/\(.*?\)/g, '').trim();
    }

    // Match rightmove URLs
    const urlMatch = trimmed.match(/rightmove\.co\.uk\/properties\/(\d+)/);
    if (urlMatch && currentListing.priceNum) {
      currentListing.url = `https://www.rightmove.co.uk/properties/${urlMatch[1]}`;
    }
  }

  // Don't forget last listing
  if (currentListing.priceNum && currentListing.title) {
    listings.push(currentListing as RightmoveResult);
  }

  // Deduplicate by price + title and limit
  const seen = new Set<string>();
  return listings
    .filter(l => {
      const key = `${l.priceNum}-${l.title}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 6);
}
