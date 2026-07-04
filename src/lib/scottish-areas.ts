/**
 * Scottish areas dataset with average property prices, SIMD percentiles, school ratings,
 * commute times, and property type mapping.
 * 
 * SIMD: Scottish Index of Multiple Deprivation (2020v2)
 *   - percentile: 0-100, higher = less deprived (better)
 * 
 * Schools: Summarised from Scottish school performance tables
 *   - rating: A (top), B (above avg), C (average), D (below avg)
 * 
 * Prices: Based on Registers of Scotland average data 2024/25 (rounded)
 * 
 * Commute: Minutes by train/car to nearest major city centre
 * 
 * Property types: What a given budget typically buys in this area
 */

export type SchoolRating = "A" | "B" | "C" | "D";
export type SIMDBand = "Excellent" | "Good" | "Average" | "Below average" | "High deprivation";

export interface CommuteInfo {
  destination: string; // e.g. "Glasgow Central", "Edinburgh Waverley"
  minutes: number;
  mode: "train" | "car" | "bus";
}

export interface PropertyBand {
  maxPrice: number;
  typicalProperty: string; // e.g. "2-bed flat", "3-bed semi"
}

export interface ScottishArea {
  name: string;
  council: string;
  avgPrice: number;
  simdPercentile: number;
  schoolRating: SchoolRating;
  rightmoveLocationId: string;
  highlights: string[];
  commute: CommuteInfo[];
  propertyBands: PropertyBand[];
  crimeScore?: number;    // 0-10 safety (10 = safest)
  greenScore?: number;    // 0-10 green space (10 = most)
  transportScore?: number; // 0-10 connectivity (10 = best)
}

export function getSIMDBand(percentile: number): SIMDBand {
  if (percentile >= 80) return "Excellent";
  if (percentile >= 60) return "Good";
  if (percentile >= 40) return "Average";
  if (percentile >= 20) return "Below average";
  return "High deprivation";
}

export function getSIMDColor(percentile: number): string {
  if (percentile >= 80) return "text-emerald-600";
  if (percentile >= 60) return "text-green-600";
  if (percentile >= 40) return "text-yellow-600";
  if (percentile >= 20) return "text-orange-600";
  return "text-red-600";
}

export function getSchoolColor(rating: SchoolRating): string {
  switch (rating) {
    case "A": return "text-emerald-600";
    case "B": return "text-green-600";
    case "C": return "text-yellow-600";
    case "D": return "text-orange-600";
  }
}

export function getSchoolLabel(rating: SchoolRating): string {
  switch (rating) {
    case "A": return "Top performing";
    case "B": return "Above average";
    case "C": return "Average";
    case "D": return "Below average";
  }
}

/** Calculate a composite life quality score (0-10) from all area metrics */
export function getLifeScore(area: ScottishArea): number {
  const simd = (area.simdPercentile / 100) * 10;
  const school = { A: 10, B: 7.5, C: 5, D: 2.5 }[area.schoolRating];
  const crime = area.crimeScore ?? (area.simdPercentile >= 60 ? 7 : area.simdPercentile >= 40 ? 5 : 3);
  const green = area.greenScore ?? 5;
  const transport = area.transportScore ?? 5;
  
  // Weighted: SIMD 30%, schools 25%, crime 20%, transport 15%, green 10%
  const score = simd * 0.3 + school * 0.25 + crime * 0.2 + transport * 0.15 + green * 0.1;
  return Math.round(score * 10) / 10;
}

/** What a given budget typically buys in this area */
export function getPropertyForBudget(area: ScottishArea, budget: number): string {
  // Sort by maxPrice descending, find the most expensive band within budget
  const sorted = [...area.propertyBands].sort((a, b) => b.maxPrice - a.maxPrice);
  for (const band of sorted) {
    if (budget >= band.maxPrice) return band.typicalProperty;
  }
  return sorted[sorted.length - 1]?.typicalProperty ?? "Studio/1-bed";
}

/** Get the best commute info for display */
export function getBestCommute(area: ScottishArea): CommuteInfo | null {
  if (area.commute.length === 0) return null;
  return area.commute.reduce((best, c) => c.minutes < best.minutes ? c : best, area.commute[0]);
}

// ─── Comprehensive Scottish area data ───

export const SCOTTISH_AREAS: ScottishArea[] = [
  // Edinburgh & surrounds
  {
    name: "Morningside", council: "Edinburgh", avgPrice: 385000, simdPercentile: 92, schoolRating: "A",
    rightmoveLocationId: "REGION%5E61345", highlights: ["Leafy streets", "Excellent schools", "Village feel"],
    commute: [{ destination: "Edinburgh Waverley", minutes: 15, mode: "bus" }],
    propertyBands: [{ maxPrice: 250000, typicalProperty: "1-bed flat" }, { maxPrice: 400000, typicalProperty: "2-bed flat" }, { maxPrice: 600000, typicalProperty: "3-bed house" }],
    crimeScore: 9, greenScore: 7, transportScore: 8,
  },
  {
    name: "Stockbridge", council: "Edinburgh", avgPrice: 370000, simdPercentile: 88, schoolRating: "A",
    rightmoveLocationId: "REGION%5E61345", highlights: ["Sunday market", "Walkable", "Near centre"],
    commute: [{ destination: "Edinburgh Waverley", minutes: 10, mode: "bus" }],
    propertyBands: [{ maxPrice: 250000, typicalProperty: "1-bed flat" }, { maxPrice: 400000, typicalProperty: "2-bed flat" }, { maxPrice: 550000, typicalProperty: "3-bed townhouse" }],
    crimeScore: 8, greenScore: 7, transportScore: 9,
  },
  {
    name: "Corstorphine", council: "Edinburgh", avgPrice: 310000, simdPercentile: 82, schoolRating: "A",
    rightmoveLocationId: "REGION%5E61345", highlights: ["Zoo nearby", "Family area", "Good transport"],
    commute: [{ destination: "Edinburgh Waverley", minutes: 20, mode: "bus" }],
    propertyBands: [{ maxPrice: 200000, typicalProperty: "1-bed flat" }, { maxPrice: 320000, typicalProperty: "2-bed flat" }, { maxPrice: 450000, typicalProperty: "3-bed semi" }],
    crimeScore: 8, greenScore: 8, transportScore: 7,
  },
  {
    name: "Leith", council: "Edinburgh", avgPrice: 255000, simdPercentile: 55, schoolRating: "B",
    rightmoveLocationId: "REGION%5E61345", highlights: ["Waterfront", "Restaurants", "Up-and-coming"],
    commute: [{ destination: "Edinburgh Waverley", minutes: 15, mode: "bus" }],
    propertyBands: [{ maxPrice: 180000, typicalProperty: "1-bed flat" }, { maxPrice: 270000, typicalProperty: "2-bed flat" }, { maxPrice: 350000, typicalProperty: "3-bed flat" }],
    crimeScore: 5, greenScore: 5, transportScore: 8,
  },
  {
    name: "Portobello", council: "Edinburgh", avgPrice: 305000, simdPercentile: 70, schoolRating: "B",
    rightmoveLocationId: "REGION%5E61345", highlights: ["Beach", "Community feel", "Promenade"],
    commute: [{ destination: "Edinburgh Waverley", minutes: 20, mode: "bus" }],
    propertyBands: [{ maxPrice: 200000, typicalProperty: "1-bed flat" }, { maxPrice: 310000, typicalProperty: "2-bed flat" }, { maxPrice: 450000, typicalProperty: "3-bed house" }],
    crimeScore: 7, greenScore: 8, transportScore: 7,
  },
  {
    name: "Gorgie/Dalry", council: "Edinburgh", avgPrice: 220000, simdPercentile: 42, schoolRating: "C",
    rightmoveLocationId: "REGION%5E61345", highlights: ["Affordable", "Near Tynecastle", "Good links"],
    commute: [{ destination: "Edinburgh Waverley", minutes: 12, mode: "bus" }],
    propertyBands: [{ maxPrice: 170000, typicalProperty: "1-bed flat" }, { maxPrice: 240000, typicalProperty: "2-bed flat" }, { maxPrice: 320000, typicalProperty: "3-bed flat" }],
    crimeScore: 5, greenScore: 4, transportScore: 8,
  },
  {
    name: "Craigmillar", council: "Edinburgh", avgPrice: 175000, simdPercentile: 22, schoolRating: "C",
    rightmoveLocationId: "REGION%5E61345", highlights: ["Regeneration", "Castle ruins", "Value"],
    commute: [{ destination: "Edinburgh Waverley", minutes: 20, mode: "bus" }],
    propertyBands: [{ maxPrice: 140000, typicalProperty: "1-bed flat" }, { maxPrice: 185000, typicalProperty: "2-bed flat" }, { maxPrice: 250000, typicalProperty: "3-bed house" }],
    crimeScore: 3, greenScore: 5, transportScore: 6,
  },
  {
    name: "South Queensferry", council: "Edinburgh", avgPrice: 295000, simdPercentile: 85, schoolRating: "A",
    rightmoveLocationId: "REGION%5E61345", highlights: ["Forth bridges", "Historic", "Coastal"],
    commute: [{ destination: "Edinburgh Waverley", minutes: 25, mode: "train" }],
    propertyBands: [{ maxPrice: 200000, typicalProperty: "2-bed flat" }, { maxPrice: 310000, typicalProperty: "3-bed semi" }, { maxPrice: 450000, typicalProperty: "4-bed detached" }],
    crimeScore: 9, greenScore: 8, transportScore: 7,
  },

  // Glasgow & surrounds
  {
    name: "West End", council: "Glasgow", avgPrice: 280000, simdPercentile: 78, schoolRating: "A",
    rightmoveLocationId: "REGION%5E550", highlights: ["University", "Byres Road", "Culture"],
    commute: [{ destination: "Glasgow Central", minutes: 10, mode: "bus" }],
    propertyBands: [{ maxPrice: 180000, typicalProperty: "1-bed flat" }, { maxPrice: 290000, typicalProperty: "2-bed flat" }, { maxPrice: 400000, typicalProperty: "3-bed flat" }],
    crimeScore: 7, greenScore: 7, transportScore: 9,
  },
  {
    name: "Shawlands", council: "Glasgow", avgPrice: 240000, simdPercentile: 72, schoolRating: "A",
    rightmoveLocationId: "REGION%5E550", highlights: ["Southside hub", "Parks", "Independent shops"],
    commute: [{ destination: "Glasgow Central", minutes: 12, mode: "train" }],
    propertyBands: [{ maxPrice: 160000, typicalProperty: "1-bed flat" }, { maxPrice: 250000, typicalProperty: "2-bed flat" }, { maxPrice: 350000, typicalProperty: "3-bed tenement" }],
    crimeScore: 7, greenScore: 7, transportScore: 8,
  },
  {
    name: "Dennistoun", council: "Glasgow", avgPrice: 185000, simdPercentile: 48, schoolRating: "B",
    rightmoveLocationId: "REGION%5E550", highlights: ["Up-and-coming", "Alexandra Park", "Cafés"],
    commute: [{ destination: "Glasgow Central", minutes: 10, mode: "bus" }],
    propertyBands: [{ maxPrice: 130000, typicalProperty: "1-bed flat" }, { maxPrice: 195000, typicalProperty: "2-bed flat" }, { maxPrice: 270000, typicalProperty: "3-bed flat" }],
    crimeScore: 5, greenScore: 6, transportScore: 8,
  },
  {
    name: "Hyndland", council: "Glasgow", avgPrice: 320000, simdPercentile: 90, schoolRating: "A",
    rightmoveLocationId: "REGION%5E550", highlights: ["Sandstone terraces", "Quiet streets", "Premium"],
    commute: [{ destination: "Glasgow Central", minutes: 12, mode: "train" }],
    propertyBands: [{ maxPrice: 200000, typicalProperty: "1-bed flat" }, { maxPrice: 330000, typicalProperty: "2-bed flat" }, { maxPrice: 500000, typicalProperty: "3-bed house" }],
    crimeScore: 9, greenScore: 7, transportScore: 8,
  },
  {
    name: "Partick", council: "Glasgow", avgPrice: 210000, simdPercentile: 62, schoolRating: "B",
    rightmoveLocationId: "REGION%5E550", highlights: ["Riverside", "Transport hub", "Vibrant"],
    commute: [{ destination: "Glasgow Central", minutes: 8, mode: "train" }],
    propertyBands: [{ maxPrice: 150000, typicalProperty: "1-bed flat" }, { maxPrice: 220000, typicalProperty: "2-bed flat" }, { maxPrice: 300000, typicalProperty: "3-bed flat" }],
    crimeScore: 6, greenScore: 6, transportScore: 9,
  },
  {
    name: "Battlefield", council: "Glasgow", avgPrice: 230000, simdPercentile: 75, schoolRating: "A",
    rightmoveLocationId: "REGION%5E550", highlights: ["Queens Park", "Schools", "Family area"],
    commute: [{ destination: "Glasgow Central", minutes: 15, mode: "bus" }],
    propertyBands: [{ maxPrice: 160000, typicalProperty: "1-bed flat" }, { maxPrice: 240000, typicalProperty: "2-bed flat" }, { maxPrice: 350000, typicalProperty: "3-bed tenement" }],
    crimeScore: 8, greenScore: 8, transportScore: 7,
  },
  {
    name: "Merchant City", council: "Glasgow", avgPrice: 200000, simdPercentile: 65, schoolRating: "B",
    rightmoveLocationId: "REGION%5E550", highlights: ["City centre", "Nightlife", "Flats"],
    commute: [{ destination: "Glasgow Central", minutes: 5, mode: "bus" }],
    propertyBands: [{ maxPrice: 150000, typicalProperty: "1-bed flat" }, { maxPrice: 220000, typicalProperty: "2-bed flat" }],
    crimeScore: 5, greenScore: 3, transportScore: 10,
  },
  {
    name: "Mount Florida", council: "Glasgow", avgPrice: 195000, simdPercentile: 68, schoolRating: "B",
    rightmoveLocationId: "REGION%5E550", highlights: ["Hampden nearby", "Value southside", "Parks"],
    commute: [{ destination: "Glasgow Central", minutes: 10, mode: "train" }],
    propertyBands: [{ maxPrice: 140000, typicalProperty: "1-bed flat" }, { maxPrice: 200000, typicalProperty: "2-bed flat" }, { maxPrice: 280000, typicalProperty: "3-bed flat" }],
    crimeScore: 7, greenScore: 7, transportScore: 8,
  },
  {
    name: "Govanhill", council: "Glasgow", avgPrice: 145000, simdPercentile: 18, schoolRating: "C",
    rightmoveLocationId: "REGION%5E550", highlights: ["Diverse", "Cheapest southside", "Victoria Rd"],
    commute: [{ destination: "Glasgow Central", minutes: 12, mode: "bus" }],
    propertyBands: [{ maxPrice: 100000, typicalProperty: "1-bed flat" }, { maxPrice: 155000, typicalProperty: "2-bed flat" }, { maxPrice: 220000, typicalProperty: "3-bed flat" }],
    crimeScore: 3, greenScore: 4, transportScore: 7,
  },
  {
    name: "Easterhouse", council: "Glasgow", avgPrice: 105000, simdPercentile: 8, schoolRating: "D",
    rightmoveLocationId: "REGION%5E550", highlights: ["Very affordable", "Fort shopping", "Transport links"],
    commute: [{ destination: "Glasgow Central", minutes: 20, mode: "train" }],
    propertyBands: [{ maxPrice: 80000, typicalProperty: "1-bed flat" }, { maxPrice: 115000, typicalProperty: "2-bed house" }, { maxPrice: 160000, typicalProperty: "3-bed semi" }],
    crimeScore: 2, greenScore: 5, transportScore: 6,
  },

  // East Renfrewshire
  {
    name: "Newton Mearns", council: "East Renfrewshire", avgPrice: 340000, simdPercentile: 95, schoolRating: "A",
    rightmoveLocationId: "REGION%5E61322", highlights: ["Top schools in Scotland", "Suburban", "Family"],
    commute: [{ destination: "Glasgow Central", minutes: 25, mode: "train" }],
    propertyBands: [{ maxPrice: 220000, typicalProperty: "2-bed flat" }, { maxPrice: 350000, typicalProperty: "3-bed semi" }, { maxPrice: 500000, typicalProperty: "4-bed detached" }],
    crimeScore: 9, greenScore: 8, transportScore: 7,
  },
  {
    name: "Giffnock", council: "East Renfrewshire", avgPrice: 310000, simdPercentile: 92, schoolRating: "A",
    rightmoveLocationId: "REGION%5E61322", highlights: ["Train to Glasgow", "Parks", "Schools"],
    commute: [{ destination: "Glasgow Central", minutes: 18, mode: "train" }],
    propertyBands: [{ maxPrice: 200000, typicalProperty: "2-bed flat" }, { maxPrice: 320000, typicalProperty: "3-bed semi" }, { maxPrice: 450000, typicalProperty: "4-bed detached" }],
    crimeScore: 9, greenScore: 7, transportScore: 8,
  },
  {
    name: "Clarkston", council: "East Renfrewshire", avgPrice: 290000, simdPercentile: 90, schoolRating: "A",
    rightmoveLocationId: "REGION%5E61322", highlights: ["Village centre", "Linn Park", "Family"],
    commute: [{ destination: "Glasgow Central", minutes: 20, mode: "train" }],
    propertyBands: [{ maxPrice: 190000, typicalProperty: "2-bed flat" }, { maxPrice: 300000, typicalProperty: "3-bed semi" }, { maxPrice: 420000, typicalProperty: "4-bed detached" }],
    crimeScore: 9, greenScore: 8, transportScore: 7,
  },

  // Renfrewshire
  {
    name: "Paisley", council: "Renfrewshire", avgPrice: 145000, simdPercentile: 35, schoolRating: "C",
    rightmoveLocationId: "REGION%5E61376", highlights: ["Affordable", "Abbey", "Regeneration"],
    commute: [{ destination: "Glasgow Central", minutes: 12, mode: "train" }],
    propertyBands: [{ maxPrice: 100000, typicalProperty: "1-bed flat" }, { maxPrice: 155000, typicalProperty: "2-bed flat" }, { maxPrice: 200000, typicalProperty: "3-bed house" }],
    crimeScore: 4, greenScore: 5, transportScore: 8,
  },
  {
    name: "Johnstone", council: "Renfrewshire", avgPrice: 130000, simdPercentile: 32, schoolRating: "C",
    rightmoveLocationId: "REGION%5E61376", highlights: ["Value", "Castle Semple", "Train links"],
    commute: [{ destination: "Glasgow Central", minutes: 18, mode: "train" }],
    propertyBands: [{ maxPrice: 90000, typicalProperty: "1-bed flat" }, { maxPrice: 140000, typicalProperty: "2-bed house" }, { maxPrice: 190000, typicalProperty: "3-bed semi" }],
    crimeScore: 4, greenScore: 6, transportScore: 7,
  },
  {
    name: "Bridge of Weir", council: "Renfrewshire", avgPrice: 285000, simdPercentile: 88, schoolRating: "B",
    rightmoveLocationId: "REGION%5E61376", highlights: ["Village", "Countryside", "Commuter"],
    commute: [{ destination: "Glasgow Central", minutes: 30, mode: "train" }],
    propertyBands: [{ maxPrice: 180000, typicalProperty: "2-bed cottage" }, { maxPrice: 300000, typicalProperty: "3-bed detached" }, { maxPrice: 450000, typicalProperty: "4-bed detached" }],
    crimeScore: 9, greenScore: 9, transportScore: 6,
  },

  // East Dunbartonshire
  {
    name: "Bearsden", council: "East Dunbartonshire", avgPrice: 350000, simdPercentile: 93, schoolRating: "A",
    rightmoveLocationId: "REGION%5E61318", highlights: ["Top schools", "Leafy", "Suburban"],
    commute: [{ destination: "Glasgow Central", minutes: 20, mode: "train" }],
    propertyBands: [{ maxPrice: 220000, typicalProperty: "2-bed flat" }, { maxPrice: 360000, typicalProperty: "3-bed semi" }, { maxPrice: 550000, typicalProperty: "4-bed detached" }],
    crimeScore: 9, greenScore: 8, transportScore: 7,
  },
  {
    name: "Milngavie", council: "East Dunbartonshire", avgPrice: 330000, simdPercentile: 91, schoolRating: "A",
    rightmoveLocationId: "REGION%5E61318", highlights: ["West Highland Way", "Parks", "Schools"],
    commute: [{ destination: "Glasgow Central", minutes: 22, mode: "train" }],
    propertyBands: [{ maxPrice: 210000, typicalProperty: "2-bed flat" }, { maxPrice: 340000, typicalProperty: "3-bed semi" }, { maxPrice: 500000, typicalProperty: "4-bed detached" }],
    crimeScore: 9, greenScore: 9, transportScore: 7,
  },
  {
    name: "Bishopbriggs", council: "East Dunbartonshire", avgPrice: 250000, simdPercentile: 80, schoolRating: "B",
    rightmoveLocationId: "REGION%5E61318", highlights: ["Good value", "Transport", "Parks"],
    commute: [{ destination: "Glasgow Central", minutes: 15, mode: "train" }],
    propertyBands: [{ maxPrice: 160000, typicalProperty: "2-bed flat" }, { maxPrice: 260000, typicalProperty: "3-bed semi" }, { maxPrice: 380000, typicalProperty: "4-bed detached" }],
    crimeScore: 8, greenScore: 7, transportScore: 8,
  },
  {
    name: "Kirkintilloch", council: "East Dunbartonshire", avgPrice: 195000, simdPercentile: 72, schoolRating: "B",
    rightmoveLocationId: "REGION%5E61318", highlights: ["Canal", "Affordable", "Community"],
    commute: [{ destination: "Glasgow Central", minutes: 25, mode: "bus" }],
    propertyBands: [{ maxPrice: 130000, typicalProperty: "1-bed flat" }, { maxPrice: 200000, typicalProperty: "2-bed semi" }, { maxPrice: 280000, typicalProperty: "3-bed house" }],
    crimeScore: 8, greenScore: 7, transportScore: 6,
  },

  // Fife
  {
    name: "St Andrews", council: "Fife", avgPrice: 340000, simdPercentile: 85, schoolRating: "A",
    rightmoveLocationId: "REGION%5E61324", highlights: ["University town", "Golf", "Coastal"],
    commute: [{ destination: "Edinburgh Waverley", minutes: 90, mode: "car" }, { destination: "Dundee", minutes: 30, mode: "car" }],
    propertyBands: [{ maxPrice: 220000, typicalProperty: "1-bed flat" }, { maxPrice: 350000, typicalProperty: "2-bed flat" }, { maxPrice: 500000, typicalProperty: "3-bed house" }],
    crimeScore: 9, greenScore: 8, transportScore: 4,
  },
  {
    name: "Dunfermline", council: "Fife", avgPrice: 195000, simdPercentile: 58, schoolRating: "B",
    rightmoveLocationId: "REGION%5E61324", highlights: ["Abbey", "Amazon HQ", "Edinburgh commuter"],
    commute: [{ destination: "Edinburgh Waverley", minutes: 30, mode: "train" }],
    propertyBands: [{ maxPrice: 130000, typicalProperty: "1-bed flat" }, { maxPrice: 200000, typicalProperty: "2-bed house" }, { maxPrice: 280000, typicalProperty: "3-bed semi" }],
    crimeScore: 6, greenScore: 6, transportScore: 8,
  },
  {
    name: "Kirkcaldy", council: "Fife", avgPrice: 145000, simdPercentile: 38, schoolRating: "C",
    rightmoveLocationId: "REGION%5E61324", highlights: ["Seaside", "Affordable", "Links Market"],
    commute: [{ destination: "Edinburgh Waverley", minutes: 35, mode: "train" }],
    propertyBands: [{ maxPrice: 90000, typicalProperty: "1-bed flat" }, { maxPrice: 150000, typicalProperty: "2-bed house" }, { maxPrice: 220000, typicalProperty: "3-bed semi" }],
    crimeScore: 5, greenScore: 6, transportScore: 7,
  },
  {
    name: "Glenrothes", council: "Fife", avgPrice: 130000, simdPercentile: 32, schoolRating: "C",
    rightmoveLocationId: "REGION%5E61324", highlights: ["New town", "Green spaces", "Value"],
    commute: [{ destination: "Edinburgh Waverley", minutes: 45, mode: "train" }],
    propertyBands: [{ maxPrice: 85000, typicalProperty: "1-bed flat" }, { maxPrice: 140000, typicalProperty: "2-bed house" }, { maxPrice: 200000, typicalProperty: "3-bed semi" }],
    crimeScore: 5, greenScore: 7, transportScore: 6,
  },

  // Stirling
  {
    name: "Stirling (city)", council: "Stirling", avgPrice: 235000, simdPercentile: 72, schoolRating: "B",
    rightmoveLocationId: "REGION%5E61390", highlights: ["Castle", "University", "Central Scotland"],
    commute: [{ destination: "Glasgow Central", minutes: 30, mode: "train" }, { destination: "Edinburgh Waverley", minutes: 50, mode: "train" }],
    propertyBands: [{ maxPrice: 150000, typicalProperty: "1-bed flat" }, { maxPrice: 245000, typicalProperty: "2-bed house" }, { maxPrice: 350000, typicalProperty: "3-bed semi" }],
    crimeScore: 7, greenScore: 7, transportScore: 8,
  },
  {
    name: "Bridge of Allan", council: "Stirling", avgPrice: 320000, simdPercentile: 90, schoolRating: "A",
    rightmoveLocationId: "REGION%5E61390", highlights: ["Spa town", "Schools", "Stirling commuter"],
    commute: [{ destination: "Glasgow Central", minutes: 35, mode: "train" }, { destination: "Edinburgh Waverley", minutes: 55, mode: "train" }],
    propertyBands: [{ maxPrice: 200000, typicalProperty: "2-bed flat" }, { maxPrice: 330000, typicalProperty: "3-bed semi" }, { maxPrice: 480000, typicalProperty: "4-bed detached" }],
    crimeScore: 9, greenScore: 9, transportScore: 7,
  },
  {
    name: "Dunblane", council: "Stirling", avgPrice: 310000, simdPercentile: 92, schoolRating: "A",
    rightmoveLocationId: "REGION%5E61390", highlights: ["Cathedral town", "Family", "Andy Murray!"],
    commute: [{ destination: "Glasgow Central", minutes: 40, mode: "train" }, { destination: "Edinburgh Waverley", minutes: 55, mode: "train" }],
    propertyBands: [{ maxPrice: 200000, typicalProperty: "2-bed flat" }, { maxPrice: 320000, typicalProperty: "3-bed semi" }, { maxPrice: 460000, typicalProperty: "4-bed detached" }],
    crimeScore: 9, greenScore: 9, transportScore: 7,
  },

  // Perth & Kinross
  {
    name: "Perth (city)", council: "Perth & Kinross", avgPrice: 210000, simdPercentile: 68, schoolRating: "B",
    rightmoveLocationId: "REGION%5E61378", highlights: ["River Tay", "Scone Palace", "Central"],
    commute: [{ destination: "Edinburgh Waverley", minutes: 70, mode: "train" }, { destination: "Glasgow Central", minutes: 60, mode: "train" }],
    propertyBands: [{ maxPrice: 130000, typicalProperty: "1-bed flat" }, { maxPrice: 220000, typicalProperty: "2-bed house" }, { maxPrice: 320000, typicalProperty: "3-bed detached" }],
    crimeScore: 7, greenScore: 8, transportScore: 7,
  },
  {
    name: "Crieff", council: "Perth & Kinross", avgPrice: 230000, simdPercentile: 75, schoolRating: "B",
    rightmoveLocationId: "REGION%5E61378", highlights: ["Highland gateway", "Hydro", "Tourism"],
    commute: [{ destination: "Perth", minutes: 25, mode: "car" }],
    propertyBands: [{ maxPrice: 150000, typicalProperty: "1-bed cottage" }, { maxPrice: 240000, typicalProperty: "2-bed house" }, { maxPrice: 350000, typicalProperty: "3-bed detached" }],
    crimeScore: 8, greenScore: 9, transportScore: 4,
  },

  // Dundee
  {
    name: "Broughty Ferry", council: "Dundee", avgPrice: 260000, simdPercentile: 82, schoolRating: "A",
    rightmoveLocationId: "REGION%5E61316", highlights: ["Beach", "Castle", "Best of Dundee"],
    commute: [{ destination: "Dundee centre", minutes: 10, mode: "train" }],
    propertyBands: [{ maxPrice: 170000, typicalProperty: "1-bed flat" }, { maxPrice: 270000, typicalProperty: "2-bed house" }, { maxPrice: 400000, typicalProperty: "3-bed detached" }],
    crimeScore: 8, greenScore: 8, transportScore: 7,
  },
  {
    name: "Dundee West End", council: "Dundee", avgPrice: 195000, simdPercentile: 65, schoolRating: "B",
    rightmoveLocationId: "REGION%5E61316", highlights: ["University", "V&A nearby", "Affordable"],
    commute: [{ destination: "Dundee centre", minutes: 5, mode: "bus" }],
    propertyBands: [{ maxPrice: 120000, typicalProperty: "1-bed flat" }, { maxPrice: 200000, typicalProperty: "2-bed flat" }, { maxPrice: 280000, typicalProperty: "3-bed house" }],
    crimeScore: 6, greenScore: 6, transportScore: 8,
  },
  {
    name: "Dundee Centre", council: "Dundee", avgPrice: 130000, simdPercentile: 30, schoolRating: "C",
    rightmoveLocationId: "REGION%5E61316", highlights: ["V&A Dundee", "Waterfront", "Value"],
    commute: [{ destination: "Edinburgh Waverley", minutes: 70, mode: "train" }],
    propertyBands: [{ maxPrice: 80000, typicalProperty: "1-bed flat" }, { maxPrice: 140000, typicalProperty: "2-bed flat" }, { maxPrice: 200000, typicalProperty: "2-bed house" }],
    crimeScore: 3, greenScore: 4, transportScore: 8,
  },

  // Aberdeen
  {
    name: "Aberdeen West End", council: "Aberdeen", avgPrice: 250000, simdPercentile: 80, schoolRating: "B",
    rightmoveLocationId: "REGION%5E61294", highlights: ["Granite city", "University", "Restaurants"],
    commute: [{ destination: "Aberdeen centre", minutes: 10, mode: "bus" }],
    propertyBands: [{ maxPrice: 160000, typicalProperty: "1-bed flat" }, { maxPrice: 260000, typicalProperty: "2-bed flat" }, { maxPrice: 380000, typicalProperty: "3-bed house" }],
    crimeScore: 7, greenScore: 6, transportScore: 8,
  },
  {
    name: "Cults", council: "Aberdeen", avgPrice: 320000, simdPercentile: 90, schoolRating: "A",
    rightmoveLocationId: "REGION%5E61294", highlights: ["Deeside", "Schools", "Premium"],
    commute: [{ destination: "Aberdeen centre", minutes: 15, mode: "bus" }],
    propertyBands: [{ maxPrice: 200000, typicalProperty: "2-bed flat" }, { maxPrice: 330000, typicalProperty: "3-bed semi" }, { maxPrice: 500000, typicalProperty: "4-bed detached" }],
    crimeScore: 9, greenScore: 8, transportScore: 6,
  },
  {
    name: "Dyce", council: "Aberdeen", avgPrice: 170000, simdPercentile: 55, schoolRating: "C",
    rightmoveLocationId: "REGION%5E61294", highlights: ["Airport", "Oil industry", "Affordable"],
    commute: [{ destination: "Aberdeen centre", minutes: 15, mode: "train" }],
    propertyBands: [{ maxPrice: 110000, typicalProperty: "1-bed flat" }, { maxPrice: 180000, typicalProperty: "2-bed house" }, { maxPrice: 250000, typicalProperty: "3-bed semi" }],
    crimeScore: 6, greenScore: 5, transportScore: 7,
  },

  // South Lanarkshire
  {
    name: "Hamilton", council: "South Lanarkshire", avgPrice: 170000, simdPercentile: 45, schoolRating: "B",
    rightmoveLocationId: "REGION%5E61386", highlights: ["Palace grounds", "M74 access", "Affordable"],
    commute: [{ destination: "Glasgow Central", minutes: 22, mode: "train" }],
    propertyBands: [{ maxPrice: 110000, typicalProperty: "1-bed flat" }, { maxPrice: 180000, typicalProperty: "2-bed house" }, { maxPrice: 260000, typicalProperty: "3-bed semi" }],
    crimeScore: 5, greenScore: 6, transportScore: 7,
  },
  {
    name: "East Kilbride", council: "South Lanarkshire", avgPrice: 175000, simdPercentile: 60, schoolRating: "B",
    rightmoveLocationId: "REGION%5E61386", highlights: ["New town", "Shopping", "Glasgow commuter"],
    commute: [{ destination: "Glasgow Central", minutes: 25, mode: "train" }],
    propertyBands: [{ maxPrice: 110000, typicalProperty: "1-bed flat" }, { maxPrice: 185000, typicalProperty: "2-bed house" }, { maxPrice: 270000, typicalProperty: "3-bed semi" }],
    crimeScore: 7, greenScore: 7, transportScore: 7,
  },
  {
    name: "Bothwell", council: "South Lanarkshire", avgPrice: 340000, simdPercentile: 92, schoolRating: "A",
    rightmoveLocationId: "REGION%5E61386", highlights: ["Castle", "Premium village", "Schools"],
    commute: [{ destination: "Glasgow Central", minutes: 18, mode: "train" }],
    propertyBands: [{ maxPrice: 220000, typicalProperty: "2-bed flat" }, { maxPrice: 350000, typicalProperty: "3-bed semi" }, { maxPrice: 500000, typicalProperty: "4-bed detached" }],
    crimeScore: 9, greenScore: 8, transportScore: 7,
  },

  // North Lanarkshire
  {
    name: "Motherwell", council: "North Lanarkshire", avgPrice: 135000, simdPercentile: 30, schoolRating: "C",
    rightmoveLocationId: "REGION%5E61366", highlights: ["Affordable", "Strathclyde Park", "Transport"],
    commute: [{ destination: "Glasgow Central", minutes: 20, mode: "train" }],
    propertyBands: [{ maxPrice: 85000, typicalProperty: "1-bed flat" }, { maxPrice: 145000, typicalProperty: "2-bed house" }, { maxPrice: 210000, typicalProperty: "3-bed semi" }],
    crimeScore: 4, greenScore: 6, transportScore: 8,
  },
  {
    name: "Airdrie", council: "North Lanarkshire", avgPrice: 140000, simdPercentile: 35, schoolRating: "C",
    rightmoveLocationId: "REGION%5E61366", highlights: ["Train to Glasgow", "Value", "Growing"],
    commute: [{ destination: "Glasgow Central", minutes: 22, mode: "train" }],
    propertyBands: [{ maxPrice: 90000, typicalProperty: "1-bed flat" }, { maxPrice: 150000, typicalProperty: "2-bed house" }, { maxPrice: 220000, typicalProperty: "3-bed semi" }],
    crimeScore: 4, greenScore: 5, transportScore: 7,
  },

  // Highlands
  {
    name: "Inverness", council: "Highland", avgPrice: 220000, simdPercentile: 62, schoolRating: "B",
    rightmoveLocationId: "REGION%5E61340", highlights: ["Capital of Highlands", "Loch Ness", "Growing city"],
    commute: [{ destination: "Inverness centre", minutes: 0, mode: "bus" }],
    propertyBands: [{ maxPrice: 140000, typicalProperty: "1-bed flat" }, { maxPrice: 230000, typicalProperty: "2-bed house" }, { maxPrice: 330000, typicalProperty: "3-bed detached" }],
    crimeScore: 7, greenScore: 9, transportScore: 5,
  },
  {
    name: "Fort William", council: "Highland", avgPrice: 195000, simdPercentile: 55, schoolRating: "B",
    rightmoveLocationId: "REGION%5E61340", highlights: ["Ben Nevis", "Outdoor lifestyle", "Tourism"],
    commute: [{ destination: "Glasgow Central", minutes: 210, mode: "train" }],
    propertyBands: [{ maxPrice: 120000, typicalProperty: "1-bed flat" }, { maxPrice: 200000, typicalProperty: "2-bed house" }, { maxPrice: 300000, typicalProperty: "3-bed detached" }],
    crimeScore: 8, greenScore: 10, transportScore: 3,
  },

  // Borders
  {
    name: "Peebles", council: "Scottish Borders", avgPrice: 260000, simdPercentile: 80, schoolRating: "B",
    rightmoveLocationId: "REGION%5E61382", highlights: ["River Tweed", "Charming town", "Edinburgh commuter"],
    commute: [{ destination: "Edinburgh Waverley", minutes: 50, mode: "car" }],
    propertyBands: [{ maxPrice: 170000, typicalProperty: "1-bed flat" }, { maxPrice: 270000, typicalProperty: "2-bed house" }, { maxPrice: 400000, typicalProperty: "3-bed detached" }],
    crimeScore: 9, greenScore: 10, transportScore: 4,
  },
  {
    name: "Kelso", council: "Scottish Borders", avgPrice: 220000, simdPercentile: 72, schoolRating: "B",
    rightmoveLocationId: "REGION%5E61382", highlights: ["Abbey", "Floors Castle", "Market town"],
    commute: [{ destination: "Edinburgh Waverley", minutes: 70, mode: "car" }],
    propertyBands: [{ maxPrice: 140000, typicalProperty: "1-bed cottage" }, { maxPrice: 230000, typicalProperty: "2-bed house" }, { maxPrice: 350000, typicalProperty: "3-bed detached" }],
    crimeScore: 9, greenScore: 10, transportScore: 3,
  },

  // Ayrshire
  {
    name: "Ayr", council: "South Ayrshire", avgPrice: 175000, simdPercentile: 50, schoolRating: "B",
    rightmoveLocationId: "REGION%5E61388", highlights: ["Beach", "Burns country", "Racecourse"],
    commute: [{ destination: "Glasgow Central", minutes: 50, mode: "train" }],
    propertyBands: [{ maxPrice: 110000, typicalProperty: "1-bed flat" }, { maxPrice: 185000, typicalProperty: "2-bed house" }, { maxPrice: 270000, typicalProperty: "3-bed semi" }],
    crimeScore: 5, greenScore: 7, transportScore: 7,
  },
  {
    name: "Troon", council: "South Ayrshire", avgPrice: 230000, simdPercentile: 78, schoolRating: "B",
    rightmoveLocationId: "REGION%5E61388", highlights: ["Golf", "Beach", "Coastal living"],
    commute: [{ destination: "Glasgow Central", minutes: 40, mode: "train" }],
    propertyBands: [{ maxPrice: 150000, typicalProperty: "1-bed flat" }, { maxPrice: 240000, typicalProperty: "2-bed house" }, { maxPrice: 350000, typicalProperty: "3-bed detached" }],
    crimeScore: 8, greenScore: 8, transportScore: 7,
  },
  {
    name: "Kilmarnock", council: "East Ayrshire", avgPrice: 115000, simdPercentile: 28, schoolRating: "C",
    rightmoveLocationId: "REGION%5E61320", highlights: ["Very affordable", "Johnnie Walker", "Transport"],
    commute: [{ destination: "Glasgow Central", minutes: 35, mode: "train" }],
    propertyBands: [{ maxPrice: 75000, typicalProperty: "1-bed flat" }, { maxPrice: 125000, typicalProperty: "2-bed house" }, { maxPrice: 180000, typicalProperty: "3-bed semi" }],
    crimeScore: 3, greenScore: 5, transportScore: 7,
  },
];

/** Map region keys to council names for filtering */
const REGION_TO_COUNCILS: Record<string, string[]> = {
  "edinburgh-new-town": ["Edinburgh"],
  "edinburgh-stockbridge": ["Edinburgh"],
  "edinburgh-morningside": ["Edinburgh"],
  "edinburgh-other": ["Edinburgh"],
  "glasgow-west-end": ["Glasgow", "East Renfrewshire", "East Dunbartonshire"],
  "glasgow-southside": ["Glasgow", "East Renfrewshire", "Renfrewshire"],
  "glasgow-east": ["Glasgow", "North Lanarkshire", "South Lanarkshire"],
  "glasgow-other": ["Glasgow", "East Renfrewshire", "East Dunbartonshire", "Renfrewshire", "North Lanarkshire", "South Lanarkshire"],
  "aberdeen": ["Aberdeen"],
  "dundee": ["Dundee"],
  "stirling": ["Stirling"],
  "fife": ["Fife"],
  "perth": ["Perth & Kinross"],
  "highlands": ["Highland"],
  "borders": ["Scottish Borders"],
  "dumfries": ["Dumfries & Galloway", "South Ayrshire", "East Ayrshire"],
};

/**
 * Get areas affordable within a budget, ranked by composite life score
 */
export function getAffordableAreas(maxBudget: number, limit = 10, regionKey?: string): ScottishArea[] {
  const councils = regionKey && regionKey !== "custom" ? REGION_TO_COUNCILS[regionKey] : undefined;
  return SCOTTISH_AREAS
    .filter((area) => area.avgPrice <= maxBudget && (!councils || councils.includes(area.council)))
    .sort((a, b) => getLifeScore(b) - getLifeScore(a))
    .slice(0, limit);
}

/**
 * Get "budget comparison" — what the same budget buys across different areas
 */
export function getBudgetComparison(budget: number, regionKey?: string): { area: ScottishArea; property: string; lifeScore: number }[] {
  const councils = regionKey && regionKey !== "custom" ? REGION_TO_COUNCILS[regionKey] : undefined;
  const affordable = SCOTTISH_AREAS
    .filter((area) => area.avgPrice <= budget * 1.1 && (!councils || councils.includes(area.council)))
    .sort((a, b) => getLifeScore(b) - getLifeScore(a));

  return affordable.slice(0, 8).map(area => ({
    area,
    property: getPropertyForBudget(area, budget),
    lifeScore: getLifeScore(area),
  }));
}

/**
 * Generate Rightmove search URL with £15k offers-over adjustment
 */
export function getRightmoveUrl(maxBudget: number, locationId: string): string {
  const searchCap = Math.round((maxBudget - 15000) / 5000) * 5000;
  return `https://www.rightmove.co.uk/property-for-sale/find.html?maxPrice=${searchCap}&locationIdentifier=${locationId}&sortType=6&propertyTypes=&includeSSTC=false&mustHave=&dontShow=&furnishTypes=&keywords=`;
}
