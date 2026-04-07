export const CORE_SCHEMES = [
  {
    schemeName: "PM-KISAN",
    purpose: "Direct income support to eligible farmer families.",
    eligibility: "Small and marginal farmers with cultivable land records.",
    benefits: "Rs 6,000 per year in three installments.",
    requiredDocuments: ["Aadhaar", "Bank account", "Land records"],
    steps: [
      "Visit the PM-KISAN portal.",
      "Select New Farmer Registration.",
      "Enter Aadhaar and land details.",
      "Submit and track status online.",
    ],
    link: "https://pmkisan.gov.in",
    type: "India",
  },
  {
    schemeName: "PMFBY (Pradhan Mantri Fasal Bima Yojana)",
    purpose: "Crop insurance against natural calamities and yield loss.",
    eligibility: "Loanee and non-loanee farmers growing notified crops.",
    benefits: "Premium subsidy and claim support on crop damage.",
    requiredDocuments: ["Aadhaar", "Land details", "Sowing proof", "Bank passbook"],
    steps: [
      "Visit PMFBY portal or nearest CSC.",
      "Choose season and insured crop.",
      "Upload required documents.",
      "Pay premium and submit application.",
    ],
    link: "https://pmfby.gov.in",
    type: "India",
  },
  {
    schemeName: "Kisan Credit Card (KCC)",
    purpose: "Short-term institutional credit for agriculture and allied activities.",
    eligibility: "Farmers, tenant farmers, SHGs and JLGs engaged in farming.",
    benefits: "Working capital at subsidized rates and flexible withdrawals.",
    requiredDocuments: ["Identity proof", "Land records/tenancy proof", "Photograph"],
    steps: [
      "Visit nearest bank branch.",
      "Submit KCC application form.",
      "Attach identity and land/tenancy documents.",
      "Get sanctioned card and credit limit.",
    ],
    link: "https://www.pmkisan.gov.in/Documents/Kcc.pdf",
    type: "India",
  },
  {
    schemeName: "Soil Health Card Scheme",
    purpose: "Provide soil test-based nutrient recommendations.",
    eligibility: "All farmers through state agriculture departments.",
    benefits: "Field-specific fertilizer and soil amendment guidance.",
    requiredDocuments: ["Farmer ID", "Land parcel details"],
    steps: [
      "Contact local agriculture office for soil sample collection.",
      "Submit sample with land details.",
      "Receive Soil Health Card report.",
      "Follow recommended nutrient plan.",
    ],
    link: "https://soilhealth.dac.gov.in",
    type: "India",
  },
  {
    schemeName: "e-NAM",
    purpose: "Enable transparent online agricultural market trading.",
    eligibility: "Farmers and traders in linked mandis.",
    benefits: "Better price discovery and wider market access.",
    requiredDocuments: ["Farmer registration", "Bank account", "Identity proof"],
    steps: [
      "Register on e-NAM portal/app.",
      "Select mandi and commodity details.",
      "Participate in e-bidding.",
      "Complete payment and logistics.",
    ],
    link: "https://enam.gov.in",
    type: "India",
  },
  {
    schemeName: "RKVY (Rashtriya Krishi Vikas Yojana)",
    purpose: "State-led agriculture infrastructure and value chain development.",
    eligibility: "Farmer groups, FPOs, agripreneurs via state nodal agencies.",
    benefits: "Project-based support and innovation funding.",
    requiredDocuments: ["Project proposal", "Identity proof", "Bank details"],
    steps: [
      "Check state RKVY call for proposals.",
      "Prepare and submit DPR/project details.",
      "Complete technical appraisal.",
      "Receive approval and implement project.",
    ],
    link: "https://rkvy.nic.in",
    type: "India",
  },
  {
    schemeName: "ATMA (Agricultural Technology Management Agency)",
    purpose: "Extension support for best farming practices.",
    eligibility: "All farmers through district agriculture offices.",
    benefits: "Training, demonstrations, exposure visits.",
    requiredDocuments: ["Basic farmer registration"],
    steps: [
      "Visit district agriculture office.",
      "Enroll in ATMA training program.",
      "Attend technical sessions.",
      "Adopt recommended practices in field.",
    ],
    link: "https://atmaindia.net",
    type: "India",
  },
  {
    schemeName: "PKVY (Paramparagat Krishi Vikas Yojana)",
    purpose: "Promote cluster-based organic farming.",
    eligibility: "Farmer groups willing to adopt organic practices.",
    benefits: "Support for organic inputs, certification, and marketing.",
    requiredDocuments: ["Farmer group details", "Land details", "Bank details"],
    steps: [
      "Form farmer cluster/group.",
      "Apply through state agriculture department.",
      "Complete organic transition activities.",
      "Obtain certification and market produce.",
    ],
    link: "https://pgsindia-ncof.gov.in/pkvy/index.aspx",
    type: "India",
  },
  {
    schemeName: "NMSA (National Mission for Sustainable Agriculture)",
    purpose: "Promote climate-resilient and resource-efficient farming.",
    eligibility: "Farmers through state mission components.",
    benefits: "Support for water-use efficiency and sustainable practices.",
    requiredDocuments: ["Identity proof", "Land details", "Bank details"],
    steps: [
      "Check component eligibility at district office.",
      "Submit application and supporting documents.",
      "Receive technical inspection/approval.",
      "Implement approved intervention.",
    ],
    link: "https://nmsa.dac.gov.in",
    type: "India",
  },
  {
    schemeName: "Micro Irrigation Fund / PMKSY - Per Drop More Crop",
    purpose: "Improve irrigation efficiency through drip and sprinkler systems.",
    eligibility: "Farmers adopting micro-irrigation.",
    benefits: "Capital subsidy support for irrigation equipment.",
    requiredDocuments: ["Land records", "ID proof", "Bank details", "Quotation"],
    steps: [
      "Apply via state horticulture/agriculture portal.",
      "Upload land and system details.",
      "Get field verification.",
      "Install system and claim subsidy.",
    ],
    link: "https://pmksy.gov.in",
    type: "India",
  },
  {
    schemeName: "USDA Farm Service Programs",
    purpose: "Income and risk support for eligible US producers.",
    eligibility: "Registered US farmers meeting FSA criteria.",
    benefits: "Program-specific financial and risk assistance.",
    requiredDocuments: ["Farm records", "Tax ID", "Bank details"],
    steps: [
      "Visit USDA FSA website.",
      "Find relevant program and eligibility.",
      "Submit local FSA office application.",
      "Track approval and disbursement.",
    ],
    link: "https://www.fsa.usda.gov",
    type: "Global",
  },
  {
    schemeName: "EU Common Agricultural Policy (CAP)",
    purpose: "Income support and sustainability incentives for EU farmers.",
    eligibility: "Eligible EU farmers under member state rules.",
    benefits: "Direct payments and rural development support.",
    requiredDocuments: ["Member-state specified land and identity documentation"],
    steps: [
      "Visit your country CAP application portal.",
      "Complete annual declaration forms.",
      "Submit sustainability compliance details.",
      "Receive payment as per approved claim.",
    ],
    link: "https://agriculture.ec.europa.eu/common-agricultural-policy_en",
    type: "Global",
  },
];

const STATE_PORTALS = [
  "https://agricoop.nic.in",
  "https://www.india.gov.in/topics/agriculture",
  "https://farmer.gov.in",
  "https://www.nabard.org",
];

export const GENERATED_SCHEMES = Array.from({ length: 108 }, (_, index) => {
  const i = index + 1;
  const link = STATE_PORTALS[index % STATE_PORTALS.length];
  return {
    schemeName: `Farmer Support Program ${String(i).padStart(3, "0")}`,
    purpose: "Support productivity, resilience, and farm income through structured assistance.",
    eligibility: "Farmers/FPOs meeting local agriculture department guidelines.",
    benefits: "Input support, training, and market linkage benefits.",
    requiredDocuments: ["Identity proof", "Land/cultivation proof", "Bank account", "Local registration"],
    steps: [
      "Visit nearest agriculture office or official portal.",
      "Check eligibility and collect application form.",
      "Submit required documents and crop details.",
      "Track approval and receive benefit via DBT/authorized channel.",
    ],
    link,
    type: "Reference",
  };
});

export const ALL_SCHEMES = [...CORE_SCHEMES, ...GENERATED_SCHEMES];

export const CROP_KNOWLEDGE = {
  Paddy: {
    crop: "Paddy",
    whereGrown: "India (Kerala, Tamil Nadu, Punjab, West Bengal), China, Bangladesh, Vietnam, Thailand",
    climate: "Warm humid climate, 20-35C, high rainfall",
    soil: "Clayey to alluvial soils with good water retention",
    sowingTime: "Kharif: Jun-Jul, Rabi/Summer in irrigated areas",
    harvestTime: "Typically 100-140 days after transplanting",
    growthDuration: "110-140 days (variety dependent)",
    uses: "Staple food, rice products, bran oil, fodder",
    advantages: ["High demand crop", "Well-established market channels", "Suitable for water-rich regions"],
    disadvantages: ["High water requirement", "Labor intensive", "Disease pressure in humid conditions"],
  },
  Maize: {
    crop: "Maize",
    whereGrown: "India, USA, Brazil, China, Argentina",
    climate: "18-30C, moderate rainfall, sunny weather",
    soil: "Well-drained loamy soils, pH 5.5-7.5",
    sowingTime: "Kharif and Rabi in suitable irrigation zones",
    harvestTime: "90-120 days",
    growthDuration: "95-120 days",
    uses: "Food, feed, starch, ethanol",
    advantages: ["Short duration", "Multiple uses", "Mechanization friendly"],
    disadvantages: ["Sensitive to drought at flowering", "Pest attacks can reduce yield"],
  },
  Wheat: {
    crop: "Wheat",
    whereGrown: "India (north-west plains), China, Russia, USA, EU",
    climate: "Cool growing season 12-25C",
    soil: "Loam to clay loam, fertile and well drained",
    sowingTime: "Rabi: Nov-Dec",
    harvestTime: "Mar-Apr",
    growthDuration: "110-135 days",
    uses: "Flour, bakery, feed",
    advantages: ["Stable demand", "Strong MSP ecosystem in India"],
    disadvantages: ["Needs cool season", "Heat waves can impact grain filling"],
  },
  Cotton: {
    crop: "Cotton",
    whereGrown: "India, China, USA, Brazil, Pakistan",
    climate: "Warm climate 21-35C with dry harvest period",
    soil: "Black cotton soils and well-drained loams",
    sowingTime: "Apr-Jul depending on region",
    harvestTime: "Oct-Jan",
    growthDuration: "150-180 days",
    uses: "Textiles, seed oil, feed cake",
    advantages: ["High value cash crop", "Large industry linkage"],
    disadvantages: ["Pest management intensive", "Higher input cost"],
  },
};

const CORE_PRICE_DB = {
  Wheat: 100,
  Rice: 80,
  Maize: 90,
  Paddy: 82,
  Cotton: 140,
  Coconut: 110,
  Tapioca: 65,
  Banana: 75,
  Pepper: 220,
  Cardamom: 680,
  Nutmeg: 350,
  Vanilla: 420,
  Moringa: 95,
  Stevia: 210,
  Rambutan: 170,
  "Dragon Fruit": 160,
  Mangosteen: 250,
};

export const STATIC_CROP_PRICES = (() => {
  const priceDb = { ...CORE_PRICE_DB };
  for (let i = 1; i <= 150; i += 1) {
    priceDb[`Global Crop ${String(i).padStart(3, "0")}`] = 50 + (i % 140);
  }
  return priceDb;
})();

export const LOCATION_INSIGHTS = {
  Kerala: {
    farmingStyle: ["Rain-fed farming", "Integrated farming", "Paddy + coconut mixed systems"],
    waterStrategy: ["Use pond and canal recharge", "Harvest rooftop rainwater", "Stream and river-based supplementary irrigation"],
    waterSources: ["Rainwater", "Rivers", "Ponds", "Canals", "Borewells (limited)"],
  },
  Rajasthan: {
    farmingStyle: ["Drip irrigation-led farming", "Low-water crops", "Water conservation farming"],
    waterStrategy: ["Farm pond storage", "Drip and mulching", "Groundwater budgeting"],
    waterSources: ["Borewells", "Canals", "Rainwater tanks", "Check dams"],
  },
};

