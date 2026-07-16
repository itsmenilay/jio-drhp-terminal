import React, { useState, useMemo, useEffect, useRef } from "react";
import { forceSimulation, forceLink, forceManyBody, forceCenter, forceCollide } from "d3-force";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell, XAxis, YAxis,
  CartesianGrid, Tooltip, Legend, ResponsiveContainer, ComposedChart,
  Area, AreaChart, ScatterChart, Scatter, ZAxis, ReferenceLine
} from "recharts";
import {
  Radio, TrendingUp, Users, ShieldAlert, FileText, Network,
  Landmark, Globe2, ChevronRight, Wifi, Satellite, Cpu, Smartphone,
  Cloud, ArrowUpRight, CircleDot, Gauge, Banknote,
  Scale, X, Briefcase, Gavel, Sliders, CheckCircle2, Circle, Clock,
  AlertTriangle, Layers, MapPin, Sun, Moon, Linkedin, Sparkles
} from "lucide-react";

/* ============================== DESIGN TOKENS ============================== */
// Values are CSS variables so the whole app re-themes via the data-theme
// attribute on the root div — the actual palettes live in the <style> block.
const C = {
  ink: "var(--ink)",
  panel: "var(--panel)",
  panel2: "var(--panel2)",
  line: "var(--line)",
  amber: "var(--amber)",
  amberDim: "var(--amberDim)",
  cyan: "var(--cyan)",
  cyanDim: "var(--cyanDim)",
  ash: "var(--ash)",
  ashDim: "var(--ashDim)",
  paper: "var(--paper)",
  red: "var(--red)",
  redDim: "var(--redDim)",
  violet: "var(--violet)",
};
const FX_USD = 90; // ~₹/$1, consistent with Analysys Mason market-sizing figures in the DRHP

/* ================================= CORE DATA ===================================== */

const COMPANY = {
  name: "Jio Platforms Limited",
  ticker: "JPL · DRHP",
  cin: "U72900GJ2019PLC110816",
  filed: "June 19, 2026",
  promoter: "Reliance Industries Limited",
  regOffice: "Ahmedabad, Gujarat",
  corpOffice: "Navi Mumbai, Maharashtra",
  founded: 2016,
  customers: 524.4,
  customers5g: 268.5,
  mau: 215.9,
  employees: 28163,
  digitalTeamPct: 40,
  digitalTeamCount: 11303,
  patents: 6817,
  patentsIndia: 2393,
  patentsForeign: 4424,
  wirelessDataShare: 60,
  subscriberMultiple: 1.4,
  arpu: 214.0,
  arpuGrowth: 3.78,
  dataPerCapita: { fy25: 33.6, fy26: 42.3 },
  cashCapexPctRev: { fy25: 34.53, fy26: 23.27 },
  towers: 360382,
  towersOwnedBySDIL: 174451,
  jioCentres: 1059,
  jioPoints: 6323,
  fixedBroadbandCustomers: 27.1,
  fixedBroadbandShareOfAdds: 67.56,
};

const ISSUE = {
  structure: "100% Book Built · Fresh Issue only (no OFS)",
  freshShares: 270000000,
  preIssueShares: 8939030830,
  postIssueShares: 9209030830,
  faceValue: 10,
  boardApproval: "April 9, 2026",
  shareholderApproval: "May 4, 2026 (EGM, special resolution)",
  drhpFiled: "June 19, 2026",
  securitiesPremiumPreIssue: 1965152,
  navPerShare: 373.66,
  objects: [
    { label: "Prepay RJIL borrowings (incl. ECBs)", amount: 275000, note: "Fixed quantum, irrespective of issue size" },
    { label: "General corporate purposes", amount: null, note: "Capped at 25% of gross proceeds" },
  ],
  rationale: "Deleveraging RJIL to cut net debt & finance costs, improve NAV/share, and preserve headroom for 5G densification, FWA rollout, AI/cloud capex, and enterprise expansion.",
};

const PROCESS_STAGES = [
  { label: "Board approval of the Issue", date: "April 9, 2026", status: "done" },
  { label: "Shareholder approval (EGM)", date: "May 4, 2026", status: "done" },
  { label: "DRHP filed with SEBI", date: "June 19, 2026", status: "done" },
  { label: "SEBI observations / review", date: "Typically 30–69 days from filing", status: "current" },
  { label: "RHP filing, Price Band fixed", date: "Date TBD", status: "pending" },
  { label: "Anchor Book opens", date: "Date TBD", status: "pending" },
  { label: "Public bidding window", date: "Typically 3 working days", status: "pending" },
  { label: "Basis of allotment & listing", date: "Date TBD", status: "pending" },
];

const FIN_YEARS = ["FY2024", "FY2025", "FY2026"];

const FINANCIALS = {
  revenue: [1095581, 1282184, 1468853],
  totalIncome: [1101754, 1293330, 1497591],
  totalExpenses: [813674, 942057, 1094060],
  pbt: [288080, 351273, 403531],
  pat: [214232, 261090, 300491],
  epsBasic: [23.96, 29.21, 33.63],
  epsDiluted: [23.93, 29.17, 33.59],
  totalAssets: [5395804, 5812338, 6155940],
  totalEquity: [2794217, 3061812, 3370762],
  totalLiabilities: [2601587, 2750526, 2785178],
  operatingCF: [576616, 681557, 775563],
  capex: [536067, 443494, 342553],
  networkOpex: [303377, 333546, 344924],
  employeeCost: [53823, 62079, 66487],
  financeCosts: [40476, 49051, 86534],
  depreciation: [221031, 241376, 272489],
  licenseFees: [92134, 104953, 117104],
  ebitda: [549587, 641700, 762554],
  ebitdaMargin: [50.16, 50.05, 51.91],
  netLeverage: [0.88, null, 0.36],
  ronwOfficial: [8.02, 8.97, 9.42],
  borrowingsNonCurrent: [431825, 452289, 514548],
  borrowingsCurrent: [111664, 278314, 193262],
  cashAndBank: [29105, 84236, 169466],
};

const DUPONT = FIN_YEARS.map((y, i) => {
  const netMargin = (FINANCIALS.pat[i] / FINANCIALS.revenue[i]) * 100;
  const assetTurnover = FINANCIALS.revenue[i] / FINANCIALS.totalAssets[i];
  const equityMultiplier = FINANCIALS.totalAssets[i] / FINANCIALS.totalEquity[i];
  const computedRoe = (netMargin / 100) * assetTurnover * equityMultiplier * 100;
  return {
    year: y, netMargin: +netMargin.toFixed(2), assetTurnover: +assetTurnover.toFixed(3),
    equityMultiplier: +equityMultiplier.toFixed(2), computedRoe: +computedRoe.toFixed(2),
    officialRonw: FINANCIALS.ronwOfficial[i],
  };
});

const PEER_COMPARISON = [
  { name: "Jio Platforms Ltd.", revenue: 1468853, eps: 33.59, pe: null, ronw: 9.42, nav: 373.66, isJPL: true },
  { name: "Bharti Airtel Ltd.", revenue: 2109728, eps: 44.37, pe: 42.27, ronw: 20.32, nav: 244.60, isJPL: false },
  { name: "Vodafone Idea Ltd.", revenue: 448730, eps: 3.21, pe: 4.65, ronw: null, nav: -3.30, isJPL: false },
];

const RPT_SUMMARY = {
  contingentLiabilities: 15021,
  revenueFromRPT: { fy26: 63299, fy25: 56717, fy24: 52878, pctFy26: 4.23, pctFy25: 4.39, pctFy24: 4.80 },
  purchaseOfPPEFromParent: { fy26: 39040, fy25: 37099, fy24: 62246 },
};

const CREDIT_RATINGS = [
  { entity: "Jio Platforms Limited", agency: "CRISIL Ratings", instrument: "Commercial paper", rating: "CRISIL A1+", date: "Aug 29, 2025" },
  { entity: "Reliance Jio Infocomm Ltd. (RJIL)", agency: "CARE Ratings", instrument: "NCDs / Long-term bank facilities", rating: "CARE AAA · Stable", date: "Jun 10, 2026" },
  { entity: "Reliance Jio Infocomm Ltd. (RJIL)", agency: "CARE Ratings", instrument: "Short-term facilities / CP", rating: "CARE A1+", date: "Jun 10, 2026" },
  { entity: "Reliance Jio Infocomm Ltd. (RJIL)", agency: "CRISIL Ratings", instrument: "NCDs", rating: "CRISIL AAA · Stable", date: "Aug 29, 2025" },
  { entity: "Reliance Jio Infocomm Ltd. (RJIL)", agency: "India Ratings", instrument: "Working capital limits", rating: "IND AAA · Stable", date: "Apr 17, 2025" },
];

/* -------- Market scope / TAM -------- */
const INDIA_MACRO = {
  digitalEconomyFY26: 49.6, digitalEconomyFY31: 125.8,
  digitalGvaShareFY26: 14, digitalGvaShareFY31: 22,
  gdpFY31Target: 6.2,
};

const DATA_REALISATION = [
  { country: "India", value: 7.9 },
  { country: "China", value: 17.5 },
  { country: "USA", value: 239.8 },
];

const BROADBAND_PENETRATION = [
  { segment: "Mobile broadband, urban", value: 95 },
  { segment: "Mobile broadband, rural", value: 58 },
  { segment: "Fixed broadband, overall", value: 20 },
  { segment: "Enterprise digital, SME", value: 3 },
];

const MARKET_SCOPE = [
  { id: "mobile", icon: Wifi, title: "Mobile connectivity (India)", scope: "Core", fy26: 2.7, fy31: 5.2, unit: "₹ tn", usd26: 30, usd31: 58, note: "Mobile broadband base 1,002M → 1,339M by FY31; ARPU ₹199.8 → ₹326.4/month." },
  { id: "broadband", icon: Network, title: "Fixed broadband (India)", scope: "Core", fy26: 0.345, fy31: 0.925, unit: "₹ tn", usd26: 3.5, usd31: 10.5, note: "Customers 63.6M → 150.4M; household penetration only ~20% today, FWA-led growth." },
  { id: "enterprise", icon: Cloud, title: "Enterprise digital services (India)", scope: "Adjacent", fy26: 4.68, fy31: null, unit: "₹ tn", usd26: 52, usd31: null, note: "Just 1.47% of GDP vs 3–5% in UK/Canada/Japan/Korea — SME adoption under 3% today." },
  { id: "fwa", icon: Satellite, title: "Global FWA deep-tech (capex)", scope: "Global option", fy26: 13.05, fy31: null, unit: "₹ tn one-time", usd26: 145, usd31: null, note: "+₹6.70tn (~$75bn) sustained annual revenue across 363M customers in 95 under-50%-penetrated countries." },
  { id: "5g", icon: Cpu, title: "Global 5G deep-tech (capex)", scope: "Global option", fy26: 6.30, fy31: null, unit: "₹ tn one-time", usd26: 70, usd31: null, note: "Sustains ~₹8.62tn (~$96bn) annual revenue across 2.26bn customers — incumbents: Nokia, Ericsson, Samsung, Huawei, ZTE." },
  { id: "featurephone", icon: Smartphone, title: "Global smart featurephones", scope: "Global option", fy26: 1.31, fy31: null, unit: "₹ tn one-time", usd26: 15, usd31: null, note: "729M global 2G holdouts; JioBharat OS is a proven India-tested migration platform." },
];

const ENTERPRISE_SEGMENTS = [
  { name: "Business apps", fy26: 1472 }, { name: "Managed IT/support", fy26: 1386 },
  { name: "Digital advertising", fy26: 891 }, { name: "Enterprise comm.", fy26: 549 },
  { name: "Cloud", fy26: 375 }, { name: "Hardware", fy26: 242 }, { name: "IoT", fy26: 220 },
];

/* -------- Strengths & strategy -------- */
const STRENGTHS = [
  { title: "Full-stack proprietary technology", body: "Vertically integrated stack across network, devices, OS and apps. 11,303 FTEs (40% of workforce) in digital products/tech. 6,817 patents filed (2,393 India + 4,424 foreign)." },
  { title: "Network technology leadership", body: "First 4G VoLTE at scale in India (2016); first 5G Standalone-architecture network in India; only global operator with an owned end-to-end 5G stack — core, devices, OSS/BSS." },
  { title: "Proprietary UBR fixed-wireless tech", body: "Point-to-multipoint unlicensed-band radio delivers up to 1 Gbps; first in India to offer FWA via UBR — key to JioAirFiber's reach economics." },
  { title: "Devices & operating systems", body: "In-house OS + hardware design (JioBharat phone) accelerates 2G→4G/5G migration on low-spec, low-cost devices." },
  { title: "Nation-scale digital gateway", body: "MyJio: 215.9M avg MAU (FY26). Distribution: 1,059 Jio Centres + 6,323 Jio Points nationwide." },
  { title: "Proven scale, growth & deleveraging", body: "Revenue/EBITDA CAGR of 15.79%/17.79% FY24–26. EBITDA margin 51.91% in FY26. Net Leverage improved 0.88x → 0.36x." },
];

const GROWTH_STRATEGIES = [
  { title: "Extend mobility leadership", body: "Continue adding mobility consumers; deepen bundled premium plans (OTT, productivity, smart home) on top of the connectivity base." },
  { title: "Expand the business customer base", body: "JioAirFiber targets the ~79 million MSMEs in India, where enterprise digital adoption is still under 3% — a large under-penetrated wedge." },
  { title: "Monetise platforms overseas", body: "License the owned 5G/FWA/featurephone tech stack into the global deep-tech opportunity — option value layered on top of the India core business." },
];

const SPECTRUM = {
  totalMHz: 26800.8,
  avgLifeYears: 16.0,
  bands: [
    { band: "700 MHz (low-band)", use: "Deep indoor 5G coverage, paired w/ 3500 MHz CA" },
    { band: "3300 MHz (mid-band)", use: "Primary 5G capacity layer, pan-India" },
    { band: "26 GHz (mmWave)", use: "High-capacity FWA deployment" },
  ],
  note: "Only Indian operator holding spectrum across low, mid AND mmWave bands for 5G simultaneously.",
};

/* -------- Cap table -------- */
const CAP_TABLE = {
  totalShareholders: 105,
  promoter: { name: "Reliance Industries Limited", shares: 5937841645, pct: 66.43 },
  marquee: [
    { name: "Jaadhu Holdings, LLC", group: "Meta Platforms", shares: 892275913, pct: 9.98 },
    { name: "Google International LLC", group: "Alphabet/Google", shares: 690854775, pct: 7.73 },
    { name: "Public Investment Fund", group: "Saudi Arabia SWF", shares: 206931899, pct: 2.31 },
    { name: "Omicron Asia Holdings II", group: "KKR", shares: 206931899, pct: 2.31 },
    { name: "VEPF VII AIV I Ltd", group: "Vista Equity Partners", shares: 206931899, pct: 2.31 },
    { name: "SLP Redwood Holdings", group: "Silver Lake", shares: 168489206, pct: 1.88 },
    { name: "MIC Redwood 1 RSC", group: "Mubadala (Abu Dhabi)", shares: 165545519, pct: 1.85 },
    { name: "General Atlantic Singapore JP", group: "General Atlantic", shares: 120120900, pct: 1.34 },
    { name: "Platinum Jasmine A 2018 Trust", group: "ADIA (Abu Dhabi)", shares: 103465950, pct: 1.16 },
  ],
  otherPublicPct: 2.68,
};

const CAP_PIE_PRE = [
  { name: "Reliance Industries (Promoter)", value: 66.43, color: C.amber },
  { name: "Meta (Jaadhu Holdings)", value: 9.98, color: C.cyan },
  { name: "Google International", value: 7.73, color: "#5FA8FF" },
  { name: "Sovereign wealth + PE (7 funds)", value: 13.16, color: C.ashDim },
  { name: "Other public (95 holders)", value: 2.68, color: C.line },
];
const newPublicPctPost = +((ISSUE.freshShares / ISSUE.postIssueShares) * 100).toFixed(2);
const scaleFactor = ISSUE.preIssueShares / ISSUE.postIssueShares;
const CAP_PIE_POST = [
  { name: "Reliance Industries (Promoter)", value: +(66.43 * scaleFactor).toFixed(2), color: C.amber },
  { name: "Meta (Jaadhu Holdings)", value: +(9.98 * scaleFactor).toFixed(2), color: C.cyan },
  { name: "Google International", value: +(7.73 * scaleFactor).toFixed(2), color: "#5FA8FF" },
  { name: "Sovereign wealth + PE (7 funds)", value: +(13.16 * scaleFactor).toFixed(2), color: C.ashDim },
  { name: "Other pre-issue public", value: +(2.68 * scaleFactor).toFixed(2), color: C.line },
  { name: "New IPO investors (fresh issue)", value: newPublicPctPost, color: C.violet },
];

/* -------- Subsidiaries: full per-entity detail + country grouping -------- */
const SUB = (o) => o;

const SUBSIDIARY_DETAIL = {
  RJIL: SUB({ name: "Reliance Jio Infocomm Limited", short: "RJIL", country: "India", type: "Material Subsidiary", incorporated: "Feb 15, 2007", regOffice: "Ahmedabad, Gujarat, India", regNo: "CIN U72900GJ2007PLC105869", business: "Licensed pan-India telecom operator (DoT unified licence, TRAI-regulated) — wireless & wireline digital connectivity.", authorized: "₹1,600,000 mn equiv. across equity + 2 preference series", paidUp: "₹1,531,250 mn (₹450,000mn equity + ₹1,081,250mn preference)", heldBy: "Jio Platforms Limited", pct: 100 }),
  ASPL: SUB({ name: "Accops Systems Private Limited", short: "ASPL", country: "India", type: "Subsidiary", incorporated: "Oct 30, 2012", regOffice: "Ahmedabad, Gujarat, India", regNo: "CIN U72900GJ2012PTC157206", business: "Network security & remote-access technology — sales and services.", authorized: "10,000 equity shares @ ₹10 = ₹100,000", paidUp: "9,473 equity shares @ ₹10 = ₹94,730", heldBy: "Jio Platforms Limited", pct: 80.81, note: "Balance 19.19% held by other shareholders." }),
  ILL: SUB({ name: "Indiavidual Learning Limited", short: "ILL", country: "India", type: "Subsidiary", incorporated: "Aug 28, 2012", regOffice: "Ahmedabad, Gujarat, India", regNo: "CIN U80301GJ2012PLC158120", business: "AI-based personalised learning / education platforms.", authorized: "₹240,000,000 (equity + CCPS)", paidUp: "159,253,610 equity shares @ ₹1 = ₹159,253,610", heldBy: "Jio Platforms Limited", pct: 100 }),
  JHTL: SUB({ name: "Jio Haptik Technologies Limited", short: "JHTL", country: "India", type: "Subsidiary", incorporated: "Jan 18, 2013", regOffice: "Ahmedabad, Gujarat, India", regNo: "CIN U72900GJ2013PLC107560", business: "Conversational AI platforms for customer engagement.", authorized: "50,000,000 equity shares @ ₹10 = ₹500,000,000", paidUp: "49,125,000 equity shares @ ₹10 = ₹491,250,000", heldBy: "Jio Platforms Limited", pct: 100 }),
  JML: SUB({ name: "Jio Media Limited", short: "JML", country: "India", type: "Subsidiary", incorporated: "Nov 11, 2020", regOffice: "Ahmedabad, Gujarat, India", regNo: "CIN U72900GJ2020PLC118173", business: "News aggregation platform.", authorized: "₹7,000,000,000 (equity + preference)", paidUp: "₹5,000,000,000 (equity + 6% OCPS)", heldBy: "Jio Platforms Limited", pct: 100 }),
  JSCL: SUB({ name: "Jio Satellite Communications Limited", short: "JSCL", country: "India", type: "Subsidiary", incorporated: "Oct 21, 2021", regOffice: "Ahmedabad, Gujarat, India", regNo: "CIN U72900GJ2021PLC126518", business: "Satellite-based communication services.", authorized: "225,000,000 equity shares @ ₹10 = ₹2,250,000,000", paidUp: "117,200,000 equity shares @ ₹10 = ₹1,172,000,000", heldBy: "Jio Platforms Limited", pct: 100 }),
  JTL: SUB({ name: "Jio Things Limited", short: "JTL", country: "India", type: "Subsidiary", incorporated: "Nov 18, 2020", regOffice: "Ahmedabad, Gujarat, India", regNo: "CIN U72900GJ2020PLC118301", business: "CPaaS, IoT/M2M software, hardware & data analytics.", authorized: "1,000,000 equity shares @ ₹10 = ₹10,000,000", paidUp: "1,000,000 equity shares @ ₹10 = ₹10,000,000", heldBy: "Jio Platforms Limited", pct: 100 }),
  NEWJL: SUB({ name: "New Emerging World of Journalism Limited", short: "NEWJL", country: "India", type: "Subsidiary", incorporated: "Jan 17, 2018", regOffice: "Ahmedabad, Gujarat, India", regNo: "CIN U74999GJ2018PLC160190", business: "Platform for new-age media & content distribution.", authorized: "100,000 equity shares @ ₹10 = ₹1,000,000", paidUp: "40,000 equity shares @ ₹10 = ₹400,000", heldBy: "Jio Platforms Limited", pct: 75.00, note: "Balance 25.00% held by another shareholder." }),
  RADI: SUB({ name: "Radisys India Limited", short: "Radisys India", country: "India", type: "Subsidiary", incorporated: "Jan 27, 2004", regOffice: "Ahmedabad, Gujarat, India", regNo: "CIN U72200GJ2004PLC157722", business: "Software development & support services.", authorized: "210,000 equity shares @ ₹10 = ₹2,100,000", paidUp: "210,000 equity shares @ ₹10 = ₹2,100,000", heldBy: "Jio Platforms Limited", pct: 100 }),
  REVE: SUB({ name: "Reverie Language Technologies Limited", short: "Reverie", country: "India", type: "Subsidiary", incorporated: "Nov 12, 2009", regOffice: "Ahmedabad, Gujarat, India", regNo: "CIN U74900GJ2009PLC157721", business: "Language localisation technology for mobile & devices.", authorized: "₹670,000 (equity + preference)", paidUp: "21,378 equity shares @ ₹10 = ₹213,780", heldBy: "Jio Platforms Limited", pct: 84.56, note: "Balance 15.44% held by other shareholders." }),
  SAAVN: SUB({ name: "Saavn Media Limited", short: "Saavn", country: "India", type: "Subsidiary", incorporated: "Aug 26, 2011", regOffice: "Ahmedabad, Gujarat, India", regNo: "CIN U72300GJ2011PLC164177", business: "Online music streaming & digital distribution (JioSaavn).", authorized: "₹20,000,000 (equity + CCPS)", paidUp: "844,730 equity shares @ ₹1 = ₹844,730", heldBy: "Jio Platforms Limited", pct: 88.15, note: "Balance 11.85% held by other shareholders." }),
  SLL: SUB({ name: "Sankhyasutra Labs Limited", short: "SLL", country: "India", type: "Subsidiary", incorporated: "Sep 9, 2015", regOffice: "Ahmedabad, Gujarat, India", regNo: "CIN U72200GJ2015PLC157821", business: "Consultancy & software development — multiphysics simulation.", authorized: "21,200,000 equity shares @ ₹1 = ₹21,200,000", paidUp: "₹21,157,991 (incl. partly-paid shares)", heldBy: "Jio Platforms Limited", pct: 99.91, note: "Balance 0.09% held by other shareholders." }),
  SSL: SUB({ name: "Surajya Services Limited", short: "SSL", country: "India", type: "Subsidiary", incorporated: "May 19, 2015", regOffice: "Ahmedabad, Gujarat, India", regNo: "CIN U72300GJ2015PLC157114", business: "E-governance services to end users.", authorized: "1,000,000 equity shares @ ₹1 = ₹1,000,000", paidUp: "436,252 equity shares @ ₹1 = ₹436,252", heldBy: "Jio Platforms Limited", pct: 75.77, note: "Balance 24.23% held by other shareholders." }),
  TIL: SUB({ name: "Tesseract Imaging Limited", short: "TIL", country: "India", type: "Subsidiary", incorporated: "Mar 19, 2015", regOffice: "Ahmedabad, Gujarat, India", regNo: "CIN U33209GJ2015PLC157451", business: "Spatial computing, AR/MR/VR platforms.", authorized: "₹800,000 (equity + preference)", paidUp: "₹157,130 (equity + CCPS)", heldBy: "Jio Platforms Limited", pct: 100 }),
  JSTL: SUB({ name: "Jio Space Technology Limited", short: "JSTL", country: "India", type: "Joint Venture", incorporated: "Oct 23, 2021", regOffice: "Ahmedabad, Gujarat, India", regNo: "CIN U72900GJ2021PLC126666", business: "Satellite-based communication services (with SES/New Skies).", authorized: "450,000,000 equity shares @ ₹10 = ₹4,500,000,000", paidUp: "7,500,000 equity shares @ ₹10 = ₹75,000,000", heldBy: "Jio Platforms Limited (51.00%) + New Skies Satellites B.V. (49.00%)", pct: 51.00, note: "Subsidiary under Companies Act, but equity-accounted as a JV under Ind AS." }),

  ASFL: SUB({ name: "Accops Systems FZ-LLC", short: "ASFL", country: "United Arab Emirates", type: "Subsidiary (indirect)", incorporated: "Apr 3, 2023", regOffice: "Dubai Media City, Dubai, UAE", regNo: "Reg. No. 102589", business: "Software development, consultancy & support services.", authorized: "200 shares @ AED 1,000 = AED 200,000", paidUp: "200 shares @ AED 1,000 = AED 200,000", heldBy: "Accops Systems Private Limited", pct: 100 }),
  JEO: SUB({ name: "Jio Estonia OÜ", short: "JEO", country: "Estonia", type: "Subsidiary", incorporated: "Nov 22, 2018", regOffice: "Viimsi vald, Estonia", regNo: "Reg. code 14611575", business: "Digital ecosystem R&D; telecom software/hardware R&D; university & standards-body collaborations.", authorized: "200,000 equity shares @ EUR 1 = EUR 200,000", paidUp: "50,000 equity shares @ EUR 1 = EUR 50,000", heldBy: "Jio Platforms Limited", pct: 100 }),
  MNI: SUB({ name: "Mimosa Networks, Inc.", short: "MNI", country: "United States", type: "Subsidiary (indirect)", incorporated: "Jan 17, 2012 (Delaware)", regOffice: "Santa Clara, California, USA", regNo: "Reg. No. 5096063", business: "Wireless broadband (P2P / P2MP) solutions for dense urban & hard-to-reach rural connectivity.", authorized: "8,100,000,000 common stock @ $0.01 = $81,000,000", paidUp: "6,292,578,022 @ $0.01 = $62,925,780", heldBy: "Radisys Corporation", pct: 100 }),
  MNBTLS: SUB({ name: "Mimosa Networks Bilişim Teknolojileri Ltd. Şti.", short: "MNBTLS", country: "Turkey", type: "Subsidiary (indirect)", incorporated: "Feb 15, 2016", regOffice: "Gebze/Kocaeli, Turkey", regNo: "Trade reg. 23953", business: "Computer consulting; planning & designing computer systems.", authorized: "100 common stock @ TRY 100 = TRY 10,000", paidUp: "100 common stock @ TRY 100 = TRY 10,000", heldBy: "Mimosa Networks, Inc.", pct: 100 }),
  RBV: SUB({ name: "Radisys B.V.", short: "Radisys B.V.", country: "Netherlands", type: "Subsidiary (indirect)", incorporated: "Dec 1, 1995", regOffice: "Amsterdam, Netherlands", regNo: "Reg. No. 17090534", business: "Sales agent (Netherlands & Europe) for Radisys Corporation.", authorized: "—", paidUp: "EUR 29,496 (LLC, no shares)", heldBy: "Radisys Corporation", pct: 100 }),
  RCI: SUB({ name: "Radisys Canada Inc.", short: "RCI", country: "Canada", type: "Subsidiary (indirect)", incorporated: "Oct 7, 2008 (British Columbia)", regOffice: "Vancouver, BC, Canada", regNo: "Reg. No. C0836796", business: "Open-architecture telecom solutions & services (with parent Radisys Corp).", authorized: "1 common + 39,333 preferred stock (no par value)", paidUp: "1 common + 39,333 preferred stock", heldBy: "Radisys Corporation", pct: 100 }),
  RCAY: SUB({ name: "Radisys Cayman Limited", short: "Radisys Cayman", country: "Cayman Islands", type: "Holding co. (indirect)", incorporated: "May 23, 2005", regOffice: "George Town, Grand Cayman", regNo: "Reg. No. 148862", business: "Holding company for Radisys Technologies (Shenzhen); not actively trading.", authorized: "5,000,000 common stock @ $0.01 = $50,000", paidUp: "301,300 @ $0.01 = $3,013", heldBy: "Radisys International LLC", pct: 100 }),
  RCIL: SUB({ name: "Radisys Convedia (Ireland) Limited", short: "RCIL", country: "Ireland", type: "Holding co. (indirect)", incorporated: "Aug 18, 2006", regOffice: "Dublin, Ireland", regNo: "Reg. No. 425152", business: "Holding company for Radisys Systems (Shanghai); not actively trading.", authorized: "72,283,333 ord. @ $1 + 100,000 ord. @ EUR1", paidUp: "3 ordinary shares @ EUR 1 = EUR 3", heldBy: "Radisys Corporation", pct: 100 }),
  RCORP: SUB({ name: "Radisys Corporation", short: "Radisys Corp.", country: "United States", type: "Subsidiary (direct)", incorporated: "Mar 18, 1987 (Oregon)", regOffice: "Hillsboro, Oregon, USA", regNo: "Reg. No. 068708-85", business: "Open-architecture telecom solutions enabling scalable, high-performance networks — the hub of Jio's global Radisys network.", authorized: "150,000,000 common stock @ $10 = $1,500,000,000", paidUp: "16,612,000 @ $10 = $166,120,000", heldBy: "Jio Platforms Limited (directly)", pct: 100 }),
  RG: SUB({ name: "Radisys GmbH", short: "Radisys GmbH", country: "Germany", type: "Subsidiary (indirect)", incorporated: "Nov 16, 1995", regOffice: "Munich, Germany", regNo: "Reg. No. HRB 112072", business: "Sales agent (Germany & Europe) for Radisys Corporation.", authorized: "—", paidUp: "EUR 26,500 (GmbH, no shares)", heldBy: "Radisys B.V.", pct: 100 }),
  RINTL: SUB({ name: "Radisys International LLC", short: "Radisys Intl.", country: "United States", type: "Holding co. (indirect)", incorporated: "Feb 3, 1998 (Delaware)", regOffice: "Dover, Delaware, USA", regNo: "Reg. No. 2830656", business: "Holding company for Radisys Cayman & Radisys Spain; not actively trading.", authorized: "—", paidUp: "$5,258,898 (LLC, no shares)", heldBy: "Radisys Corporation", pct: 100 }),
  RSGP: SUB({ name: "Radisys International Singapore Pte. Ltd.", short: "Radisys Singapore", country: "Singapore", type: "Subsidiary (indirect)", incorporated: "Dec 3, 2015", regOffice: "Singapore", regNo: "Reg. No. 201542257R", business: "Sales & marketing services for Radisys Corporation.", authorized: "1 ordinary share @ SGD 1", paidUp: "1 ordinary share @ SGD 1", heldBy: "Radisys Corporation", pct: 100 }),
  RSPAIN: SUB({ name: "Radisys Spain S.L.U.", short: "Radisys Spain", country: "Spain", type: "Subsidiary (indirect)", incorporated: "Feb 4, 2011", regOffice: "Madrid, Spain", regNo: "Reg. No. B65501736", business: "Sales agent (Spain) for Radisys Corporation.", authorized: "3,000 common stock @ EUR 1 = EUR 3,000", paidUp: "3,000 common stock @ EUR 1 = EUR 3,000", heldBy: "Radisys International LLC", pct: 100 }),
  RSHA: SUB({ name: "Radisys Systems Equipment Trading (Shanghai) Co., Ltd.", short: "Radisys Shanghai", country: "China", type: "Dormant (indirect)", incorporated: "Oct 10, 2003", regOffice: "Shanghai, China", regNo: "Reg. No. 913100007550092229", business: "Not currently engaged in active business.", authorized: "$420,000 registered capital", paidUp: "$420,000", heldBy: "Radisys Convedia (Ireland) Limited", pct: 100 }),
  RSHE: SUB({ name: "Radisys Technologies (Shenzhen) Co., Ltd.", short: "Radisys Shenzhen", country: "China", type: "Subsidiary (indirect)", incorporated: "Jul 4, 2005", regOffice: "Shenzhen, China", regNo: "Reg. No. 914403007755503909", business: "Embedded & integrated systems for computing/data-processing/network applications.", authorized: "$5,450,000 registered capital", paidUp: "$5,450,000", heldBy: "Radisys Cayman Limited", pct: 100 }),
  RUK: SUB({ name: "Radisys UK Limited", short: "Radisys UK", country: "United Kingdom", type: "Subsidiary (indirect)", incorporated: "Apr 10, 1996", regOffice: "Surrey, UK", regNo: "Reg. No. 3186250", business: "Sales agent (UK & Europe) for Radisys Corporation.", authorized: "2,000 common stock @ GBP 100 = GBP 200,000", paidUp: "1,900 @ GBP 100 = GBP 190,000", heldBy: "Radisys Corporation", pct: 100 }),
  RJGR: SUB({ name: "Reliance Jio Global Resources, LLC", short: "RJGR LLC", country: "United States", type: "Subsidiary (indirect)", incorporated: "Jan 15, 2015 (Texas)", regOffice: "Frisco, Texas, USA", regNo: "Filing No. 802137271", business: "Manpower services to the information, telephone & wireless tech sectors.", authorized: "50,000 equity shares @ $0.002 = $100", paidUp: "50,000 @ $0.002 = $100", heldBy: "Reliance Jio Infocomm USA, Inc.", pct: 100 }),
  RJIPTE: SUB({ name: "Reliance Jio Infocomm Pte. Ltd.", short: "Jio Infocomm Pte.", country: "Singapore", type: "Subsidiary (indirect)", incorporated: "Feb 1, 2013", regOffice: "Singapore", regNo: "Reg. No. 201303361N", business: "International connectivity — bandwidth, IP transit/peering, internet exchange, voice/data roaming, dark fibre.", authorized: "129,400,000 equity shares @ $1 = $129,400,000", paidUp: "129,400,000 @ $1 = $129,400,000", heldBy: "Reliance Jio Infocomm Limited", pct: 100 }),
  RJIUK: SUB({ name: "Reliance Jio Infocomm UK Limited", short: "RJIUK", country: "United Kingdom", type: "Subsidiary (indirect)", incorporated: "Jul 30, 2013", regOffice: "London, UK", regNo: "Reg. No. 8630000", business: "Voice inbound/outbound & data services (incl. IP transit & bandwidth).", authorized: "6,000,000 equity shares @ GBP 1 = GBP 6,000,000", paidUp: "6,000,000 @ GBP 1 = GBP 6,000,000", heldBy: "Reliance Jio Infocomm Limited", pct: 100 }),
  RJIUSA: SUB({ name: "Reliance Jio Infocomm USA, Inc.", short: "RJIUI", country: "United States", type: "Subsidiary (indirect)", incorporated: "Jun 5, 2013 (Texas)", regOffice: "Frisco, Texas, USA", regNo: "Filing No. 801796384", business: "International Long Distance (ILD) execution/development + manpower for digital services.", authorized: "10,000,000,000 equity shares @ $0.01 = $100,000,000", paidUp: "3,854,766,449 @ $0.01 = $38,547,664", heldBy: "Reliance Jio Infocomm Limited", pct: 100 }),
};

const COUNTRY_GROUPS = [
  { country: "India", ids: ["RJIL", "ASPL", "ILL", "JHTL", "JML", "JSCL", "JTL", "NEWJL", "RADI", "REVE", "SAAVN", "SLL", "SSL", "TIL", "JSTL"] },
  { country: "United States", ids: ["MNI", "RCORP", "RINTL", "RJGR", "RJIUSA"] },
  { country: "Singapore", ids: ["RSGP", "RJIPTE"] },
  { country: "United Kingdom", ids: ["RUK", "RJIUK"] },
  { country: "China", ids: ["RSHA", "RSHE"] },
  { country: "Canada", ids: ["RCI"] },
  { country: "Cayman Islands", ids: ["RCAY"] },
  { country: "Ireland", ids: ["RCIL"] },
  { country: "Germany", ids: ["RG"] },
  { country: "Netherlands", ids: ["RBV"] },
  { country: "Spain", ids: ["RSPAIN"] },
  { country: "Estonia", ids: ["JEO"] },
  { country: "Turkey", ids: ["MNBTLS"] },
  { country: "UAE", ids: ["ASFL"] },
];

/* -------- Governance -------- */
const BOARD = [
  { name: "Mukesh D. Ambani", role: "Chairman & Non-Executive Director", age: 69, din: "00001695", since: 2020, other: ["Reliance Industries Limited", "Reliance Retail Ventures Limited"] },
  { name: "Akash M. Ambani", role: "Managing Director", age: 34, din: "06984194", since: 2019, other: ["Jiostar India Private Limited", "Reliance Industries Limited", "Reliance Intelligence Limited", "Reliance Jio Infocomm Limited", "Reliance Retail Ventures Limited"] },
  { name: "Manoj H. Modi", role: "Non-Executive Director", age: 68, din: "00056207", since: 2020, other: ["EIH Limited", "Reliance Retail Ventures Limited"] },
  { name: "Isha M. Ambani", role: "Non-Executive Director", age: 34, din: "06984175", since: 2019, other: ["Jio Financial Services Limited", "Reliance Industries Limited", "Reliance Jio Infocomm Limited", "Reliance Retail Ventures Limited"] },
  { name: "Anant M. Ambani", role: "Non-Executive Director", age: 31, din: "07945702", since: 2020, other: ["Neutron Enterprises Private Limited", "Reliance Industries Limited", "Reliance Retail Ventures Limited"] },
  { name: "Raminder Singh Gujral", role: "Independent Director", age: 72, din: "07175393", since: 2020, other: ["Adani Green Energy Limited", "Reliance Jio Infocomm Limited", "RSG Majestic Private Limited", "Adani Defence Systems and Technologies Limited"] },
  { name: "Dr. Shumeet Banerji", role: "Independent Director", age: 66, din: "02787784", since: 2020, other: ["Haldu Tola Private Limited", "Reliance Industries Limited", "Reliance Retail Limited", "Reliance Retail Ventures Limited", "Felix Pharmaceuticals Private Limited", "Qnity Electronics Inc"] },
  { name: "Haigreve Khaitan", role: "Independent Director", age: 55, din: "00005290", since: 2020, other: ["Dalmia Bharat Limited", "Grasim Industries Limited", "Reliance Industries Limited", "Tech Mahindra Limited"] },
  { name: "Dinesh H. Kanabar", role: "Independent Director", age: 67, din: "00003252", since: 2020, other: ["Adani Green Energy Limited", "Dhruva Advisors India Private Limited", "INOX Air Products Private Limited", "PVR Inox Limited", "Reliance Industries Limited"] },
  { name: "Zia Jaydev Mody", role: "Independent Director", age: 69, din: "00008326", since: 2026, other: ["Cambridge India Research Foundation", "Capitaland India Trust Management Pte. Ltd."] },
];

const KMP = [
  { name: "Pankaj Mohan Pawar", role: "Chief Executive Officer" },
  { name: "Mathew Oommen", role: "Group President (ex-Group CEO)" },
  { name: "Saurabh Sancheti", role: "Chief Financial Officer" },
  { name: "Savithri Parekh", role: "Company Secretary" },
  { name: "Venkataraman Ramachandran", role: "Compliance Officer" },
];

/* -------- Risk register -------- */
const RISKS = [
  { n: 1, cat: "Internal", sev: "High", title: "Spectrum/licence renewal dependency", desc: "RJIL's unified licence is up for renewal in Oct 2033; spectrum tranches expire mostly 2041–42 — regulator retains unilateral amendment rights." },
  { n: 2, cat: "Internal", sev: "Med", title: "Network/infra disruption risk", desc: "Past partial outages (Gujarat 5G/AirFiber, Kerala fibre cuts) show exposure to service-degradation and churn." },
  { n: 5, cat: "Internal", sev: "Med", title: "Heavy reliance on RIL/Reliance Retail pacts", desc: "Multiple commercial agreements with the Promoter group create dependency and related-party concentration." },
  { n: 7, cat: "Internal", sev: "High", title: "Cybersecurity & data privacy exposure", desc: "Scale of customer data across connectivity + digital services raises breach and regulatory-penalty risk." },
  { n: 8, cat: "Internal", sev: "High", title: "Elevated leverage", desc: "Significant indebtedness; ability to service debt depends on continued cash generation — core driver of this IPO's prepayment objective." },
  { n: 9, cat: "Internal", sev: "Med", title: "Dense, evolving telecom regulation", desc: "Tariff, net-neutrality, data-localisation and spectrum policy shifts can move economics quickly." },
  { n: 11, cat: "Internal", sev: "Med", title: "Capital-intensive growth model", desc: "Continued heavy capex (5G, FWA, AI/cloud) without guaranteed proportional revenue capture." },
  { n: 13, cat: "Internal", sev: "Low", title: "Vendor concentration incl. related parties", desc: "Limited pool of passive-infrastructure and network vendors, some of which are Reliance Group entities." },
  { n: 16, cat: "Internal", sev: "Med", title: "Intensifying competition", desc: "Market share, pricing and profitability pressure from Airtel, BSNL and others across connectivity + digital services." },
  { n: 17, cat: "Internal", sev: "Med", title: "Outstanding litigation", desc: "Open legal proceedings involving the Company, Subsidiaries, Promoter, Directors and KMPs." },
  { n: 28, cat: "Internal", sev: "Low", title: "Related-party transaction load", desc: "Continuing RPTs with the broader Reliance Group require ongoing governance discipline." },
  { n: 29, cat: "Internal", sev: "Low", title: "Intra-group competitive overlap", desc: "Other Reliance Group entities could compete with parts of Jio's business over time." },
  { n: 36, cat: "Internal", sev: "Med", title: "Promoter retains majority control", desc: "RIL continues to hold a controlling stake post-listing, limiting minority-shareholder influence on key decisions." },
  { n: 38, cat: "Internal", sev: "Low", title: "Net-proceeds deployment risk", desc: "No assurance the ₹275bn RJIL-debt prepayment plan delivers the anticipated leverage/NAV benefits on schedule." },
  { n: 42, cat: "External", sev: "Med", title: "Macro/political/geopolitical sensitivity", desc: "Performance tracks India's broader economic and policy environment, plus global geopolitical conditions." },
  { n: 44, cat: "External", sev: "Low", title: "Sovereign rating risk", desc: "A downgrade of India's sovereign rating could raise funding costs system-wide." },
  { n: 50, cat: "External", sev: "Med", title: "Post-listing price volatility", desc: "No pre-existing trading market for the shares — price discovery and volatility risk in early trading." },
  { n: 56, cat: "External", sev: "Low", title: "Price-band/valuation risk", desc: "Issue price is set via book-building and may not reflect post-listing trading levels." },
];
const RISK_SEV_COLOR = { High: C.red, Med: C.amber, Low: C.cyan };

/* -------- Litigation (paraphrased) -------- */
const LITIGATION_SUMMARY = [
  { party: "Company (JPL)", criminal: 0, regulatory: 0, civil: 0, note: "Nil across all disclosed categories." },
  { party: "Subsidiaries (primarily RJIL)", criminal: 2, regulatory: 4, civil: 0, note: "Mobile-tower radiation claims; billing/refund dispute; TRAI financial-disincentive orders (~₹271mn); SUC demand dispute (~₹13,891mn, RJIL won at TDSAT, DoT has appealed to Supreme Court)." },
  { party: "Directors", criminal: 1, regulatory: 0, civil: 0, note: "Limited disclosed matters; none individually material above threshold." },
  { party: "Promoter (RIL)", criminal: 2, regulatory: 1, civil: 1, note: "Historical/legacy matters; Promoter materiality threshold set at ₹42,680 million." },
  { party: "KMP / Senior Management", criminal: 0, regulatory: 0, civil: 0, note: "Nil disclosed." },
];

/* ============================== HELPERS ============================== */
function fmtMoney(millionRs, unit) {
  if (millionRs === null || millionRs === undefined) return "—";
  switch (unit) {
    case "Mn": return `₹${millionRs.toLocaleString("en-IN", { maximumFractionDigits: 0 })} Mn`;
    case "Bn": return `₹${(millionRs / 1000).toLocaleString("en-IN", { maximumFractionDigits: 1 })} Bn`;
    case "USD": return `$${(millionRs / FX_USD / 1000).toLocaleString("en-IN", { maximumFractionDigits: 2 })} Bn`;
    case "Cr":
    default: return `₹${(millionRs / 10).toLocaleString("en-IN", { maximumFractionDigits: 0 })} Cr`;
  }
}

function StatChip({ icon: Icon, label, value, sub, flag }) {
  return (
    <div style={{ background: C.panel, border: `1px solid ${flag ? C.redDim : C.line}` }} className="rounded-xl px-4 py-3 flex items-center gap-3 min-w-[180px]">
      <div style={{ background: C.panel2, color: flag ? C.red : C.amber }} className="rounded-lg p-2 shrink-0">
        <Icon size={18} />
      </div>
      <div>
        <div style={{ color: C.ash }} className="text-[11px] uppercase tracking-wider font-medium">{label}</div>
        <div style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.paper }} className="text-lg font-semibold leading-tight">{value}</div>
        {sub && <div style={{ color: C.ashDim }} className="text-[11px]">{sub}</div>}
      </div>
    </div>
  );
}

function SectionTitle({ eyebrow, title, desc }) {
  return (
    <div className="mb-6">
      <div style={{ color: C.amber, fontFamily: "'JetBrains Mono', monospace" }} className="text-xs tracking-[0.2em] uppercase mb-2">{eyebrow}</div>
      <h2 style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.paper }} className="text-2xl md:text-3xl font-semibold">{title}</h2>
      {desc && <p style={{ color: C.ash }} className="mt-2 max-w-2xl text-sm leading-relaxed">{desc}</p>}
    </div>
  );
}

function Panel({ children, className = "" }) {
  return (
    <div style={{ background: C.panel, border: `1px solid ${C.line}` }} className={`rounded-2xl p-5 ${className}`}>
      {children}
    </div>
  );
}

function Sparkline({ data, color = C.cyan, width = 72, height = 22 }) {
  const min = Math.min(...data), max = Math.max(...data);
  const range = max - min || 1;
  const pts = data.map((d, i) => {
    const x = (i / (data.length - 1)) * width;
    const y = height - ((d - min) / range) * height;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
  const up = data[data.length - 1] >= data[0];
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
      <polyline points={pts} fill="none" stroke={up ? color : C.red} strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const tooltipStyle = { background: C.panel2, border: `1px solid ${C.line}`, borderRadius: 8, color: C.paper, fontSize: 12, fontFamily: "'JetBrains Mono', monospace" };

/* ============================== SECTIONS ============================== */

function Overview({ ctx }) {
  return (
    <div>
      <PersonaBanner ctx={ctx} sectionId="overview" />
      <SectionTitle
        eyebrow="01 — Mission Brief"
        title="India's digital backbone, going public"
        desc="Jio Platforms Limited filed its DRHP on June 19, 2026 — a 100% fresh-issue IPO of up to 27 crore equity shares, with Reliance Industries retaining majority control."
      />

      <div className="flex flex-wrap gap-3 mb-8">
        <StatChip icon={Users} label="Customers (RJIL)" value="524.4 M" sub={`incl. ${COMPANY.customers5g}M on 5G`} />
        <StatChip icon={Gauge} label="ARPU" value={`₹${COMPANY.arpu.toFixed(1)}`} sub={`+${COMPANY.arpuGrowth}% YoY`} />
        <StatChip icon={Radio} label="Wireless data share" value={`~${COMPANY.wirelessDataShare}%`} sub="of India's traffic, FY26" />
        <StatChip icon={Cpu} label="Patents filed" value={COMPANY.patents.toLocaleString("en-IN")} sub="Top-20 globally, WIPO PCT 2025" />
        <StatChip icon={Banknote} label="Fresh issue size" value="27.0 Cr shares" sub="Price band not yet set" />
        <StatChip icon={Landmark} label="Promoter holding" value="66.43%" sub="Reliance Industries Ltd" />
        <StatChip icon={Scale} label="Credit rating (RJIL)" value="AAA / Stable" sub="CARE, CRISIL, India Ratings" />
        <StatChip icon={TrendingUp} label="EBITDA margin" value="51.91%" sub="FY26, up from 50.16% FY24" />
      </div>

      <div className="grid md:grid-cols-3 gap-4 mb-6">
        <Panel>
          <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-2">Corporate identity</div>
          <div className="space-y-1.5 text-sm" style={{ color: C.paper }}>
            <div className="flex justify-between"><span style={{ color: C.ash }}>CIN</span><span style={{ fontFamily: "'JetBrains Mono', monospace" }}>{COMPANY.cin}</span></div>
            <div className="flex justify-between"><span style={{ color: C.ash }}>Incorporated / launched</span><span>2019 / 2016 (RJIL)</span></div>
            <div className="flex justify-between"><span style={{ color: C.ash }}>Registered office</span><span>{COMPANY.regOffice}</span></div>
            <div className="flex justify-between"><span style={{ color: C.ash }}>Corporate office</span><span>{COMPANY.corpOffice}</span></div>
            <div className="flex justify-between"><span style={{ color: C.ash }}>Promoter</span><span>{COMPANY.promoter}</span></div>
          </div>
        </Panel>
        <Panel>
          <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-2">Workforce & innovation</div>
          <div className="space-y-1.5 text-sm" style={{ color: C.paper }}>
            <div className="flex justify-between"><span style={{ color: C.ash }}>Full-time employees</span><span>{COMPANY.employees.toLocaleString("en-IN")}</span></div>
            <div className="flex justify-between"><span style={{ color: C.ash }}>In digital products/tech</span><span>{COMPANY.digitalTeamCount.toLocaleString("en-IN")} (~{COMPANY.digitalTeamPct}%)</span></div>
            <div className="flex justify-between"><span style={{ color: C.ash }}>Patents — India / Foreign</span><span>{COMPANY.patentsIndia.toLocaleString("en-IN")} / {COMPANY.patentsForeign.toLocaleString("en-IN")}</span></div>
            <div className="flex justify-between"><span style={{ color: C.ash }}>Data use/capita FY26</span><span>{COMPANY.dataPerCapita.fy26} GB/mo</span></div>
            <div className="flex justify-between"><span style={{ color: C.ash }}>vs. FY25</span><span style={{ color: C.cyan }}>{COMPANY.dataPerCapita.fy25} GB/mo</span></div>
          </div>
        </Panel>
        <Panel>
          <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-2">Issue snapshot</div>
          <div className="space-y-1.5 text-sm" style={{ color: C.paper }}>
            <div className="flex justify-between"><span style={{ color: C.ash }}>Structure</span><span className="text-right">Fresh issue only</span></div>
            <div className="flex justify-between"><span style={{ color: C.ash }}>Shares offered</span><span>27.0 Cr</span></div>
            <div className="flex justify-between"><span style={{ color: C.ash }}>Pre-issue shares</span><span>893.9 Cr</span></div>
            <div className="flex justify-between"><span style={{ color: C.ash }}>Face value</span><span>₹10</span></div>
            <div className="flex justify-between"><span style={{ color: C.ash }}>NAV / share (FY26)</span><span>₹{ISSUE.navPerShare}</span></div>
          </div>
        </Panel>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Panel>
          <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">Workforce composition</div>
          <ResponsiveContainer width="100%" height={160}>
            <PieChart>
              <Pie data={[
                { name: "Digital products & tech", value: COMPANY.digitalTeamCount },
                { name: "Other functions", value: COMPANY.employees - COMPANY.digitalTeamCount },
              ]} dataKey="value" nameKey="name" innerRadius={45} outerRadius={68} paddingAngle={2}>
                <Cell fill={C.amber} stroke={C.panel} strokeWidth={2} />
                <Cell fill={C.panel2} stroke={C.panel} strokeWidth={2} />
              </Pie>
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => v.toLocaleString("en-IN")} />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex justify-center gap-4 text-xs mt-1">
            <span style={{ color: C.amber }}>● Digital/tech — {COMPANY.digitalTeamPct}%</span>
            <span style={{ color: C.ash }}>● Other — {100 - COMPANY.digitalTeamPct}%</span>
          </div>
        </Panel>
        <Panel>
          <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">Distribution footprint</div>
          <div className="grid grid-cols-2 gap-3">
            {[
              ["Network Towers", COMPANY.towers.toLocaleString("en-IN")],
              ["Jio Centres", COMPANY.jioCentres.toLocaleString("en-IN")],
              ["Jio Points", COMPANY.jioPoints.toLocaleString("en-IN")],
              ["MyJio MAU (FY26)", `${COMPANY.mau}M`],
            ].map(([k, v]) => (
              <div key={k} style={{ background: C.panel2 }} className="rounded-lg p-3">
                <div style={{ color: C.paper, fontFamily: "'Space Grotesk', sans-serif" }} className="text-lg font-semibold">{v}</div>
                <div style={{ color: C.ashDim }} className="text-[11px]">{k}</div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

function MarketScope({ ctx }) {
  return (
    <div>
      <PersonaBanner ctx={ctx} sectionId="market" />
      <SectionTitle
        eyebrow="02 — Does it have market scope?"
        title="Yes — layered, and most of it is still ahead of the company"
        desc="The DRHP leans on a commissioned Analysys Mason report. Core India connectivity is large but maturing; the real optionality sits in enterprise digital services, plus three nascent 'sell-the-stack-globally' plays."
      />

      <div className="grid lg:grid-cols-3 gap-4 mb-6">
        <Panel className="lg:col-span-2">
          <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">India's digital economy — the macro tailwind</div>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={[
              { year: "FY2019", val: 14 },
              { year: "FY2026", val: INDIA_MACRO.digitalEconomyFY26 },
              { year: "FY2031E", val: INDIA_MACRO.digitalEconomyFY31 },
            ]}>
              <defs>
                <linearGradient id="digEcon" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={C.amber} stopOpacity={0.5} />
                  <stop offset="100%" stopColor={C.amber} stopOpacity={0.03} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={C.line} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="year" stroke={C.ash} fontSize={12} />
              <YAxis stroke={C.ash} fontSize={12} unit="tn" />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`₹${v} tn`, "Digital economy"]} />
              <Area type="monotone" dataKey="val" stroke={C.amber} fill="url(#digEcon)" strokeWidth={2} />
            </AreaChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-3 gap-3 mt-2 text-center">
            <div><div style={{ color: C.paper, fontFamily: "'Space Grotesk', sans-serif" }} className="text-lg font-semibold">3rd</div><div style={{ color: C.ashDim }} className="text-[11px]">largest digital economy globally</div></div>
            <div><div style={{ color: C.paper, fontFamily: "'Space Grotesk', sans-serif" }} className="text-lg font-semibold">14% → 22%</div><div style={{ color: C.ashDim }} className="text-[11px]">share of India's GVA, FY26→FY31</div></div>
            <div><div style={{ color: C.paper, fontFamily: "'Space Grotesk', sans-serif" }} className="text-lg font-semibold">$6.2 tn</div><div style={{ color: C.ashDim }} className="text-[11px]">India GDP target by FY31</div></div>
          </div>
        </Panel>

        <Panel>
          <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">Enterprise digital — segment mix, FY26</div>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={ENTERPRISE_SEGMENTS} layout="vertical" margin={{ left: 10 }}>
              <CartesianGrid stroke={C.line} strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" stroke={C.ash} fontSize={11} unit="bn" />
              <YAxis type="category" dataKey="name" stroke={C.ash} fontSize={11} width={105} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`₹${v} bn`, "FY26 size"]} />
              <Bar dataKey="fy26" fill={C.cyan} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      <div className="grid lg:grid-cols-2 gap-4 mb-6">
        <Panel>
          <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">Mobile data realisation — ₹ per GB, global comparison</div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={DATA_REALISATION}>
              <CartesianGrid stroke={C.line} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="country" stroke={C.ash} fontSize={12} />
              <YAxis stroke={C.ash} fontSize={12} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`₹${v}/GB`, "Realisation"]} />
              <Bar dataKey="value" radius={[4, 4, 0, 0]}>
                {DATA_REALISATION.map((d, i) => <Cell key={i} fill={d.country === "India" ? C.amber : C.panel2} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
          <p style={{ color: C.ash }} className="text-xs mt-2 leading-relaxed">India monetises data at a fraction of US/China levels — the long-run upside case rests on this gap closing as ARPU mix shifts toward bundled digital services.</p>
        </Panel>
        <Panel>
          <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">Penetration headroom by segment</div>
          <ResponsiveContainer width="100%" height={180}>
            <BarChart data={BROADBAND_PENETRATION} layout="vertical" margin={{ left: 10 }}>
              <CartesianGrid stroke={C.line} strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" stroke={C.ash} fontSize={11} unit="%" domain={[0, 100]} />
              <YAxis type="category" dataKey="segment" stroke={C.ash} fontSize={10.5} width={140} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v}%`, "Penetration"]} />
              <Bar dataKey="value" fill={C.cyan} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
        {MARKET_SCOPE.map((m) => {
          const Icon = m.icon;
          const growthMultiple = m.fy31 ? (m.fy31 / m.fy26).toFixed(1) : null;
          return (
            <Panel key={m.id}>
              <div className="flex items-start justify-between mb-3">
                <div style={{ background: C.panel2, color: C.amber }} className="rounded-lg p-2"><Icon size={18} /></div>
                <span style={{ background: C.panel2, color: C.ash }} className="text-[10px] uppercase tracking-wider px-2 py-1 rounded-full">{m.scope}</span>
              </div>
              <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.paper }} className="font-semibold mb-1">{m.title}</h3>
              <div className="flex items-baseline gap-2 mb-1">
                <span style={{ color: C.amber, fontFamily: "'JetBrains Mono', monospace" }} className="text-xl font-semibold">{m.fy26} {m.unit}</span>
                <span style={{ color: C.ashDim }} className="text-xs">(~${m.usd26}bn)</span>
              </div>
              {m.fy31 && (
                <div className="flex items-center gap-1 text-xs mb-2" style={{ color: C.cyan }}>
                  <ArrowUpRight size={14} /> {growthMultiple}× by FY31 → {m.fy31} {m.unit} (~${m.usd31}bn)
                </div>
              )}
              <p style={{ color: C.ash }} className="text-xs leading-relaxed">{m.note}</p>
            </Panel>
          );
        })}
      </div>

      <Panel className="mt-6">
        <div className="flex items-start gap-3">
          <ShieldAlert size={18} style={{ color: C.amber }} className="shrink-0 mt-0.5" />
          <p style={{ color: C.ash }} className="text-xs leading-relaxed">
            Read with care: all of this market sizing comes from a report Jio itself commissioned and paid for (Analysys Mason, June 2026) — flagged as a named risk factor in the DRHP itself.
            The India connectivity TAM is credible and grounded in TRAI data; the three "global deep-tech" opportunities (FWA, 5G, featurephones) are option value, not booked revenue — Jio
            would be entering as a technology/platform licensor against entrenched incumbents (Nokia, Ericsson, Huawei, Samsung, ZTE).
          </p>
        </div>
      </Panel>
    </div>
  );
}

function BusinessStrategy({ ctx }) {
  return (
    <div>
      <PersonaBanner ctx={ctx} sectionId="strategy" />
      <SectionTitle
        eyebrow="03 — Business & Strategy"
        title="What the Issue Price is actually being sold on"
        desc="These are the company's own 'qualitative factors' from Basis for Issue Price — restated here as strength cards, plus the three forward growth strategies."
      />
      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4 mb-6">
        {STRENGTHS.map((s) => (
          <Panel key={s.title}>
            <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.paper }} className="font-semibold text-sm mb-2">{s.title}</h3>
            <p style={{ color: C.ash }} className="text-xs leading-relaxed">{s.body}</p>
          </Panel>
        ))}
      </div>

      <SectionTitle eyebrow="Growth strategies" title="Three forward levers" />
      <div className="grid md:grid-cols-3 gap-4 mb-6">
        {GROWTH_STRATEGIES.map((g, i) => (
          <Panel key={g.title}>
            <div style={{ color: C.amber, fontFamily: "'JetBrains Mono', monospace" }} className="text-xs mb-2">0{i + 1}</div>
            <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.paper }} className="font-semibold text-sm mb-2">{g.title}</h3>
            <p style={{ color: C.ash }} className="text-xs leading-relaxed">{g.body}</p>
          </Panel>
        ))}
      </div>

      <Panel>
        <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">Network technology firsts</div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {[
            ["2016", "First 4G VoLTE at scale in India"],
            ["2022", "First 5G Standalone-architecture network in India"],
            ["Ongoing", "Only operator globally with an owned end-to-end 5G stack"],
            ["Ongoing", "5th country worldwide with indigenous 5G capability"],
          ].map(([tag, txt]) => (
            <div key={txt} style={{ background: C.panel2 }} className="rounded-lg p-3">
              <div style={{ color: C.amber, fontFamily: "'JetBrains Mono', monospace" }} className="text-[10px] mb-1">{tag}</div>
              <div style={{ color: C.paper }}>{txt}</div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function Financials({ ctx }) {
  const { fy, fmt, unit } = ctx;
  const idx = FIN_YEARS.indexOf(fy);

  const FIN_CHART = FIN_YEARS.map((y, i) => ({
    year: y,
    revenue: +(FINANCIALS.revenue[i] / 1000).toFixed(0),
    ebitda: +(FINANCIALS.ebitda[i] / 1000).toFixed(0),
    pat: +(FINANCIALS.pat[i] / 1000).toFixed(0),
  }));

  const costRows = [
    ["Network operating expenses", FINANCIALS.networkOpex],
    ["Licence fees / spectrum charges", FINANCIALS.licenseFees],
    ["Employee benefits", FINANCIALS.employeeCost],
    ["Finance costs", FINANCIALS.financeCosts],
    ["Depreciation & amortisation", FINANCIALS.depreciation],
  ];

  const dp = DUPONT[idx];
  const peScatter = PEER_COMPARISON.filter((p) => p.pe !== null).map((p) => ({ ...p, x: p.pe, y: p.ronw, z: p.revenue / 1000 }));

  return (
    <div>
      <PersonaBanner ctx={ctx} sectionId="financials" />
      <SectionTitle
        eyebrow="04 — Financials"
        title={`Restated consolidated — viewing ${fy}`}
        desc="Use the Fiscal Year toggle in the header to re-point every stat card below. The trend charts always show all three years for context."
      />

      <div className="grid md:grid-cols-4 gap-4 mb-6">
        <StatChip icon={TrendingUp} label={`Revenue ${fy}`} value={fmt(FINANCIALS.revenue[idx])} sub={idx > 0 ? `${(((FINANCIALS.revenue[idx] / FINANCIALS.revenue[idx - 1]) - 1) * 100).toFixed(1)}% YoY` : "Base year"} />
        <StatChip icon={Gauge} label={`EBITDA margin ${fy}`} value={`${FINANCIALS.ebitdaMargin[idx]}%`} sub={`EBITDA ${fmt(FINANCIALS.ebitda[idx])}`} />
        <StatChip icon={Banknote} label={`PAT ${fy}`} value={fmt(FINANCIALS.pat[idx])} sub={`EPS diluted ₹${FINANCIALS.epsDiluted[idx]}`} />
        <StatChip icon={Scale} label={`RoNW ${fy}`} value={`${FINANCIALS.ronwOfficial[idx]}%`} sub={idx === 2 ? "Net Leverage 0.36x" : idx === 0 ? "Net Leverage 0.88x" : "Company-disclosed"} />
      </div>

      <div className="grid lg:grid-cols-2 gap-4 mb-6">
        <Panel>
          <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">Revenue → EBITDA → PAT (₹ bn)</div>
          <ResponsiveContainer width="100%" height={250}>
            <ComposedChart data={FIN_CHART}>
              <CartesianGrid stroke={C.line} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="year" stroke={C.ash} fontSize={12} />
              <YAxis stroke={C.ash} fontSize={12} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 11, color: C.ash }} />
              <Bar dataKey="revenue" name="Revenue" fill={C.panel2} radius={[4, 4, 0, 0]} />
              <Bar dataKey="ebitda" name="EBITDA" fill={C.cyanDim} radius={[4, 4, 0, 0]} />
              <Line type="monotone" dataKey="pat" name="PAT" stroke={C.amber} strokeWidth={2.5} dot={{ r: 4 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </Panel>

        <Panel>
          <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">DuPont decomposition of RoNW — {fy}</div>
          <div className="space-y-3 mt-2">
            {[
              { label: "Net margin", value: `${dp.netMargin}%`, bar: dp.netMargin },
              { label: "Asset turnover", value: `${dp.assetTurnover}×`, bar: dp.assetTurnover * 100 },
              { label: "Equity multiplier (leverage)", value: `${dp.equityMultiplier}×`, bar: dp.equityMultiplier * 10 },
            ].map((row) => (
              <div key={row.label}>
                <div className="flex justify-between text-xs mb-1">
                  <span style={{ color: C.ash }}>{row.label}</span>
                  <span style={{ color: C.paper, fontFamily: "'JetBrains Mono', monospace" }}>{row.value}</span>
                </div>
                <div style={{ background: C.panel2 }} className="h-2 rounded-full overflow-hidden">
                  <div style={{ background: C.cyan, width: `${Math.min(row.bar, 100)}%` }} className="h-full rounded-full" />
                </div>
              </div>
            ))}
            <div style={{ borderTop: `1px solid ${C.line}` }} className="pt-3 flex justify-between items-center">
              <span style={{ color: C.ash }} className="text-xs">Net margin × Asset turnover × Leverage</span>
              <span style={{ color: C.amber, fontFamily: "'JetBrains Mono', monospace" }} className="text-sm font-semibold">≈ {dp.computedRoe}%</span>
            </div>
            <div className="flex justify-between items-center">
              <span style={{ color: C.ash }} className="text-xs">Company-disclosed RoNW</span>
              <span style={{ color: C.paper, fontFamily: "'JetBrains Mono', monospace" }} className="text-sm font-semibold">{dp.officialRonw}%</span>
            </div>
            <p style={{ color: C.ashDim }} className="text-[10px] leading-relaxed">Illustrative decomposition using consolidated Total Assets/Equity. The official RoNW uses a narrower Net Worth definition (excludes NCI/OCI, averaged) — small gap is expected.</p>
          </div>
        </Panel>
      </div>

      <div className="grid lg:grid-cols-2 gap-4 mb-6">
        <Panel>
          <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">Peer P/E benchmarking — listed digital-connectivity peers</div>
          <ResponsiveContainer width="100%" height={220}>
            <ScatterChart margin={{ top: 10, right: 20, bottom: 10, left: 0 }}>
              <CartesianGrid stroke={C.line} strokeDasharray="3 3" />
              <XAxis type="number" dataKey="x" name="P/E" stroke={C.ash} fontSize={11} unit="×" domain={[0, 48]} />
              <YAxis type="number" dataKey="y" name="RoNW" stroke={C.ash} fontSize={11} unit="%" domain={[0, 24]} />
              <ZAxis type="number" dataKey="z" range={[80, 400]} />
              <Tooltip contentStyle={tooltipStyle} cursor={{ stroke: C.line }} formatter={(v, n) => [n === "x" ? `${v}×` : n === "y" ? `${v}%` : `₹${v}bn rev.`, n === "x" ? "P/E" : n === "y" ? "RoNW" : "Revenue"]} />
              <Scatter data={peScatter} fill={C.cyan}>
                {peScatter.map((p, i) => <Cell key={i} fill={p.isJPL ? C.amber : C.cyan} />)}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap gap-3 text-xs mt-1">
            <span style={{ color: C.cyan }}>● Bharti Airtel — P/E 42.27×, RoNW 20.32%</span>
            <span style={{ color: C.cyan }}>● Vodafone Idea — P/E 4.65×, RoNW n.m.</span>
          </div>
          <p style={{ color: C.ash }} className="text-xs mt-2 leading-relaxed">
            JPL's own RoNW (9.42%, FY26) sits between the two peers but below Airtel. Its P/E is undetermined — Floor/Cap Price are blank [●] in the DRHP pending book-building. Applying the peer P/E range (4.65×–42.27×) to JPL's FY26 diluted EPS of ₹33.59 implies anywhere from ₹156 to ₹1,420/share — illustrative only, not a price target.
          </p>
        </Panel>

        <Panel>
          <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">Cost structure, {unit === "Cr" ? "₹ Cr" : unit === "USD" ? "$ Bn" : unit === "Bn" ? "₹ Bn" : "₹ Mn"} — with 3-yr trend</div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr style={{ borderBottom: `1px solid ${C.line}` }}>
                  <th className="text-left py-2 font-normal" style={{ color: C.ash }}>Line item</th>
                  <th className="text-right py-2 font-normal" style={{ color: C.ash }}>{fy}</th>
                  <th className="text-right py-2 font-normal" style={{ color: C.ash }}>Trend</th>
                </tr>
              </thead>
              <tbody>
                {costRows.map(([label, arr]) => (
                  <tr key={label} style={{ borderBottom: `1px solid ${C.line}` }}>
                    <td className="py-2.5 text-xs" style={{ color: C.paper }}>{label}</td>
                    <td className="py-2.5 text-right text-xs" style={{ color: C.paper, fontFamily: "'JetBrains Mono', monospace" }}>{fmt(arr[idx])}</td>
                    <td className="py-2.5"><div className="flex justify-end"><Sparkline data={arr} /></div></td>
                  </tr>
                ))}
                <tr>
                  <td className="py-2.5 text-xs" style={{ color: C.paper }}>Cash & bank balances</td>
                  <td className="py-2.5 text-right text-xs" style={{ color: C.cyan, fontFamily: "'JetBrains Mono', monospace" }}>{fmt(FINANCIALS.cashAndBank[idx])}</td>
                  <td className="py-2.5"><div className="flex justify-end"><Sparkline data={FINANCIALS.cashAndBank} color={C.cyan} /></div></td>
                </tr>
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <Panel>
        <div className="flex items-center gap-2 mb-2">
          <Banknote size={16} style={{ color: C.amber }} />
          <span style={{ color: C.paper }} className="text-sm font-medium">Dividend policy</span>
        </div>
        <p style={{ color: C.ash }} className="text-xs leading-relaxed">No dividends declared or paid on equity shares in FY24, FY25, FY26, or the stub period to date — full reinvestment mode. Future dividends, if any, are at the Board's discretion under the policy adopted April 24, 2026.</p>
      </Panel>
    </div>
  );
}

function NetworkSpectrum({ ctx }) {
  const capexTrend = FIN_YEARS.map((y, i) => ({ year: y, capexPctRev: +((FINANCIALS.capex[i] / FINANCIALS.revenue[i]) * 100).toFixed(1), networkOpexPctRev: +((FINANCIALS.networkOpex[i] / FINANCIALS.revenue[i]) * 100).toFixed(1) }));
  return (
    <div>
      <PersonaBanner ctx={ctx} sectionId="network" />
      <SectionTitle
        eyebrow="05 — Network & Spectrum"
        title="The physical asset base behind the platform"
        desc="Spectrum depth, tower footprint, and operating efficiency — the regulated, capital-intensive layer underneath every digital service."
      />
      <div className="grid lg:grid-cols-3 gap-4 mb-6">
        <Panel className="lg:col-span-1 flex flex-col justify-center items-center text-center">
          <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-2">Total spectrum holding</div>
          <div style={{ color: C.amber, fontFamily: "'Space Grotesk', sans-serif" }} className="text-4xl font-bold">{SPECTRUM.totalMHz.toLocaleString("en-IN")}</div>
          <div style={{ color: C.ashDim }} className="text-xs mb-3">MHz, as of Mar 31, 2026</div>
          <div style={{ color: C.cyan, fontFamily: "'Space Grotesk', sans-serif" }} className="text-2xl font-semibold">{SPECTRUM.avgLifeYears} yrs</div>
          <div style={{ color: C.ashDim }} className="text-xs">average remaining licence life</div>
        </Panel>
        <Panel className="lg:col-span-2">
          <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">Band coverage — the only Indian operator with all three</div>
          <div className="grid sm:grid-cols-3 gap-3">
            {SPECTRUM.bands.map((b) => (
              <div key={b.band} style={{ background: C.panel2 }} className="rounded-lg p-3">
                <div style={{ color: C.amber, fontFamily: "'JetBrains Mono', monospace" }} className="text-xs font-semibold mb-1">{b.band}</div>
                <div style={{ color: C.ash }} className="text-[11px] leading-relaxed">{b.use}</div>
              </div>
            ))}
          </div>
          <p style={{ color: C.ash }} className="text-xs mt-3 leading-relaxed">{SPECTRUM.note}</p>
        </Panel>
      </div>

      <div className="grid lg:grid-cols-2 gap-4 mb-6">
        <Panel>
          <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">Capex & network-opex intensity (% of revenue)</div>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={capexTrend}>
              <CartesianGrid stroke={C.line} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="year" stroke={C.ash} fontSize={12} />
              <YAxis stroke={C.ash} fontSize={12} unit="%" />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend wrapperStyle={{ fontSize: 11, color: C.ash }} />
              <Line type="monotone" dataKey="capexPctRev" name="Capex/Revenue" stroke={C.amber} strokeWidth={2.5} dot={{ r: 4 }} />
              <Line type="monotone" dataKey="networkOpexPctRev" name="Network opex/Revenue" stroke={C.cyan} strokeWidth={2.5} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
          <p style={{ color: C.ash }} className="text-xs mt-2">Capex intensity falling sharply (34.5% → 23.3% of revenue FY25→FY26) as the 5G build-out cycle matures — a key reason free cash flow is inflecting.</p>
        </Panel>
        <Panel>
          <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">Network footprint</div>
          <div className="space-y-3">
            {[
              ["Network Towers (pan-India)", COMPANY.towers.toLocaleString("en-IN"), `${COMPANY.towersOwnedBySDIL.toLocaleString("en-IN")} owned by Summit Digitel (SDIL)`],
              ["Wireless broadband population coverage", ">99%", "as of Mar 31, 2026"],
              ["Fixed broadband pin-code coverage", "~98%", "as of Mar 31, 2026"],
              ["Fixed broadband customers", `${COMPANY.fixedBroadbandCustomers}M`, `${COMPANY.fixedBroadbandShareOfAdds}% share of net FY26 adds`],
            ].map(([k, v, sub]) => (
              <div key={k} className="flex justify-between items-center" style={{ borderBottom: `1px solid ${C.line}`, paddingBottom: 8 }}>
                <span style={{ color: C.ash }} className="text-xs">{k}</span>
                <div className="text-right">
                  <div style={{ color: C.paper, fontFamily: "'JetBrains Mono', monospace" }} className="text-sm">{v}</div>
                  <div style={{ color: C.ashDim }} className="text-[10px]">{sub}</div>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

function CapTable({ ctx }) {
  return (
    <div>
      <PersonaBanner ctx={ctx} sectionId="captable" />
      <SectionTitle
        eyebrow="06 — Cap Table"
        title="Big Tech and sovereign capital, sitting beside RIL"
        desc="105 shareholders pre-issue. The top 10 holders — Promoter plus nine global strategics/funds — already control 97.3% of the company. Fresh issue dilutes everyone proportionally, ~2.93%."
      />

      <div className="grid lg:grid-cols-2 gap-4 mb-6">
        <Panel className="flex flex-col items-center">
          <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-2 self-start">Pre-Issue (893.9 Cr shares)</div>
          <ResponsiveContainer width="100%" height={230}>
            <PieChart>
              <Pie data={CAP_PIE_PRE} dataKey="value" nameKey="name" innerRadius={58} outerRadius={92} paddingAngle={2}>
                {CAP_PIE_PRE.map((entry, i) => <Cell key={i} fill={entry.color} stroke={C.panel} strokeWidth={2} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} formatter={(v, n) => [`${v}%`, n]} />
            </PieChart>
          </ResponsiveContainer>
        </Panel>
        <Panel className="flex flex-col items-center">
          <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-2 self-start">Post-Issue (920.9 Cr shares, illustrative)</div>
          <ResponsiveContainer width="100%" height={230}>
            <PieChart>
              <Pie data={CAP_PIE_POST} dataKey="value" nameKey="name" innerRadius={58} outerRadius={92} paddingAngle={2}>
                {CAP_PIE_POST.map((entry, i) => <Cell key={i} fill={entry.color} stroke={C.panel} strokeWidth={2} />)}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} formatter={(v, n) => [`${v}%`, n]} />
            </PieChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      <Panel className="mb-6">
        <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">Dilution flow — every existing holder, before → after</div>
        <div className="space-y-2.5">
          {CAP_PIE_PRE.map((row, i) => {
            const post = CAP_PIE_POST[i].value;
            return (
              <div key={row.name} className="flex items-center gap-3 text-xs">
                <span style={{ color: C.ash, width: 220 }} className="shrink-0">{row.name}</span>
                <span style={{ color: C.paper, fontFamily: "'JetBrains Mono', monospace", width: 50 }} className="text-right shrink-0">{row.value}%</span>
                <ChevronRight size={12} style={{ color: C.ashDim }} className="shrink-0" />
                <span style={{ color: C.cyan, fontFamily: "'JetBrains Mono', monospace", width: 50 }} className="text-right shrink-0">{post}%</span>
                <div style={{ background: C.panel2 }} className="flex-1 h-1.5 rounded-full overflow-hidden">
                  <div style={{ background: row.color, width: `${(post / 66.43) * 100}%` }} className="h-full rounded-full" />
                </div>
              </div>
            );
          })}
          <div className="flex items-center gap-3 text-xs pt-1" style={{ borderTop: `1px solid ${C.line}` }}>
            <span style={{ color: C.violet, width: 220 }} className="shrink-0 font-medium">New IPO investors (fresh issue)</span>
            <span style={{ color: C.ashDim, width: 50 }} className="text-right shrink-0">—</span>
            <ChevronRight size={12} style={{ color: C.ashDim }} className="shrink-0" />
            <span style={{ color: C.violet, fontFamily: "'JetBrains Mono', monospace", width: 50 }} className="text-right shrink-0">{newPublicPctPost}%</span>
          </div>
        </div>
      </Panel>

      <Panel>
        <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">Top shareholders, pre-issue</div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: `1px solid ${C.line}` }}>
                <th className="text-left py-2 font-normal" style={{ color: C.ash }}>Holder</th>
                <th className="text-left py-2 font-normal" style={{ color: C.ash }}>Affiliation</th>
                <th className="text-right py-2 font-normal" style={{ color: C.ash }}>%</th>
              </tr>
            </thead>
            <tbody>
              <tr style={{ borderBottom: `1px solid ${C.line}`, background: "rgba(255,157,69,0.07)" }}>
                <td className="py-2 font-medium" style={{ color: C.amber }}>{CAP_TABLE.promoter.name}</td>
                <td className="py-2" style={{ color: C.ash }}>Promoter</td>
                <td className="py-2 text-right" style={{ color: C.amber, fontFamily: "'JetBrains Mono', monospace" }}>{CAP_TABLE.promoter.pct}</td>
              </tr>
              {CAP_TABLE.marquee.map((m) => (
                <tr key={m.name} style={{ borderBottom: `1px solid ${C.line}` }}>
                  <td className="py-2" style={{ color: C.paper }}>{m.name}</td>
                  <td className="py-2" style={{ color: C.ash }}>{m.group}</td>
                  <td className="py-2 text-right" style={{ color: C.paper, fontFamily: "'JetBrains Mono', monospace" }}>{m.pct}</td>
                </tr>
              ))}
              <tr>
                <td className="py-2 italic" style={{ color: C.ashDim }}>Other public (95 holders)</td>
                <td className="py-2" style={{ color: C.ashDim }}>—</td>
                <td className="py-2 text-right italic" style={{ color: C.ashDim, fontFamily: "'JetBrains Mono', monospace" }}>{CAP_TABLE.otherPublicPct}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Panel>
    </div>
  );
}

/* -------- Subsidiaries: country-wise network graph -------- */
function Subsidiaries({ ctx }) {
  const [selected, setSelected] = useState(null);
  const [simDone, setSimDone] = useState(false);
  const nodesRef = useRef([]);
  const linksRef = useRef([]);

  useEffect(() => {
    // Build node list
    const rawNodes = [
      { id: "JPL", type: "root", label: "JPL", subLabel: "Jio Platforms", fx: 620, fy: 400 },
      ...COUNTRY_GROUPS.map(g => ({
        id: `hub_${g.country}`,
        type: "hub",
        label: g.country,
        count: g.ids.length,
      })),
      ...COUNTRY_GROUPS.flatMap(g =>
        g.ids.map(id => ({
          id,
          type: "sub",
          label: SUBSIDIARY_DETAIL[id]?.short || id,
          country: g.country,
        }))
      ),
    ];

    // Build link list (source/target as IDs — d3 resolves to objects)
    const rawLinks = [
      ...COUNTRY_GROUPS.map(g => ({ source: "JPL", target: `hub_${g.country}`, tier: 1 })),
      ...COUNTRY_GROUPS.flatMap(g =>
        g.ids.map(id => ({ source: `hub_${g.country}`, target: id, tier: 2 }))
      ),
    ];

    const simulation = forceSimulation(rawNodes)
      .force("link", forceLink(rawLinks).id(d => d.id)
        .distance(d => d.tier === 1 ? 160 : 88)
        .strength(d => d.tier === 1 ? 1 : 0.9))
      .force("charge", forceManyBody()
        .strength(d => d.type === "root" ? -1200 : d.type === "hub" ? -400 : -160))
      .force("center", forceCenter(620, 400))
      .force("collide", forceCollide()
        .radius(d => d.type === "root" ? 60 : d.type === "hub" ? 42 : 36)
        .strength(0.9))
      .stop();

    // Run synchronously for a stable layout
    for (let i = 0; i < 600; i++) simulation.tick();

    nodesRef.current = rawNodes.map(n => ({ ...n }));
    linksRef.current = rawLinks.map(l => ({ ...l }));
    setSimDone(true);
  }, []);

  const sel = selected ? SUBSIDIARY_DETAIL[selected] : null;

  // Compute dynamic viewBox from node positions
  const { vb, displayNodes, displayLinks } = useMemo(() => {
    if (!simDone || nodesRef.current.length === 0) return { vb: "0 0 1200 800", displayNodes: [], displayLinks: [] };
    const ns = nodesRef.current;
    const ls = linksRef.current;
    const xs = ns.map(n => n.x);
    const ys = ns.map(n => n.y);
    const pad = 72;
    const minX = Math.min(...xs) - pad;
    const minY = Math.min(...ys) - pad;
    const w = Math.max(...xs) - minX + pad;
    const h = Math.max(...ys) - minY + pad;
    return {
      vb: `${minX} ${minY} ${w} ${h}`,
      displayNodes: ns,
      displayLinks: ls,
    };
  }, [simDone]);

  const getNodeColor = (n) => {
    if (n.type === "root") return C.amber;
    if (n.type === "hub") return C.panel2;
    const det = SUBSIDIARY_DETAIL[n.id];
    if (!det) return C.ash;
    if (det.type === "Material Subsidiary") return C.amber;
    if (det.type === "Joint Venture") return C.violet;
    if (det.type?.includes("Dormant")) return C.ashDim;
    if (det.type?.includes("Holding")) return "#475569";
    return C.cyan;
  };

  const getNodeR = (n) => {
    if (n.type === "root") return 36;
    if (n.type === "hub") return 20;
    const det = SUBSIDIARY_DETAIL[n.id];
    if (det?.type === "Material Subsidiary") return 14;
    if (det?.type === "Joint Venture") return 12;
    return 10;
  };

  const typeColor = (type) => {
    if (type === "Material Subsidiary") return C.amber;
    if (type === "Joint Venture") return C.violet;
    if (type?.includes("Dormant")) return C.ashDim;
    if (type?.includes("Holding")) return "#475569";
    return C.cyan;
  };

  return (
    <div>
      <PersonaBanner ctx={ctx} sectionId="subsidiaries" />
      <SectionTitle
        eyebrow="07 — Corporate Structure"
        title="35 entities across 14 countries"
        desc="Force-directed graph — nodes repel each other and links act as springs, giving each entity its own space. Click any node for full corporate & capital details."
      />

      <div className="flex flex-col xl:flex-row gap-4">
        {/* GRAPH */}
        <div style={{ background: C.panel, border: `1px solid ${C.line}` }} className="rounded-2xl overflow-hidden flex-1 min-w-0">
          {!simDone ? (
            <div className="flex items-center justify-center" style={{ height: 520 }}>
              <div style={{ color: C.ash }} className="text-sm">Calculating layout…</div>
            </div>
          ) : (
            <svg
              viewBox={vb}
              className="w-full"
              style={{ height: 520, display: "block" }}
            >
              {/* LINKS */}
              {displayLinks.map((l, i) => {
                const sx = l.source?.x ?? 0, sy = l.source?.y ?? 0;
                const tx = l.target?.x ?? 0, ty = l.target?.y ?? 0;
                return (
                  <line
                    key={i}
                    x1={sx} y1={sy} x2={tx} y2={ty}
                    stroke={C.line}
                    strokeWidth={l.tier === 1 ? 1.4 : 0.8}
                    opacity={l.tier === 1 ? 0.9 : 0.6}
                  />
                );
              })}

              {/* COUNTRY HUBS */}
              {displayNodes.filter(n => n.type === "hub").map(n => (
                <g key={n.id}>
                  <circle
                    cx={n.x} cy={n.y} r={20}
                    fill={C.panel2} stroke={C.cyanDim} strokeWidth={1.5}
                  />
                  <text x={n.x} y={n.y + 4} textAnchor="middle" fill={C.cyan}
                    fontSize={9} fontFamily="'JetBrains Mono', monospace" fontWeight="600">{n.count}</text>
                  <text x={n.x} y={n.y - 27} textAnchor="middle" fill={C.ash}
                    fontSize={9} fontFamily="Inter, sans-serif">{n.label}</text>
                </g>
              ))}

              {/* SUBSIDIARY NODES */}
              {displayNodes.filter(n => n.type === "sub").map(n => {
                const isSel = selected === n.id;
                const det = SUBSIDIARY_DETAIL[n.id];
                const r = getNodeR(n);
                const fill = isSel ? C.paper : getNodeColor(n);
                const strokeClr = isSel ? C.amber : "rgba(0,0,0,0.4)";
                return (
                  <g
                    key={n.id}
                    style={{ cursor: "pointer" }}
                    onClick={() => setSelected(isSel ? null : n.id)}
                  >
                    {isSel && (
                      <circle cx={n.x} cy={n.y} r={r + 7}
                        fill="none" stroke={C.amber} strokeWidth={1.5} opacity={0.5} strokeDasharray="3 2" />
                    )}
                    <circle
                      cx={n.x} cy={n.y}
                      r={isSel ? r + 2 : r}
                      fill={fill}
                      stroke={strokeClr}
                      strokeWidth={isSel ? 2 : 1}
                    />
                    <text
                      x={n.x}
                      y={n.y + r + 11}
                      textAnchor="middle"
                      fill={isSel ? C.amber : C.ash}
                      fontSize={isSel ? 8.5 : 7.5}
                      fontFamily="Inter, sans-serif"
                      fontWeight={isSel ? "600" : "400"}
                    >
                      {n.label}
                    </text>
                  </g>
                );
              })}

              {/* JPL ROOT — rendered last so it's always on top */}
              {displayNodes.filter(n => n.type === "root").map(n => (
                <g key={n.id}>
                  <circle cx={n.x} cy={n.y} r={36} fill={C.panel2} stroke={C.amber} strokeWidth={2.5} />
                  <text x={n.x} y={n.y - 3} textAnchor="middle" fill={C.paper}
                    fontSize={14} fontFamily="'Space Grotesk', sans-serif" fontWeight="700">JPL</text>
                  <text x={n.x} y={n.y + 12} textAnchor="middle" fill={C.ashDim}
                    fontSize={7.5} fontFamily="'JetBrains Mono', monospace">Jio Platforms</text>
                </g>
              ))}
            </svg>
          )}

          {/* LEGEND */}
          <div style={{ borderTop: `1px solid ${C.line}` }} className="flex flex-wrap gap-x-4 gap-y-1 px-4 py-2.5 text-[11px]">
            <span style={{ color: C.amber }}>● Material Subsidiary (RJIL)</span>
            <span style={{ color: C.violet }}>● Joint Venture</span>
            <span style={{ color: C.cyan }}>● Active Subsidiary</span>
            <span style={{ color: "#475569" }}>● Holding / Dormant</span>
            <span style={{ color: C.ash }}>· Click any node for details</span>
          </div>
        </div>

        {/* INFO PANEL */}
        <div style={{ background: C.panel, border: `1px solid ${C.line}` }}
          className="rounded-2xl p-5 xl:w-80 shrink-0">
          {!sel ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <Network size={32} style={{ color: C.ashDim }} className="mb-3" />
              <p style={{ color: C.ash }} className="text-sm leading-relaxed">
                Click any node in the graph to see full corporate information, capital structure, and ownership chain.
              </p>
              <div className="mt-4 space-y-1.5 text-left w-full">
                <div style={{ color: C.ashDim }} className="text-[10px] uppercase tracking-wider mb-2">Quick stats</div>
                {[
                  ["Indian entities", "15 (14 subs + 1 JV)"],
                  ["Foreign entities", "20 across 13 countries"],
                  ["Material Subsidiary", "RJIL (licensed telco)"],
                  ["Directly held by JPL", "RJIL, Radisys Corp, Jio Estonia OÜ + 14 more"],
                ].map(([k, v]) => (
                  <div key={k} style={{ borderBottom: `1px solid ${C.line}` }} className="flex justify-between pb-1.5 text-xs">
                    <span style={{ color: C.ash }}>{k}</span>
                    <span style={{ color: C.paper }} className="text-right ml-2">{v}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="overflow-y-auto" style={{ maxHeight: 500 }}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex-1 min-w-0 pr-2">
                  <div style={{ color: C.ashDim }} className="text-[10px] uppercase tracking-wider flex items-center gap-1 mb-0.5">
                    <MapPin size={10} />{sel.country}
                  </div>
                  <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.paper }}
                    className="font-semibold text-sm leading-snug">{sel.name}</h3>
                </div>
                <button onClick={() => setSelected(null)} style={{ color: C.ashDim }} className="shrink-0 mt-0.5">
                  <X size={15} />
                </button>
              </div>

              <span style={{ background: C.panel2, color: typeColor(sel.type), border: `1px solid color-mix(in srgb, ${typeColor(sel.type)} 35%, transparent)` }}
                className="text-[10px] uppercase tracking-wide px-2 py-1 rounded-full inline-block mb-4">
                {sel.type}
              </span>

              <div className="space-y-3 text-xs">
                {[
                  ["Incorporated", sel.incorporated],
                  ["Registered office", sel.regOffice],
                  ["Registration no.", sel.regNo],
                ].map(([k, v]) => (
                  <div key={k}>
                    <div style={{ color: C.ash }} className="text-[10px] uppercase tracking-wider mb-0.5">{k}</div>
                    <div style={{ color: C.paper, fontFamily: k === "Registration no." ? "'JetBrains Mono', monospace" : "Inter, sans-serif" }}
                      className="leading-relaxed">{v}</div>
                  </div>
                ))}

                <div style={{ background: C.panel2, borderLeft: `3px solid ${C.cyan}` }} className="rounded p-2.5">
                  <div style={{ color: C.ash }} className="text-[10px] uppercase tracking-wider mb-1">Business</div>
                  <div style={{ color: C.paper }} className="leading-relaxed">{sel.business}</div>
                </div>

                <div style={{ borderTop: `1px solid ${C.line}` }} className="pt-3 space-y-2.5">
                  <div>
                    <div style={{ color: C.ash }} className="text-[10px] uppercase tracking-wider mb-0.5">Authorised capital</div>
                    <div style={{ color: C.paper, fontFamily: "'JetBrains Mono', monospace" }} className="text-[11px] leading-relaxed">{sel.authorized}</div>
                  </div>
                  <div>
                    <div style={{ color: C.ash }} className="text-[10px] uppercase tracking-wider mb-0.5">Paid-up capital</div>
                    <div style={{ color: C.paper, fontFamily: "'JetBrains Mono', monospace" }} className="text-[11px] leading-relaxed">{sel.paidUp}</div>
                  </div>
                </div>

                <div style={{ borderTop: `1px solid ${C.line}`, background: "rgba(255,157,69,0.07)", borderRadius: 8 }} className="pt-3 p-3 mt-1">
                  <div style={{ color: C.ash }} className="text-[10px] uppercase tracking-wider mb-1">Ownership</div>
                  <div style={{ color: C.amber }} className="font-semibold leading-snug">{sel.heldBy}</div>
                  <div style={{ color: C.amber }} className="text-lg font-bold mt-0.5">{sel.pct}%</div>
                  {sel.note && <div style={{ color: C.ashDim }} className="text-[11px] mt-1.5 leading-relaxed">{sel.note}</div>}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* -------- Governance: board cards + interlocking directorates -------- */
function Governance({ ctx }) {
  const [activeDirector, setActiveDirector] = useState(null);

  const companyMap = useMemo(() => {
    const m = {};
    BOARD.forEach((b) => b.other.forEach((c) => { m[c] = (m[c] || []).concat(b.name); }));
    return m;
  }, []);
  const interlocks = Object.entries(companyMap).filter(([, dirs]) => dirs.length >= 2).sort((a, b) => b[1].length - a[1].length);

  return (
    <div>
      <PersonaBanner ctx={ctx} sectionId="governance" />
      <SectionTitle
        eyebrow="08 — Governance"
        title="A 10-member board, tightly held by the Ambani family + RIL"
        desc="1 Managing Director, 4 Non-Executive Non-Independent Directors (incl. Chairman), 5 Independent Directors. Click a director to see every other board they sit on."
      />

      <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-3 mb-6">
        {BOARD.map((b) => (
          <Panel key={b.din}>
            <button onClick={() => setActiveDirector(activeDirector === b.name ? null : b.name)} className="w-full text-left">
              <div className="flex items-start justify-between">
                <div>
                  <div style={{ color: C.paper, fontFamily: "'Space Grotesk', sans-serif" }} className="font-semibold text-sm">{b.name}</div>
                  <div style={{ color: b.role.includes("Independent") ? C.cyan : C.amber }} className="text-xs mt-0.5">{b.role}</div>
                </div>
                <div style={{ color: C.ashDim, fontFamily: "'JetBrains Mono', monospace" }} className="text-xs">{b.age}y</div>
              </div>
              <div style={{ color: C.ashDim, fontFamily: "'JetBrains Mono', monospace" }} className="text-[10px] mt-2">DIN {b.din} · since {b.since} · {b.other.length} other board{b.other.length !== 1 ? "s" : ""}</div>
            </button>
            {activeDirector === b.name && (
              <div style={{ borderTop: `1px solid ${C.line}` }} className="mt-3 pt-3 space-y-1">
                {b.other.map((c) => (
                  <div key={c} className="flex items-center gap-1.5 text-[11px]">
                    <CircleDot size={10} style={{ color: companyMap[c].length >= 2 ? C.red : C.ashDim }} />
                    <span style={{ color: companyMap[c].length >= 2 ? C.paper : C.ash }}>{c}</span>
                    {companyMap[c].length >= 2 && <span style={{ color: C.red }} className="text-[9px]">·interlock</span>}
                  </div>
                ))}
              </div>
            )}
          </Panel>
        ))}
      </div>

      <Panel className="mb-6">
        <div className="flex items-center gap-2 mb-3">
          <AlertTriangle size={16} style={{ color: C.red }} />
          <span style={{ color: C.paper }} className="text-sm font-medium">Interlocking directorates — companies sharing 2+ JPL board members</span>
        </div>
        <div className="grid sm:grid-cols-2 gap-2">
          {interlocks.map(([company, dirs]) => (
            <div key={company} style={{ background: C.panel2 }} className="rounded-lg p-3 flex items-center justify-between">
              <span style={{ color: C.paper }} className="text-xs">{company}</span>
              <span style={{ color: C.red, fontFamily: "'JetBrains Mono', monospace" }} className="text-xs font-semibold">{dirs.length}×</span>
            </div>
          ))}
        </div>
        <p style={{ color: C.ashDim }} className="text-[11px] mt-3 leading-relaxed">Reliance Industries and Reliance Retail Ventures interlocks are expected (common promoter group). The Adani Green Energy Limited overlap (Raminder Singh Gujral + Dinesh Kanabar) sits outside the Reliance group and is the one cross-conglomerate interlock on this board.</p>
      </Panel>

      <Panel>
        <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">Key Managerial Personnel</div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {KMP.map((k) => (
            <div key={k.name} className="text-sm" style={{ borderBottom: `1px solid ${C.line}`, paddingBottom: 8 }}>
              <div style={{ color: C.paper }}>{k.name}</div>
              <div style={{ color: C.ash }} className="text-xs">{k.role}</div>
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}

function RiskRegister({ ctx }) {
  const [filter, setFilter] = useState("All");
  const filtered = useMemo(() => filter === "All" ? RISKS : RISKS.filter((r) => r.cat === filter), [filter]);

  const matrix = useMemo(() => {
    const cells = {};
    ["Internal", "External"].forEach((cat) => ["High", "Med", "Low"].forEach((sev) => { cells[`${cat}-${sev}`] = 0; }));
    RISKS.forEach((r) => { cells[`${r.cat}-${r.sev}`]++; });
    return cells;
  }, []);

  return (
    <div>
      <PersonaBanner ctx={ctx} sectionId="risk" />
      <SectionTitle
        eyebrow="09 — Risk Register"
        title="58+ disclosed risk factors, distilled"
        desc="Ranked by the company's own materiality ordering. The matrix below is our own consolidation by category/severity, not a numeric score the company assigns."
      />

      <Panel className="mb-6">
        <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">Risk concentration matrix (illustrative)</div>
        <div className="grid grid-cols-[80px_repeat(3,1fr)] gap-2 max-w-lg">
          <div />
          {["High", "Med", "Low"].map((s) => <div key={s} style={{ color: C.ashDim }} className="text-[10px] text-center uppercase">{s}</div>)}
          {["Internal", "External"].map((cat) => (
            <React.Fragment key={cat}>
              <div style={{ color: C.ash }} className="text-xs flex items-center">{cat}</div>
              {["High", "Med", "Low"].map((sev) => {
                const count = matrix[`${cat}-${sev}`];
                const size = 24 + count * 8;
                return (
                  <div key={sev} className="flex items-center justify-center" style={{ height: 56 }}>
                    {count > 0 && <div style={{ width: size, height: size, background: RISK_SEV_COLOR[sev], opacity: 0.85, color: C.ink }} className="rounded-full flex items-center justify-center text-xs font-bold">{count}</div>}
                  </div>
                );
              })}
            </React.Fragment>
          ))}
        </div>
      </Panel>

      <div className="flex gap-2 mb-4">
        {["All", "Internal", "External"].map((f) => (
          <button
            key={f} onClick={() => setFilter(f)}
            style={{ background: filter === f ? C.amber : C.panel, color: filter === f ? C.ink : C.ash, border: `1px solid ${filter === f ? C.amber : C.line}` }}
            className="px-4 py-2 rounded-full text-xs font-medium transition-colors"
          >{f}</button>
        ))}
      </div>
      <div className="space-y-2">
        {filtered.map((r) => (
          <Panel key={r.n} className="py-3!">
            <div className="flex items-start gap-3">
              <div style={{ color: C.ashDim, fontFamily: "'JetBrains Mono', monospace" }} className="text-xs w-7 shrink-0 pt-0.5">#{r.n}</div>
              <div style={{ background: RISK_SEV_COLOR[r.sev], color: C.ink }} className="text-[10px] font-semibold uppercase tracking-wide rounded px-1.5 py-0.5 shrink-0 mt-0.5">{r.sev}</div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span style={{ color: C.paper }} className="text-sm font-medium">{r.title}</span>
                  <span style={{ color: r.cat === "Internal" ? C.cyan : C.amber, border: `1px solid ${r.cat === "Internal" ? C.cyanDim : C.amberDim}` }} className="text-[10px] uppercase tracking-wide px-1.5 py-0.5 rounded-full">{r.cat}</span>
                </div>
                <p style={{ color: C.ash }} className="text-xs mt-1 leading-relaxed">{r.desc}</p>
              </div>
            </div>
          </Panel>
        ))}
      </div>
    </div>
  );
}

function LegalCompliance({ ctx }) {
  const { fmt } = ctx;
  const cashFY26 = FINANCIALS.cashAndBank[2];
  const litigationPct = (RPT_SUMMARY.contingentLiabilities / cashFY26) * 100;
  return (
    <div>
      <PersonaBanner ctx={ctx} sectionId="legal" />
      <SectionTitle
        eyebrow="10 — Legal & Compliance"
        title="Litigation, related parties, and credit standing"
        desc="The compliance layer — what's outstanding, what it's worth against cash on hand, and how independent rating agencies view RJIL's credit."
      />

      <Panel className="mb-6">
        <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">Litigation contingency vs. cash reserves</div>
        <div className="flex items-end justify-between mb-2">
          <div>
            <span style={{ color: C.paper, fontFamily: "'Space Grotesk', sans-serif" }} className="text-2xl font-bold">{fmt(RPT_SUMMARY.contingentLiabilities)}</span>
            <span style={{ color: C.ashDim }} className="text-xs ml-2">disclosed contingent liabilities</span>
          </div>
          <div className="text-right">
            <span style={{ color: C.cyan, fontFamily: "'Space Grotesk', sans-serif" }} className="text-2xl font-bold">{fmt(cashFY26)}</span>
            <span style={{ color: C.ashDim }} className="text-xs ml-2">cash & bank, FY26</span>
          </div>
        </div>
        <div style={{ background: C.panel2 }} className="h-4 rounded-full overflow-hidden relative">
          <div style={{ background: C.red, width: `${Math.min(litigationPct, 100)}%` }} className="h-full rounded-full" />
        </div>
        <div className="flex justify-between text-[11px] mt-1.5">
          <span style={{ color: C.red }}>{litigationPct.toFixed(1)}% of cash reserves</span>
          <span style={{ color: C.ashDim }}>Board advised: likely to be reduced or deleted — no provision considered necessary</span>
        </div>
      </Panel>

      <Panel className="mb-6">
        <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">Outstanding litigation, by party</div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr style={{ borderBottom: `1px solid ${C.line}` }}>
                <th className="text-left py-2 font-normal" style={{ color: C.ash }}>Party</th>
                <th className="text-center py-2 font-normal" style={{ color: C.ash }}>Criminal</th>
                <th className="text-center py-2 font-normal" style={{ color: C.ash }}>Regulatory</th>
                <th className="text-center py-2 font-normal" style={{ color: C.ash }}>Civil</th>
                <th className="text-left py-2 font-normal" style={{ color: C.ash }}>Note</th>
              </tr>
            </thead>
            <tbody>
              {LITIGATION_SUMMARY.map((l) => (
                <tr key={l.party} style={{ borderBottom: `1px solid ${C.line}` }}>
                  <td className="py-2.5 text-xs font-medium" style={{ color: C.paper }}>{l.party}</td>
                  <td className="py-2.5 text-center text-xs" style={{ color: l.criminal > 0 ? C.red : C.ashDim, fontFamily: "'JetBrains Mono', monospace" }}>{l.criminal}</td>
                  <td className="py-2.5 text-center text-xs" style={{ color: l.regulatory > 0 ? C.amber : C.ashDim, fontFamily: "'JetBrains Mono', monospace" }}>{l.regulatory}</td>
                  <td className="py-2.5 text-center text-xs" style={{ color: l.civil > 0 ? C.amber : C.ashDim, fontFamily: "'JetBrains Mono', monospace" }}>{l.civil}</td>
                  <td className="py-2.5 text-[11px]" style={{ color: C.ash }}>{l.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid lg:grid-cols-2 gap-4 mb-6">
        <Panel>
          <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">Related-party transactions, % of total income</div>
          <ResponsiveContainer width="100%" height={180}>
            <LineChart data={[
              { year: "FY2024", pct: RPT_SUMMARY.revenueFromRPT.pctFy24 },
              { year: "FY2025", pct: RPT_SUMMARY.revenueFromRPT.pctFy25 },
              { year: "FY2026", pct: RPT_SUMMARY.revenueFromRPT.pctFy26 },
            ]}>
              <CartesianGrid stroke={C.line} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="year" stroke={C.ash} fontSize={12} />
              <YAxis stroke={C.ash} fontSize={12} unit="%" domain={[0, 6]} />
              <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${v}%`, "RPT revenue / total income"]} />
              <Line type="monotone" dataKey="pct" stroke={C.amber} strokeWidth={2.5} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
          <p style={{ color: C.ash }} className="text-xs mt-2">Revenue from related parties: {fmt(RPT_SUMMARY.revenueFromRPT.fy26)} in FY26 (4.23% of total income) — gradually shrinking as a share of the overall business.</p>
        </Panel>

        <Panel>
          <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">Credit ratings</div>
          <div className="space-y-2">
            {CREDIT_RATINGS.map((r, i) => (
              <div key={i} className="flex items-center justify-between text-xs" style={{ borderBottom: `1px solid ${C.line}`, paddingBottom: 6 }}>
                <div>
                  <div style={{ color: C.paper }}>{r.instrument}</div>
                  <div style={{ color: C.ashDim }} className="text-[10px]">{r.entity} · {r.agency}</div>
                </div>
                <span style={{ background: C.cyanDim, color: C.cyan }} className="px-2 py-1 rounded-full font-semibold shrink-0">{r.rating}</span>
              </div>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}

function IssueMechanics({ ctx }) {
  const { fmt } = ctx;
  const [simPrice, setSimPrice] = useState(500);
  const eps = FINANCIALS.epsDiluted[2];
  const impliedPE = (simPrice / eps).toFixed(1);
  const impliedMcap = (simPrice * ISSUE.postIssueShares) / 1e7;
  const navPremium = (((simPrice - ISSUE.navPerShare) / ISSUE.navPerShare) * 100).toFixed(1);

  return (
    <div>
      <PersonaBanner ctx={ctx} sectionId="issue" />
      <SectionTitle
        eyebrow="11 — Issue Mechanics"
        title="Where the money goes, and what it could be worth"
        desc="A single-minded use of proceeds, an honest process tracker, and a price-band sensitivity tool — since the actual Floor/Cap Price are still blank in this DRHP."
      />

      <div className="grid lg:grid-cols-2 gap-4 mb-6">
        <Panel>
          <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">Objects of the issue</div>
          {ISSUE.objects.map((o) => (
            <div key={o.label} className="mb-4">
              <div className="flex justify-between items-baseline">
                <span style={{ color: C.paper }} className="text-sm font-medium">{o.label}</span>
                <span style={{ color: C.amber, fontFamily: "'JetBrains Mono', monospace" }} className="text-sm">{o.amount ? fmt(o.amount) : "Balance of Net Proceeds"}</span>
              </div>
              <div style={{ color: C.ashDim }} className="text-xs mt-0.5">{o.note}</div>
              <div style={{ background: C.panel2 }} className="h-1.5 rounded-full mt-2 overflow-hidden">
                <div style={{ background: C.amber, width: o.amount ? "75%" : "25%" }} className="h-full rounded-full" />
              </div>
            </div>
          ))}
          <p style={{ color: C.ash }} className="text-xs leading-relaxed mt-2">{ISSUE.rationale}</p>
          <p style={{ color: C.ashDim }} className="text-[11px] mt-2">No year-by-year phasing of spend is disclosed in the DRHP — only the binary split above.</p>
        </Panel>

        <Panel>
          <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">IPO process tracker</div>
          <div className="space-y-2.5">
            {PROCESS_STAGES.map((s) => (
              <div key={s.label} className="flex items-center gap-3">
                {s.status === "done" ? <CheckCircle2 size={16} style={{ color: C.cyan }} className="shrink-0" /> :
                  s.status === "current" ? <Clock size={16} style={{ color: C.amber }} className="shrink-0" /> :
                    <Circle size={16} style={{ color: C.ashDim }} className="shrink-0" />}
                <div className="flex-1 min-w-0">
                  <div style={{ color: s.status === "pending" ? C.ashDim : C.paper }} className="text-xs">{s.label}</div>
                </div>
                <div style={{ color: C.ashDim }} className="text-[10px] shrink-0">{s.date}</div>
              </div>
            ))}
          </div>
        </Panel>
      </div>

      <Panel className="mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Sliders size={16} style={{ color: C.amber }} />
          <span style={{ color: C.paper }} className="text-sm font-medium">Price-band sensitivity simulator</span>
          <span style={{ color: C.ashDim }} className="text-[11px] ml-auto">Illustrative — not a price target or company guidance</span>
        </div>
        <input
          type="range" min={150} max={1450} step={5} value={simPrice}
          onChange={(e) => setSimPrice(+e.target.value)}
          className="w-full mb-4" style={{ accentColor: C.amber }}
        />
        <div className="flex justify-between text-[10px] mb-4" style={{ color: C.ashDim }}>
          <span>₹156 — peer-low (VIL P/E 4.65×)</span>
          <span>₹1,420 — peer-high (Airtel P/E 42.27×)</span>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div style={{ background: C.panel2 }} className="rounded-lg p-3 text-center">
            <div style={{ color: C.paper, fontFamily: "'Space Grotesk', sans-serif" }} className="text-xl font-bold">₹{simPrice}</div>
            <div style={{ color: C.ashDim }} className="text-[10px]">Assumed issue price</div>
          </div>
          <div style={{ background: C.panel2 }} className="rounded-lg p-3 text-center">
            <div style={{ color: C.amber, fontFamily: "'Space Grotesk', sans-serif" }} className="text-xl font-bold">{impliedPE}×</div>
            <div style={{ color: C.ashDim }} className="text-[10px]">Implied P/E (FY26 diluted EPS)</div>
          </div>
          <div style={{ background: C.panel2 }} className="rounded-lg p-3 text-center">
            <div style={{ color: C.cyan, fontFamily: "'Space Grotesk', sans-serif" }} className="text-xl font-bold">₹{impliedMcap.toLocaleString("en-IN", { maximumFractionDigits: 0 })} Cr</div>
            <div style={{ color: C.ashDim }} className="text-[10px]">Implied market cap (post-issue)</div>
          </div>
          <div style={{ background: C.panel2 }} className="rounded-lg p-3 text-center">
            <div style={{ color: navPremium >= 0 ? C.cyan : C.red, fontFamily: "'Space Grotesk', sans-serif" }} className="text-xl font-bold">{navPremium >= 0 ? "+" : ""}{navPremium}%</div>
            <div style={{ color: C.ashDim }} className="text-[10px]">vs. NAV/share (₹373.66)</div>
          </div>
        </div>
      </Panel>

      <Panel>
        <div className="flex items-start gap-3">
          <FileText size={18} style={{ color: C.amber }} className="shrink-0 mt-0.5" />
          <p style={{ color: C.ash }} className="text-xs leading-relaxed">
            This is a Draft Red Herring Prospectus — the Issue Price and exact share split across QIB/NII/Retail/Employee/RIL-shareholder
            reservation buckets remain blank ([●]) pending the Price Band, to be fixed closer to the RHP filing with the RoC. Indian DRHPs
            do not include forward-looking financial projections by SEBI ICDR rule — anything resembling a "scenario forecast" elsewhere in
            this dashboard is clearly labelled as an illustrative derivation from disclosed peer/historical data, not company guidance.
          </p>
        </div>
      </Panel>
    </div>
  );
}

/* ============================== SHELL ============================== */

const NAV = [
  { id: "overview", label: "Overview", icon: Radio, comp: Overview },
  { id: "market", label: "Market Scope", icon: Globe2, comp: MarketScope },
  { id: "strategy", label: "Business & Strategy", icon: Briefcase, comp: BusinessStrategy },
  { id: "financials", label: "Financials", icon: TrendingUp, comp: Financials },
  { id: "network", label: "Network & Spectrum", icon: Layers, comp: NetworkSpectrum },
  { id: "captable", label: "Cap Table", icon: Landmark, comp: CapTable },
  { id: "subsidiaries", label: "Subsidiaries", icon: Network, comp: Subsidiaries },
  { id: "governance", label: "Governance", icon: Users, comp: Governance },
  { id: "risk", label: "Risk Register", icon: ShieldAlert, comp: RiskRegister },
  { id: "legal", label: "Legal & Compliance", icon: Gavel, comp: LegalCompliance },
  { id: "issue", label: "Issue Mechanics", icon: FileText, comp: IssueMechanics },
];

const UNITS = ["Cr", "Mn", "Bn", "USD"];

/* ============================== PERSONA DATA ============================== */

const PERSONAS = {
  retail: {
    id: "retail",
    label: "Retail Investor",
    emoji: "🧑‍💼",
    sebiDef: "Up to ₹2 lakh application value. Minimum one lot. Eligible for the Retail Individual Investor (RII) reservation — typically 35% of the net offer.",
    color: "#5FA8FF",
    accent: "#1E3A5F",
    nav: ["overview", "market", "issue"],
    intent: "Should I apply for this IPO? Am I buying into a real business or just hype?",
    summary: "Jio is a profitably-run, AAA-rated telecom operator with 524M customers — not a startup. The risk is not business viability but valuation (price band unknown) and promoter-lock (RIL holds 66.43% and controls the board). As a retail investor you get a small allocation, limited price discovery, and no pre-IPO information edge. The GMP proxy is all you'll realistically have before bidding.",
    kpis: [
      { label: "EPS (diluted, FY26)", value: "₹33.59", note: "Actual earnings per share you're buying" },
      { label: "NAV / share (book value)", value: "₹373.66", note: "At what multiple of book are you paying?" },
      { label: "Implied P/E at ₹500", value: "14.9×", note: "Cheap vs Airtel (42×) — but also lower RoNW" },
      { label: "Implied P/E at ₹900", value: "26.8×", note: "Mid-range; use Issue Mechanics slider" },
      { label: "Dividend declared (FY26)", value: "Nil", note: "Full reinvestment — no income play yet" },
      { label: "Promoter holding post-IPO", value: "~64.5%", note: "RIL retains majority control always" },
      { label: "RII quota (est.)", value: "~35% of net offer", note: "Retail investor reservation under SEBI ICDR" },
      { label: "Allotment odds (est.)", value: "Oversubscription likely", note: "Mega-IPO; retail allotment at proportionate/lottery basis" },
      { label: "Lock-in for anchor investors", value: "50% locked 90 days", note: "Reduces institutional selling pressure early post-listing" },
    ],
    watchOuts: [
      "Price band is blank [●] — you cannot know if you're paying fair value until the RHP drops.",
      "No OFS component — all proceeds go to the company (RJIL debt repayment), not to existing shareholders cashing out. This is structurally positive.",
      "ARPU at ₹214/month is among the lowest in the world vs. global peers — monetisation upside depends on India's ARPU catching up.",
      "MyJio MAU is 215.9M vs. 524.4M total customers — only 41% of customers use the digital ecosystem actively.",
    ],
    greenFlags: [
      "524.4M customers — not a concept, a real operating business.",
      "AAA / Stable credit rating from three agencies on RJIL debt.",
      "Capex cycle turning: capex/revenue falling from 34.5% to 23.3% — free cash flow inflecting.",
      "Fresh issue only (no OFS) — founders are not selling.",
    ],
  },

  hni: {
    id: "hni",
    label: "HNI / Family Office",
    emoji: "🏦",
    sebiDef: "₹2L–₹5Cr application value (Non-Institutional Investor / NII bucket). Above ₹5Cr qualifies for the Big-NII sub-bucket. 15% of net offer typically reserved for NII.",
    color: C.amber,
    accent: "#4A3010",
    nav: ["financials", "captable", "governance", "risk"],
    intent: "Is this a value buy or a listing-pop trade? What's the structural risk to my capital if I apply at the top of the band?",
    summary: "For an HNI, this is a high-quality business at an uncertain price. The DuPont story is honest: RoNW (9.4%) is depressed by low asset turnover (a capex-heavy business) not by thin margins (PAT margin 20.5%). As the 5G cycle peaks and cash flow inflects, RoNW should expand. Key risk: you're also paying for the Meta/Google/KKR/SWF premium — they got in at a negotiated discount in 2020; you don't have that advantage.",
    kpis: [
      { label: "PAT CAGR (FY24–26)", value: "18.4%", note: "Steady, not spectacular" },
      { label: "EBITDA margin FY26", value: "51.91%", note: "Best-in-class for Indian telco" },
      { label: "Net Leverage FY26", value: "0.36×", note: "Down from 0.88× in FY24 — deleveraging story is real" },
      { label: "Free Cash Flow proxy", value: "₹43,301 Cr", note: "Operating CF ₹77,556 Cr minus Capex ₹34,255 Cr (FY26)" },
      { label: "RoNW (FY26)", value: "9.42%", note: "Below Airtel (20.3%) — but Airtel has more leverage" },
      { label: "Asset turnover", value: "0.239×", note: "Low; will improve as spectrum assets get utilised at scale" },
      { label: "Equity multiplier", value: "1.83×", note: "Conservative vs. global peers — room to lever up if needed" },
      { label: "Peer P/E gap vs. Airtel", value: "42.27× vs. TBD", note: "JPL at sub-30× looks attractive vs. Airtel — depends on band" },
      { label: "Post-issue promoter stake", value: "~64.5%", note: "No block-deal risk from promoter post-listing" },
      { label: "Securities premium (pre-IPO)", value: "₹1,96,515 Cr", note: "Enormous goodwill baked in from 2020 fund-raise rounds" },
    ],
    watchOuts: [
      "The 2020 fundraising valued JPL at ~₹4.91L Cr — Meta, Google, SWFs invested at that implied price. Any issue price below that puts you in the same or better tier; above it, you're paying a premium over strategic investors.",
      "Finance costs surged 76% YoY in FY26 (₹4,905 Cr → ₹8,653 Cr) — partially a classification change, but still watch post-IPO debt trajectory after the ₹27,500 Cr prepayment.",
      "RPT concentration: ₹6,330 Cr revenue from related parties in FY26. Arm's-length discipline matters for minority shareholders.",
      "RoNW at 9.42% is below the risk-free rate (91-day T-bill ~6.5%). Pay-up justification relies on capital appreciation, not yield.",
    ],
    greenFlags: [
      "Marquee cap table: Meta, Google, PIF, KKR, Mubadala, ADIA, Silver Lake, Vista, GA — every major global tech/infra fund is already in.",
      "Network effect moat: 60% of India's wireless data traffic flows through RJIL.",
      "₹27,500 Cr debt prepayment from IPO proceeds directly improves interest coverage and NAV/share.",
      "Capex normalising — ₹34,255 Cr FY26 vs. ₹53,607 Cr FY24; free cash flow will compound from here.",
    ],
  },

  institutional: {
    id: "institutional",
    label: "Institutional (QIB)",
    emoji: "🏛️",
    sebiDef: "Qualified Institutional Buyers — mutual funds, insurance companies, FPIs registered with SEBI, scheduled commercial banks, AIFs. Up to 75% of net offer reserved for QIBs (50% anchor + 25% non-anchor).",
    color: C.cyan,
    accent: C.cyanDim,
    nav: ["financials", "subsidiaries", "governance", "risk", "legal"],
    intent: "What is the structural thesis, and is the management team aligned to create value for minority shareholders post-listing?",
    summary: "Institutions should model this as a regulated-infrastructure compounder with a digital-services option layer. The regulatory moat (spectrum depth, 26,800 MHz with 16-yr avg life) is durable. The governance discount is real — RIL controls the board, KMPs are not disclosed equity holders at scale, and the Akash Ambani-as-MD structure means family succession is already embedded. The counter-argument: every strategic investor (Meta, Google, SWFs) is locked in with no exit path except the secondary market — their interests are structurally aligned with yours post-listing.",
    kpis: [
      { label: "Revenue CAGR (FY24–26)", value: "15.8%", note: "Ahead of Indian telco sector average" },
      { label: "EBITDA CAGR (FY24–26)", value: "17.8%", note: "Margin expansion in a capex-heavy industry" },
      { label: "Operating CF / Net Income", value: "2.58×", note: "Cash conversion: ₹77,556 Cr OpCF vs. ₹30,049 Cr PAT — quality earnings" },
      { label: "Contingent liabilities", value: "₹15,021 Mn", note: "vs. ₹1,69,466 Mn cash — 8.9% coverage ratio; manageable" },
      { label: "Non-current borrowings", value: "₹51,455 Cr (FY26)", note: "Up from ₹43,183 Cr FY24 — watch post-IPO" },
      { label: "Spectrum licence avg life", value: "16.0 yrs", note: "Long-duration asset; renewal risk is 2033 (unified licence)" },
      { label: "Patent depth", value: "6,817 patents", note: "Top-20 globally WIPO PCT; hard to replicate" },
      { label: "Board independence ratio", value: "5/10 (50%)", note: "SEBI minimum met; but all independents serve alongside 4 Ambani-family directors" },
      { label: "QIB anchor lock-in", value: "50% locked 30 days", note: "Half of anchor QIB allocation is locked 30 days post-allotment" },
      { label: "RPT (PPE purchases) FY26", value: "₹3,904 Cr", note: "From related parties; declining trend — watch Ind AS 24 disclosures post-listing" },
    ],
    watchOuts: [
      "No independent valuation of RJIL's spectrum assets disclosed in the DRHP — the ₹1.53L Cr paid-up capital includes massive intangibles not separately valued at market.",
      "JioHotstar sits outside this entity (it's under Jiostar India Pvt. Ltd., per Akash Ambani's other directorship disclosure) — digital media upside may not accrue to JPL shareholders.",
      "Vodafone Idea's survival is a binary event for the sector — if VIL collapses, RJIL and Airtel absorb subscribers but also absorb spectrum-regulatory attention from the government.",
      "Global 5G/FWA deep-tech opportunity requires competing against Nokia, Ericsson, Huawei — addressable by Radisys Corp, but Radisys's paid-up capital is only $166M at $10/share.",
    ],
    greenFlags: [
      "Operating CF ₹77,556 Cr in FY26 — cash machine capable of funding the entire ₹27,500 Cr debt repayment from internal accruals within ~4 months.",
      "Only operator globally with full-stack 5G ownership (core + devices + OSS/BSS) at scale — IP licensing optionality is real.",
      "India's data-realisation gap (₹7.9/GB vs. USA ₹239.8/GB) means ARPU expansion runway is multi-decade.",
      "Fixed broadband: 67.56% share of India's net FY26 adds — JioAirFiber is the dominant FWA player at early stage.",
    ],
  },

  wholesale: {
    id: "wholesale",
    label: "Wholesale / NII (Large)",
    emoji: "💼",
    sebiDef: "Non-Institutional Investors above ₹5 Cr (Big-NII sub-bucket, one-third of NII quota post-2022 SEBI circular). Allotment on proportionate basis within sub-bucket.",
    color: C.violet,
    accent: "#3B2D6A",
    nav: ["financials", "captable", "issue", "risk"],
    intent: "What is the listing-day arbitrage, and what's the downside protection if GMP collapses on listing?",
    summary: "For large-NII applicants leveraging borrowed capital, this is a carry-cost vs. GMP trade. The key variables: (1) interest cost on application funds (typically 7–8% annualised for 10–15 days), (2) cut-off application strategy, (3) allotment ratio. Since JPL is a fresh issue with no OFS, there is no direct unlocking pressure from pre-IPO investors on Day 1. The strategic investors (Meta, Google, SWFs) have held since 2020 and have no incentive to dump in the secondary market immediately post-listing.",
    kpis: [
      { label: "Issue type", value: "Fresh Issue only", note: "No OFS — zero Day-1 selling pressure from existing shareholders" },
      { label: "Anchor investor lock-in", value: "50% for 30 days / 50% for 90 days", note: "Reduces institutional flipping risk post-listing" },
      { label: "Application cost (est. 10 days)", value: "~0.19–0.22% of application", note: "At 7–8% p.a. cost of funds, 10-day carry cost" },
      { label: "GMP proxy", value: "Not yet disclosed", note: "Will emerge post-SEBI observation letter, watch unofficial markets" },
      { label: "NII quota", value: "15% of net offer", note: "Big-NII gets 1/3 of NII quota proportionately" },
      { label: "Oversubscription risk", value: "High", note: "Mega-IPO with global brand — expect 20–50× NII subscription" },
      { label: "NAV support floor", value: "₹373.66/share", note: "Unlikely to list at a deep discount to book for a profitable AAA entity" },
      { label: "Downside asymmetry", value: "Limited below NAV", note: "Book value provides a soft floor for a profitable, cash-generating business" },
    ],
    watchOuts: [
      "Finance costs jumped 76% in FY26 — if markets reprice this negatively on the roadshow, listing premium could compress.",
      "No price band yet — carry cost per lot cannot be calculated until the RHP. Apply only after band disclosure.",
      "Oversubscription in the NII bucket historically leads to proportionate allotment — your effective yield per rupee of carry cost declines with more competition.",
      "If SEBI raises observations requiring DRHP amendments, the timeline extends — carry cost risk increases.",
    ],
    greenFlags: [
      "Fresh issue structure is ideal for listing-day dynamics: no Day-1 overhang from founders or strategic investors.",
      "AAA-rated RJIL, ₹16,947 Cr cash, ₹77,556 Cr operating CF — probability of post-listing business deterioration is very low.",
      "Global investor marquee (Meta, Google, SWFs) signals credibility — retail demand will likely be strong.",
      "Capex declining sharply — fundamental story improving which supports secondary market price post-listing.",
    ],
  },

  fdi: {
    id: "fdi",
    label: "FDI / Foreign Investor (FPI)",
    emoji: "🌐",
    sebiDef: "Foreign Portfolio Investors registered with SEBI. India's telecom sector allows up to 100% FDI via automatic route. Sectoral cap: 100% (both automatic and government approval routes apply depending on method).",
    color: "#34D399",
    accent: "#064E3B",
    nav: ["market", "subsidiaries", "governance", "captable", "legal"],
    intent: "Is India's telecom/digital sector a structural investment theme, and is JPL the right vehicle vs. Bharti Airtel for a foreign portfolio?",
    summary: "For an FPI, JPL offers something Airtel does not: pure-play digital-infrastructure exposure with an option on global technology licensing (Radisys, Mimosa, the FWA/5G/featurephone stack). The foreign cap table is already exceptional — Meta (9.98%), Google (7.73%), PIF, KKR, Vista, Silver Lake, Mubadala, ADIA, General Atlantic all took positions in 2020 at a negotiated valuation. An FPI buying in the IPO gets price discovery via book-building rather than private negotiation — structurally better. Key FPI-specific considerations: INR/USD hedging costs, sectoral FDI cap status, SEBI FPI Category I/II/III treatment.",
    kpis: [
      { label: "FDI cap (telecom)", value: "100% automatic route", note: "No government approval required for FPI secondary market purchases" },
      { label: "USD revenue proxy (FY26)", value: "~$16.3 Bn", note: "₹1,46,885 Cr ÷ ~₹90/$ — significant USD-equivalent scale" },
      { label: "USD PAT proxy (FY26)", value: "~$3.3 Bn", note: "₹30,049 Cr PAT at ₹90/$ — profitable at global scale" },
      { label: "Global data realisation gap", value: "₹7.9/GB vs. USA ₹239.8/GB", note: "Long-run ARPU catch-up = USD revenue growth beyond subscriber growth" },
      { label: "India digital economy by FY31", value: "$1.4 Tn (₹125.8 tn)", note: "3rd-largest globally; JPL is the backbone infrastructure play" },
      { label: "Foreign subsidiaries", value: "20 entities, 13 countries", note: "Radisys Corp (USA) is the global deep-tech HQ" },
      { label: "Existing FPI holdings", value: "~23.2% pre-IPO", note: "Google, Meta, Mubadala, ADIA, PIF, KKR, Vista, Silver Lake, GA" },
      { label: "INR volatility (5-yr avg)", value: "~3.5% p.a. vs. USD", note: "Hedge cost needs to be factored into expected USD return" },
      { label: "Sovereign rating (India)", value: "BBB– / Stable (S&P, Fitch)", note: "Investment grade; RJIL rated AAA domestically" },
      { label: "Comparable global comps", value: "T-Mobile, SK Telecom, SoftBank", note: "JPL at est. 15–30× P/E is in-range vs. global telco-tech hybrids" },
    ],
    watchOuts: [
      "FEMA and RBI repatriation rules apply — dividends and capital gains are freely repatriable for FPIs under the automatic route, but track any regulatory changes.",
      "Geopolitical risk: India–China tensions could affect Radisys Technologies (Shenzhen) and Radisys Systems Equipment Trading (Shanghai) operations.",
      "Currency risk: A 3–5% INR depreciation erodes USD returns; factor into hurdle rate calculation.",
      "JioHotstar (media/entertainment) sits outside JPL — FPIs looking for the full digital ecosystem need to note what is and isn't in this entity.",
    ],
    greenFlags: [
      "India's mobile data per capita: 42.3 GB/month (FY26), vs. 33.6 GB/month (FY25) — structural usage growth driving ARPU.",
      "Enterprise digital penetration at 1.47% of GDP vs. 3–5% in mature markets — a multi-decade B2B growth runway.",
      "Foreign investors already hold ~23% of the pre-IPO cap — the company has been stress-tested by some of the world's most sophisticated due-diligence teams.",
      "Radisys global footprint (USA, Singapore, UK, Germany, Netherlands, Spain, Ireland, Canada) gives FPIs a familiar entry point via a US-headquartered entity (Radisys Corp, Oregon).",
    ],
  },
};

/* ============================== PERSONA SECTION INSIGHTS ============================== */

const PERSONA_SECTION_INSIGHTS = {
  retail: {
    overview: "You're buying into a real, profitable, AAA-rated operating business — not a startup. Focus on ARPU growth and the fresh-issue structure (no founders selling).",
    market: "The India connectivity growth story (mobile + FWA) directly drives the revenue you're betting on. The three 'global deep-tech' plays are option value — don't pay up for them.",
    strategy: "The 'nation-scale gateway' strength (MyJio 215.9M MAU) is the most relevant to you — it signals platform stickiness beyond just SIM cards.",
    financials: "Check EPS (₹33.59) and NAV/share (₹373.66) — these anchor your valuation. No dividend yet: this is a growth stock, not an income play.",
    network: "Network coverage >99% and capex falling — this tells you the heavy infrastructure investment is done and earnings quality should improve.",
    captable: "Promoter holds 66.43% pre-issue (~64.5% post-IPO) — your voice as a retail shareholder is limited. But Meta, Google and SWFs are co-investors, which de-risks the company.",
    subsidiaries: "RJIL (the material subsidiary) is the licensed telecom operator — essentially the whole business. The rest are optionality.",
    governance: "5 independent directors out of 10, but 4 Ambani family members also sit on the board. Standard for a Reliance Group company.",
    risk: "Risk #8 (elevated leverage) and Risk #1 (spectrum renewal) are the two you most need to understand before applying.",
    legal: "Contingent liabilities are 8.9% of cash — manageable. No provision needed per the board. Nil litigation against JPL itself.",
    issue: "Use the price-band simulator — set it to your comfort P/E and check if your implied price is above or below NAV (₹373.66). Never apply above a price you cannot justify on EPS.",
  },
  hni: {
    overview: "PAT CAGR of 18.4% (FY24–26) and EBITDA margin at 51.91% are the headline numbers. Net leverage improving 0.88× → 0.36× is the structural deleveraging story this IPO is built on.",
    market: "Enterprise digital (₹4.68tn, only 1.47% of GDP penetration) is the adjacent market worth underwriting at a P/E premium. The India FWA story (₹345bn → ₹925bn FY26–FY31) is near-term real.",
    strategy: "The FCF inflection (capex falling from ₹53,607 Cr to ₹34,255 Cr FY24→FY26) is what the growth strategies are designed to monetise — not raw subscriber additions.",
    financials: "DuPont is your lens: RoNW at 9.42% is depressed by low asset turnover (0.239×) not thin margins. As spectrum assets are monetised, AT should expand and RoNW should follow.",
    network: "26,800.8 MHz spectrum with 16-year avg life is a balance-sheet asset rarely valued properly by retail markets — you can price it as a regulated-infrastructure compounder.",
    captable: "Meta + Google + 7 sovereign/PE funds hold 32.9% combined. They got in at a negotiated discount in 2020 — you're getting price discovery via book-building. At any P/E below 30×, you're in cheaper than the implied 2020 valuation.",
    subsidiaries: "Radisys Corp (Oregon, USA) is the global deep-tech HQ. If the FWA/5G licensing thesis plays out, Radisys is where the value accretes — it's 100% owned by JPL directly.",
    governance: "Click each director card to see interlocking directorates. Adani Green Energy overlap (Gujral + Kanabar) is the one non-Reliance interlock worth noting.",
    risk: "Finance costs +76% YoY (FY26) is your #1 monitoring metric. The ₹27,500 Cr prepayment should reverse this — verify in H1 FY27 results post-listing.",
    legal: "RPT trend declining (4.80% → 4.23% of total income) is a positive governance signal. PPE purchases from related parties (₹3,904 Cr) need watching in post-listing Ind AS 24 disclosures.",
    issue: "Price sensitivity at 20–28× P/E is the rational HNI range — that puts the band at ₹672–₹940/share on FY26 EPS of ₹33.59. At or below NAV (₹373.66) would be an exceptional entry.",
  },
  institutional: {
    overview: "Operating CF of ₹77,556 Cr vs PAT ₹30,049 Cr gives a cash conversion of 2.58× — earnings quality is high. The platform footprint (360,382 towers, >99% pop coverage) is a regulated moat.",
    market: "The data-realisation gap (India ₹7.9/GB vs USA ₹239.8/GB) is your long-run ARPU model assumption. Enterprise digital at 1.47% of GDP penetration is the B2B TAM most institutions will model separately.",
    strategy: "Network tech firsts (first SA-5G in India, only end-to-end owned stack) give IP licensing optionality through Radisys. This is not priced into telco comps — it should be modelled as a separate DCF segment.",
    financials: "Key institutional metrics: Operating CF/Net Income at 2.58×, non-current borrowings ₹51,455 Cr (FY26), spectrum asset life 16 yrs. EBITDA CAGR 17.8% (FY24–26) outpaces India sector average.",
    network: "Spectrum depth across all three bands (700 MHz, 3300 MHz, 26 GHz) simultaneously is a structural advantage. No other Indian operator has this. Model 5G network densification cost as a declining curve from FY27.",
    captable: "QIB anchor allocation (50% of QIB quota) with 30-day + 90-day lock-in structure. Meta at 9.98% and Google at 7.73% have no disclosed exit mechanism — secondary market alignment is strong.",
    subsidiaries: "JioHotstar sits OUTSIDE JPL (it's under Jiostar India Pvt. Ltd. per Akash Ambani's other directorships). Digital media upside does not accrue to JPL shareholders — adjust your DCF accordingly.",
    governance: "Board independence at 50% (SEBI minimum). Akash Ambani as MD signals family succession is embedded. Zia Jaydev Mody (appointed 2026) is the most recent independent — track their committee assignments in the final RHP.",
    risk: "Risk #7 (cybersecurity at 524M customer scale) and Risk #9 (telecom regulation) are the two systemic risks most institutions will stress-test. Vodafone Idea's survival is a binary event for the competitive landscape.",
    legal: "SUC demand dispute (~₹13,891 Mn, RJIL won at TDSAT, DoT appealed to Supreme Court) is the largest disclosed contingency. Outcome is binary — model both scenarios.",
    issue: "Anchor book dynamics will price this before you bid. Focus on: (1) anchor investor names, (2) implied valuation at anchor price, (3) GMP post-anchor day. QIB allocation is 75% of net offer — allotment odds are better than NII.",
  },
  wholesale: {
    overview: "Key Day-1 signals: Fresh issue only (no OFS = zero selling pressure from existing shareholders), AAA-rated business (no credit event risk), promoter not selling. GMP will be your pricing signal once it emerges.",
    market: "Market scope is NOT your primary concern — this is a carry trade. But note: the macro tailwind (India digital economy ₹49.6tn → ₹125.8tn) gives the secondary market a fundamental reason to support the price post-listing.",
    strategy: "The capex normalisation story (₹53,607 Cr → ₹34,255 Cr FY24→FY26) is what will drive positive analyst notes post-listing — a tailwind for your exit.",
    financials: "NAV at ₹373.66/share is your downside anchor. A profitable, AAA-rated, cash-generative business is unlikely to list below book value. Your effective floor is approximately NAV.",
    network: "Falling capex/revenue (34.5% → 23.3%) means free cash flow is inflecting — this is the narrative analysts will lead with on listing day. Positive for your exit.",
    captable: "No OFS = no Day-1 overhang. 50% of anchor QIB allocation locked 30 days (then 90 days for the other 50%). Institutional flipping pressure is structurally limited early post-listing.",
    subsidiaries: "Not relevant to your immediate trade. Focus on RJIL as the core operating entity — everything else is optionality the market will price in over 12–18 months.",
    governance: "Not material to your listing-day play. Structurally sound board (AAA-rated company, no recent governance scandals disclosed).",
    risk: "Your primary risk: oversubscription → low allotment → carry cost erodes return. Secondary risk: market-wide sell-off between application and listing day. Both are outside the company's fundamentals.",
    legal: "Contingent liabilities are manageable (8.9% of cash). No material litigation against JPL itself. Clean compliance profile — no red flags that would trigger Day-1 negative newsflow.",
    issue: "Run the price-band simulator at your expected GMP premium. At 20× P/E (₹672/share) your NAV premium is +80%. At 30× P/E (₹1,008/share) it's +170%. Calculate break-even after carry cost at your band allocation.",
  },
  fdi: {
    overview: "In USD terms: FY26 revenue ~$16.3 Bn, PAT ~$3.3 Bn. India's digital economy is the 3rd largest globally and targeting $1.4 Tn by FY31. JPL is the backbone infrastructure play — not just a telco.",
    market: "The data-realisation gap (India $0.09/GB vs USA $2.66/GB) is your multi-decade ARPU catch-up thesis. Enterprise digital at 1.47% of GDP (vs 3–5% in UK/Canada/Japan/Korea) is the B2B addressable market most FPIs undermodel.",
    strategy: "Radisys Corp (Oregon, USA — 100% owned by JPL directly) is your global tech licensing entry point. The 5G/FWA stack licensing opportunity addresses markets you're already familiar with: Nokia, Ericsson, Samsung territory.",
    financials: "USD PAT ~$3.3 Bn (FY26) at ~₹90/$ exchange rate. INR/USD hedge cost ~3.5% p.a. — factor this into your USD hurdle rate. EBITDA margin 51.91% is best-in-class vs T-Mobile (26%), SK Telecom (38%).",
    network: "26,800.8 MHz spectrum — deepest in India. The UBR fixed-wireless tech (up to 1 Gbps) underpins JioAirFiber, which holds 67.56% of India's FY26 fixed broadband net adds. Infrastructure exposure without owning towers.",
    captable: "FPI-friendly cap table: Meta (9.98%), Google (7.73%), PIF Saudi Arabia (2.31%), KKR (2.31%), Vista (2.31%), Silver Lake (1.88%), Mubadala (1.85%), ADIA (1.16%), General Atlantic (1.34%) — all FPI-familiar names already in.",
    subsidiaries: "20 foreign subsidiaries across 13 countries. Radisys B.V. (Netherlands), Radisys GmbH (Germany), Radisys Spain, Radisys UK, Radisys Ireland, Radisys Singapore — familiar European/APAC legal structures. Two China entities (Shanghai dormant; Shenzhen active — flag for geopolitical risk review).",
    governance: "Zia Jaydev Mody (appointed 2026) has CapitaLand India Trust Management experience — signals some international governance awareness. However, 4 Ambani family members on the board is standard Reliance Group structure.",
    risk: "FPI-specific risks: INR volatility (~3.5% p.a. vs USD), China entity exposure (Radisys Shenzhen), and any FEMA/RBI repatriation rule changes. The sovereign rating (BBB–/Stable) anchors your country-risk premium.",
    legal: "100% FDI via automatic route in Indian telecom. JPL itself has nil litigation. RJIL has manageable regulatory matters. Repatriation of dividends and capital gains is freely allowed for FPIs under the automatic route.",
    issue: "Compare at peer P/E: T-Mobile trades at ~20×, SK Telecom at ~12×, SoftBank at ~15×. JPL at an estimated 15–28× band would be in-range or cheaper than Western telco-tech hybrids. Use the price-band simulator.",
  },
};

/* ============================== PERSONA BANNER COMPONENT ============================== */

function PersonaBanner({ ctx, sectionId }) {
  const { persona } = ctx;
  if (!persona) return null;
  const p = PERSONAS[persona];
  const insight = PERSONA_SECTION_INSIGHTS[persona]?.[sectionId];
  if (!insight) return null;
  return (
    <div style={{ background: `color-mix(in srgb, ${p.color} 12%, var(--panel))`, border: `1px solid color-mix(in srgb, ${p.color} 35%, transparent)`, boxShadow: `inset 3px 0 0 ${p.color}` }} className="rounded-xl p-4 mb-6 flex items-start gap-3">
      <span className="text-xl shrink-0 mt-0.5">{p.emoji}</span>
      <div className="flex-1 min-w-0">
        <div style={{ color: p.color, fontFamily: "'JetBrains Mono', monospace" }} className="text-[10px] uppercase tracking-wider mb-1">{p.label} lens</div>
        <p style={{ color: C.paper }} className="text-xs leading-relaxed">{insight}</p>
      </div>
    </div>
  );
}

function AboutModal({ onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const sections = [
    ["Why I built this", "A DRHP is one of the most information-dense documents in finance — and it's shipped as a static PDF that maybe 1% of investors actually read. I read Jio's DRHP end to end and kept thinking: every number in here is connected to every other number, but the format hides all of it. So I rebuilt it as a system — where the cap table, the financials, the subsidiaries, and the risks are all live, linked, and explorable. The document didn't change. The access to it did."],
    ["The ideology", "Every financial document is a database wearing a PDF costume. Prospectuses, GST filings, invoices, annual reports, loan agreements — they all encode structured, verifiable, interconnected data, then flatten it into pages. My thesis: any financial document or process can be turned into an interactive, arithmetically self-verifying system. Every figure here was cross-checked — balance sheet identity, CAGRs, EPS, cap-table sums, dilution math. Five transcription errors were caught by arithmetic alone. That's the standard: not summarized, verified."],
    ["Where this goes", "This is one document, done by hand. The same pattern — extract, structure, cross-verify, make explorable — is exactly what AI agent systems can do at scale. I've already shipped production agents that do this for compliance conversations and document-to-books automation for real businesses. The end state: every filing, every invoice, every compliance process becomes a live system instead of a dead file. This terminal is the proof of concept."],
  ];

  return (
    <div onClick={onClose} style={{ position: "fixed", inset: 0, zIndex: 60, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(2px)" }} className="flex items-center justify-center p-4">
      <div onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true" aria-label="Why this exists"
        style={{ background: C.panel, border: `1px solid ${C.line}` }} className="rounded-2xl p-6 max-w-2xl w-full max-h-[85vh] overflow-y-auto">
        <div className="flex items-start justify-between mb-5">
          <div>
            <div style={{ color: C.amber, fontFamily: "'JetBrains Mono', monospace" }} className="text-xs tracking-[0.2em] uppercase mb-1">About this project</div>
            <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.paper }} className="text-xl font-bold">Why this exists</h3>
          </div>
          <button onClick={onClose} aria-label="Close" style={{ color: C.ashDim, border: `1px solid ${C.line}` }} className="shrink-0 ml-3 rounded-full p-1.5 hover:opacity-70">
            <X size={15} />
          </button>
        </div>
        <div className="space-y-5">
          {sections.map(([h, body]) => (
            <div key={h}>
              <h4 style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.amber }} className="font-semibold text-sm mb-1.5">{h}</h4>
              <p style={{ color: C.ash }} className="text-sm leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PersonaBrief({ p, onClose }) {
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div style={{ position: "fixed", inset: 0, zIndex: 50, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
      {/* BACKDROP */}
      <div
        onClick={onClose}
        style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.6)", backdropFilter: "blur(2px)" }}
      />

      {/* DRAWER PANEL */}
      {p && (
        <div
          style={{
            position: "relative", zIndex: 10,
            background: C.ink, borderTop: `2px solid ${p.color}`,
            maxHeight: "72vh", overflowY: "auto",
            pointerEvents: "auto",
          }}
          className="px-4 md:px-8 py-6"
        >
          <div className="max-w-6xl mx-auto">
            {/* HEADER */}
            <div className="flex items-start justify-between mb-4">
              <div>
                <div style={{ color: p.color, fontFamily: "'JetBrains Mono', monospace" }} className="text-[10px] uppercase tracking-[0.2em] mb-1">
                  {p.emoji} {p.label} — What does this IPO mean for you?
                </div>
                <h3 style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.paper }} className="text-xl font-bold mb-1">{p.intent}</h3>
                <p style={{ color: C.ash }} className="text-xs leading-relaxed max-w-3xl">{p.sebiDef}</p>
              </div>
              <button onClick={onClose} aria-label="Close investor brief" style={{ color: C.ashDim, border: `1px solid ${C.line}` }} className="shrink-0 ml-3 rounded-full p-1.5 hover:opacity-70">
                <X size={16} />
              </button>
            </div>

            {/* SUMMARY */}
            <div style={{ background: `color-mix(in srgb, ${p.color} 10%, var(--panel))`, border: `1px solid color-mix(in srgb, ${p.color} 30%, transparent)` }} className="rounded-xl p-4 mb-6">
              <div style={{ color: p.color }} className="text-[10px] uppercase tracking-wider mb-2 font-semibold">analyst summary for this investor class</div>
              <p style={{ color: C.paper }} className="text-sm leading-relaxed">{p.summary}</p>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              {/* KPIs */}
              <div>
                <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider mb-3">Key metrics for your decision</div>
                <div className="space-y-2.5">
                  {p.kpis.map((k) => (
                    <div key={k.label} style={{ borderBottom: `1px solid ${C.line}` }} className="pb-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <span style={{ color: C.ash }} className="text-xs">{k.label}</span>
                        <span style={{ color: p.color, fontFamily: "'JetBrains Mono', monospace", flexShrink: 0 }} className="text-sm font-bold">{k.value}</span>
                      </div>
                      <div style={{ color: C.ashDim }} className="text-[10px] mt-0.5">{k.note}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* FLAGS */}
              <div className="space-y-5">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div style={{ background: C.red, width: 8, height: 8 }} className="rounded-full shrink-0" />
                    <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider">Watch out for</div>
                  </div>
                  <div className="space-y-2.5">
                    {p.watchOuts.map((w, i) => (
                      <div key={i} className="flex gap-2.5">
                        <span style={{ color: C.red }} className="text-xs mt-0.5 shrink-0">⚠</span>
                        <p style={{ color: C.ash }} className="text-xs leading-relaxed">{w}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <div style={{ background: C.cyan, width: 8, height: 8 }} className="rounded-full shrink-0" />
                    <div style={{ color: C.ash }} className="text-xs uppercase tracking-wider">Green flags</div>
                  </div>
                  <div className="space-y-2.5">
                    {p.greenFlags.map((g, i) => (
                      <div key={i} className="flex gap-2.5">
                        <span style={{ color: C.cyan }} className="text-xs mt-0.5 shrink-0">✓</span>
                        <p style={{ color: C.ash }} className="text-xs leading-relaxed">{g}</p>
                      </div>
                    ))}
                  </div>
                </div>
                <div style={{ background: C.panel2, border: `1px solid ${C.line}` }} className="rounded-lg p-3">
                  <div style={{ color: C.ashDim }} className="text-[10px] uppercase tracking-wider mb-2">Relevant dashboard sections</div>
                  <div className="flex flex-wrap gap-1.5">
                    {p.nav.map((id) => {
                      const navItem = NAV.find((n) => n.id === id);
                      if (!navItem) return null;
                      const Icon = navItem.icon;
                      return (
                        <span key={id} style={{ background: C.panel, border: `1px solid ${C.line}`, color: C.ash }} className="flex items-center gap-1 px-2 py-1 rounded-md text-[10px]">
                          <Icon size={10} style={{ color: p.color }} />
                          {navItem.label}
                        </span>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function JioCommandCenter() {
  const [active, setActive] = useState("overview");
  const [fy, setFy] = useState("FY2026");
  const [unit, setUnit] = useState("Cr");
  const [persona, setPersona] = useState(null);
  const [personaOpen, setPersonaOpen] = useState(false);
  const [dark, setDark] = useState(() => localStorage.getItem("jio-theme") !== "light");
  const [aboutOpen, setAboutOpen] = useState(false);

  useEffect(() => {
    document.body.style.background = dark ? "#0A0F1B" : "#F2EDE3";
  }, [dark]);

  const ctx = useMemo(() => ({
    fy, setFy, unit, setUnit,
    fmt: (v) => fmtMoney(v, unit),
    persona, setPersona,
  }), [fy, unit, persona]);

  const Active = NAV.find((n) => n.id === active).comp;

  return (
    <div data-theme={dark ? "dark" : "light"} style={{ background: C.ink, minHeight: "100vh" }} className="w-full">
      <style>{`
        [data-theme="dark"] {
          --hdr:#0D1626; --ink:#0A0F1B; --panel:#111A2C; --panel2:#19253D; --line:#243150;
          --amber:#FF9D45; --amberDim:#7A5230; --cyan:#45D9C8; --cyanDim:#1F5A52;
          --ash:#8B97B3; --ashDim:#5C6883; --paper:#F2EFE7; --red:#FF5C5C; --redDim:#7A2F2F; --violet:#A78BFA;
        }
        [data-theme="light"] {
          --hdr:#FBF7ED; --ink:#F2EDE3; --panel:#FCFAF4; --panel2:#EDE5D4; --line:#DCD3BF;
          --amber:#D97706; --amberDim:#EAC088; --cyan:#0E9384; --cyanDim:#C0E5DF;
          --ash:#5C6880; --ashDim:#8D96A9; --paper:#141C30; --red:#D93636; --redDim:#EBADAD; --violet:#7C5CE0;
        }
        * { font-family: 'Inter', sans-serif; box-sizing: border-box; }
        nav button:hover { color: var(--paper) !important; }
        html { -webkit-font-smoothing: antialiased; }
        ::selection { background: ${C.amberDim}; color: ${C.paper}; }
        ::-webkit-scrollbar { width: 8px; height: 8px; }
        ::-webkit-scrollbar-track { background: ${C.ink}; }
        ::-webkit-scrollbar-thumb { background: ${C.line}; border-radius: 4px; }
        @keyframes pulse-ring {
          0% { transform: scale(0.9); opacity: 0.8; }
          70% { transform: scale(1.6); opacity: 0; }
          100% { transform: scale(1.6); opacity: 0; }
        }
        .pulse-dot::before {
          content: ''; position: absolute; inset: -6px; border-radius: 9999px;
          border: 1.5px solid ${C.amber}; animation: pulse-ring 2.4s cubic-bezier(0.4,0,0.6,1) infinite;
        }
        @media (prefers-reduced-motion: reduce) { .pulse-dot::before { animation: none; } }
        input[type="range"] { height: 6px; border-radius: 999px; background: ${C.panel2}; -webkit-appearance: none; }
        input[type="range"]::-webkit-slider-thumb { -webkit-appearance: none; width: 16px; height: 16px; border-radius: 50%; background: ${C.amber}; cursor: pointer; border: 2px solid ${C.ink}; }
        input[type="range"]::-moz-range-thumb { width: 16px; height: 16px; border-radius: 50%; background: ${C.amber}; cursor: pointer; border: 2px solid ${C.ink}; }
      `}</style>

      {/* TELEMETRY HEADER */}
      <div style={{ borderBottom: `1px solid ${C.line}`, background: "linear-gradient(180deg, var(--hdr) 0%, var(--ink) 100%)" }} className="px-5 md:px-8 pt-6 pb-5">
        <div className="flex items-center justify-between flex-wrap gap-4 mb-4">
          <div className="flex items-center gap-3">
            <div className="relative pulse-dot">
              <div style={{ background: C.amber }} className="w-2.5 h-2.5 rounded-full" />
            </div>
            <div>
              <div style={{ fontFamily: "'Space Grotesk', sans-serif", color: C.paper }} className="text-xl md:text-2xl font-bold tracking-tight">
                {COMPANY.name}
              </div>
              <div style={{ color: C.ashDim, fontFamily: "'JetBrains Mono', monospace" }} className="text-[11px] tracking-wide">
                IPO COMMAND CENTER · {COMPANY.ticker} · FILED {COMPANY.filed.toUpperCase()}
              </div>
              <div style={{ color: C.ashDim }} className="text-[10px] uppercase tracking-wider mt-1 flex items-center gap-1.5">
                Made by
                <a href="https://nilaychindaliya.com" target="_blank" rel="noopener noreferrer" style={{ color: C.ash }} className="font-semibold hover:underline">Nilay Chindaliya</a>
                <a href="https://www.linkedin.com/in/nilaychindaliya/" target="_blank" rel="noopener noreferrer" aria-label="Nilay Chindaliya on LinkedIn" style={{ color: C.ash }} className="hover:opacity-70">
                  <Linkedin size={11} />
                </a>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs" style={{ fontFamily: "'JetBrains Mono', monospace" }}>
            <span style={{ color: C.ash }}>524.4M <span style={{ color: C.ashDim }}>customers</span></span>
            <span style={{ color: C.line }}>|</span>
            <span style={{ color: C.cyan }}>₹214.0 <span style={{ color: C.ashDim }}>ARPU</span></span>
            <span style={{ color: C.line }}>|</span>
            <span style={{ color: C.amber }}>66.43% <span style={{ color: C.ashDim }}>promoter</span></span>
            <button
              onClick={() => setAboutOpen(true)}
              style={{ background: C.panel, border: `1px solid ${C.line}`, color: C.ash }}
              className="flex items-center gap-1.5 px-3 h-9 rounded-full text-[11px] font-medium shrink-0"
            >
              <Sparkles size={13} style={{ color: C.amber }} />
              Why this exists
            </button>
            <button
              onClick={() => { localStorage.setItem("jio-theme", dark ? "light" : "dark"); setDark(!dark); }}
              aria-label="Toggle light/dark theme"
              style={{ background: C.panel, border: `1px solid ${C.line}`, color: C.amber }}
              className="w-9 h-9 rounded-full flex items-center justify-center shrink-0"
            >
              {dark ? <Sun size={15} /> : <Moon size={15} />}
            </button>
          </div>
        </div>

        {/* GLOBAL FILTERS */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5">
            <span style={{ color: C.ashDim }} className="text-[10px] uppercase tracking-wider mr-1">Fiscal Year</span>
            {FIN_YEARS.map((y) => (
              <button key={y} onClick={() => setFy(y)}
                style={{ background: fy === y ? C.amber : C.panel, color: fy === y ? C.ink : C.ash, border: `1px solid ${fy === y ? C.amber : C.line}` }}
                className="px-2.5 py-1 rounded-md text-[11px] font-medium">{y}</button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <span style={{ color: C.ashDim }} className="text-[10px] uppercase tracking-wider mr-1">Units</span>
            {UNITS.map((u) => (
              <button key={u} onClick={() => setUnit(u)}
                style={{ background: unit === u ? C.cyan : C.panel, color: unit === u ? C.ink : C.ash, border: `1px solid ${unit === u ? C.cyan : C.line}` }}
                className="px-2.5 py-1 rounded-md text-[11px] font-medium">{u === "USD" ? "$ Bn" : `₹ ${u}`}</button>
            ))}
          </div>
        </div>

        {/* PERSONA SELECTOR */}
        <div className="flex flex-wrap items-center gap-1.5 mt-3 pt-3" style={{ borderTop: `1px solid ${C.line}` }}>
          <span style={{ color: C.ashDim }} className="text-[10px] uppercase tracking-wider mr-1 shrink-0">View as</span>
          {Object.values(PERSONAS).map((per) => (
            <button
              key={per.id}
              onClick={() => {
                if (persona === per.id) { setPersona(null); setPersonaOpen(false); }
                else { setPersona(per.id); setPersonaOpen(true); }
              }}
              style={{
                background: persona === per.id ? per.color : C.panel,
                color: persona === per.id ? C.ink : C.ash,
                border: `1px solid ${persona === per.id ? per.color : C.line}`,
                fontFamily: "'Inter', sans-serif",
                transition: "all 0.15s",
              }}
              className="flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold"
            >
              <span>{per.emoji}</span>
              <span>{per.label}</span>
            </button>
          ))}
          {persona && (
            <>
              <button onClick={() => setPersonaOpen(true)} style={{ color: PERSONAS[persona].color, border: `1px solid ${C.line}` }} className="px-2 py-1 rounded-full text-[10px] font-medium">Investor brief</button>
              <button onClick={() => { setPersona(null); setPersonaOpen(false); }} style={{ color: C.ashDim, border: `1px solid ${C.line}` }} className="px-2 py-1 rounded-full text-[10px]">✕ clear</button>
            </>
          )}
        </div>
      </div>

      {/* TOP NAV BAR */}
      <nav style={{ background: C.panel, border: `1px solid ${C.line}` }} className="flex gap-1 mx-5 md:mx-8 mt-5 px-2 py-1.5 rounded-2xl overflow-x-auto">
        {NAV.map((n) => {
          const Icon = n.icon;
          const isActive = active === n.id;
          return (
            <button
              key={n.id}
              onClick={() => setActive(n.id)}
              style={{
                background: isActive ? C.panel2 : "transparent",
                color: isActive ? C.amber : C.ash,
                border: `1px solid ${isActive ? C.amberDim : "transparent"}`,
              }}
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm whitespace-nowrap shrink-0 transition-colors"
            >
              <Icon size={15} />
              {n.label}
            </button>
          );
        })}
      </nav>

      {/* MAIN */}
      <main className="px-5 md:px-8 py-6 md:py-8">
        <Active ctx={ctx} />
      </main>

      {persona && personaOpen && (
        <PersonaBrief p={PERSONAS[persona]} onClose={() => setPersonaOpen(false)} />
      )}
      {aboutOpen && <AboutModal onClose={() => setAboutOpen(false)} />}

      <div style={{ borderTop: `1px solid ${C.line}`, color: C.ashDim }} className="px-5 md:px-8 py-4 text-[11px] flex flex-wrap gap-2 justify-between">
        <span>Source: Draft Red Herring Prospectus dated June 19, 2026 (SEBI ICDR Regulations, 2018) — figures are restated consolidated, in ₹ unless stated. USD figures approximate at ~₹{FX_USD}/$1.</span>
        <span style={{ fontFamily: "'JetBrains Mono', monospace" }}>Not investment advice · Pre-Price Band data</span>
      </div>
    </div>
  );
}
