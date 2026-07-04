export interface ScottishRegion {
  key: string;
  label: string;
  overbidPct: number;
  description: string;
  rightmoveRegionId: string;
  rightmoveKeywords?: string;
  s1Location: string;
}

export const SCOTTISH_REGIONS: ScottishRegion[] = [
  { key: "edinburgh-new-town", label: "Edinburgh New Town", overbidPct: 10, description: "Premium central — fierce competition", rightmoveRegionId: "475", rightmoveKeywords: "new+town", s1Location: "Edinburgh" },
  { key: "edinburgh-stockbridge", label: "Edinburgh Stockbridge", overbidPct: 9, description: "Village feel, very popular with families", rightmoveRegionId: "475", rightmoveKeywords: "stockbridge", s1Location: "Edinburgh" },
  { key: "edinburgh-morningside", label: "Edinburgh Morningside", overbidPct: 8, description: "Leafy south side — consistently above HR", rightmoveRegionId: "475", rightmoveKeywords: "morningside", s1Location: "Edinburgh" },
  { key: "edinburgh-other", label: "Edinburgh (other)", overbidPct: 7, description: "Strong demand across the city", rightmoveRegionId: "475", s1Location: "Edinburgh" },
  { key: "glasgow-west-end", label: "Glasgow West End", overbidPct: 8, description: "Byres Road corridor — hottest Glasgow market", rightmoveRegionId: "550", rightmoveKeywords: "west+end", s1Location: "Glasgow" },
  { key: "glasgow-southside", label: "Glasgow Southside", overbidPct: 7, description: "Shawlands, Strathbungo — rising fast", rightmoveRegionId: "550", rightmoveKeywords: "shawlands", s1Location: "Glasgow" },
  { key: "glasgow-north", label: "Glasgow North", overbidPct: 5, description: "Maryhill, Bishopbriggs corridor", rightmoveRegionId: "550", rightmoveKeywords: "north", s1Location: "Glasgow" },
  { key: "glasgow-east", label: "Glasgow East End", overbidPct: 4, description: "Regeneration areas — more balanced", rightmoveRegionId: "550", rightmoveKeywords: "east+end", s1Location: "Glasgow" },
  { key: "glasgow-other", label: "Glasgow (other)", overbidPct: 5, description: "Varies by neighbourhood", rightmoveRegionId: "550", s1Location: "Glasgow" },
  { key: "east-renfrewshire", label: "East Renfrewshire", overbidPct: 8, description: "Newton Mearns, Giffnock — schools driving demand", rightmoveRegionId: "1242", s1Location: "Glasgow" },
  { key: "lanarkshire", label: "Lanarkshire", overbidPct: 5, description: "North & South Lanarkshire — steady competition", rightmoveRegionId: "851", s1Location: "Lanarkshire" },
  { key: "ayrshire", label: "Ayrshire", overbidPct: 3, description: "North, South & East Ayrshire — closer to asking", rightmoveRegionId: "61", s1Location: "Ayrshire" },
  { key: "aberdeen", label: "Aberdeen", overbidPct: 1, description: "Oil capital — often sells at or below HR", rightmoveRegionId: "209", s1Location: "Aberdeen" },
  { key: "dundee", label: "Dundee", overbidPct: 4, description: "Waterfront regeneration boosting demand", rightmoveRegionId: "462", s1Location: "Dundee" },
  { key: "stirling", label: "Stirling", overbidPct: 5, description: "University town — steady demand", rightmoveRegionId: "1242", s1Location: "Stirling" },
  { key: "fife", label: "Fife", overbidPct: 5, description: "St Andrews premium, Dunfermline growing", rightmoveRegionId: "508", s1Location: "Fife" },
  { key: "perth", label: "Perth & Kinross", overbidPct: 4, description: "Fair city — moderate competition", rightmoveRegionId: "944", s1Location: "Perth" },
  { key: "highlands", label: "Highlands & Islands", overbidPct: 3, description: "Inverness rising; rural sells closer to HR", rightmoveRegionId: "734", s1Location: "Inverness" },
  { key: "borders", label: "Scottish Borders", overbidPct: 2, description: "Rural market — typically at or near HR", rightmoveRegionId: "1106", s1Location: "Scottish+Borders" },
  { key: "dumfries", label: "Dumfries & Galloway", overbidPct: 2, description: "Affordable — often at Home Report", rightmoveRegionId: "461", s1Location: "Dumfries" },
  { key: "custom", label: "I'm not sure / Other", overbidPct: 5, description: "Scottish average ~5% over Home Report", rightmoveRegionId: "550", s1Location: "Glasgow" },
];

export function getRegionByKey(key: string): ScottishRegion {
  return SCOTTISH_REGIONS.find(r => r.key === key) ?? SCOTTISH_REGIONS[SCOTTISH_REGIONS.length - 1];
}

/** Round up to nearest £5,000 */
export function roundUpTo5k(price: number): number {
  return Math.ceil(price / 5000) * 5000;
}

export function getRightmoveSearchUrl(region: ScottishRegion, maxPrice: number): string {
  const cap = roundUpTo5k(maxPrice);
  let url = `https://www.rightmove.co.uk/property-for-sale/find.html?locationIdentifier=REGION%5E${region.rightmoveRegionId}&maxPrice=${cap}&propertyTypes=flat%2Cterraced%2Csemi-detached`;
  if (region.rightmoveKeywords) url += `&keywords=${region.rightmoveKeywords}`;
  return url;
}

export function getS1HomesSearchUrl(region: ScottishRegion, maxPrice: number): string {
  const cap = roundUpTo5k(maxPrice);
  return `https://www.s1homes.com/property-for-sale/?location=${region.s1Location}&maxPrice=${cap}`;
}
