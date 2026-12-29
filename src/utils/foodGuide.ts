import type { DischargeSummary } from '../types/gharcare';

export type DietPreference = 'veg' | 'non-veg';

export type MealSlot = 'breakfast' | 'lunch' | 'snack' | 'dinner';

export type CommonAllergyId =
  | 'dairy'
  | 'nuts'
  | 'gluten'
  | 'egg'
  | 'soy'
  | 'fish'
  | 'sesame'
  | 'coconut';

export interface CommonAllergyOption {
  id: CommonAllergyId;
  label: string;
}

export const COMMON_ALLERGY_OPTIONS: CommonAllergyOption[] = [
  { id: 'dairy', label: 'Dairy / Milk / Curd' },
  { id: 'nuts', label: 'Peanuts / Tree nuts' },
  { id: 'gluten', label: 'Wheat / Gluten' },
  { id: 'egg', label: 'Egg' },
  { id: 'soy', label: 'Soy' },
  { id: 'fish', label: 'Fish / Seafood' },
  { id: 'sesame', label: 'Sesame (Til)' },
  { id: 'coconut', label: 'Coconut' },
];

export interface ConfirmedDietItem {
  id: string;
  instruction: string;
  sourceLine: string;
}

export interface SpecialDietConditionFlag {
  id: string;
  conditionLabel: string;
  missingDetail: string;
  sourceLine: string;
}

export type FoodGuideGateStatus =
  | 'ready'
  | 'no-diet-advice'
  | 'special-diet-missing-details';

export interface DietTraits {
  preferSoft: boolean;
  preferWarmFluids: boolean;
  preferHighProtein: boolean;
  preferHighFiber: boolean;
  avoidSpicy: boolean;
  avoidOily: boolean;
  avoidSalt: boolean;
  avoidSugar: boolean;
  avoidDairy: boolean;
  avoidGluten: boolean;
  avoidRawOrCold: boolean;
  avoidAlcohol: boolean;
  avoidCaffeine: boolean;
}

export interface FoodGuideAnalysis {
  eatItems: ConfirmedDietItem[];
  avoidItems: ConfirmedDietItem[];
  specialConditionsNeedingDetails: SpecialDietConditionFlag[];
  gateStatus: FoodGuideGateStatus;
  askBeforeLeavingQuestion: {
    question: string;
    sourceLine: string;
  } | null;
  traits: DietTraits;
}

export interface IndianMealIdea {
  id: string;
  slot: MealSlot;
  name: string;
  description: string;
  isNonVeg: boolean;
  prepNote?: string;
  matchReason: string;
}

export interface IndianMealPlanBySlot {
  breakfast: IndianMealIdea[];
  lunch: IndianMealIdea[];
  snack: IndianMealIdea[];
  dinner: IndianMealIdea[];
}

const DIET_TOPIC_RE =
  /\b(diet|food|foods|meal|meals|eat|eating|drink|drinking|fluid|fluids|water|cups?|litres?|liters?|ml\b|hydrat\w*|ors\b|rehydration|soft|bland|nourish\w*|porridge|khichdi|soup|broth|dal|rice|roti|fruit|fruits|vegetable|vegetables|salad|raw\b|spicy|spice|chilli|chili|oily|fried|fatty|low[- ]fat|fat[- ]free|salt|sodium|sugar|sweet|sweets|carb\w*|glycemic|diabetic diet|renal diet|cardiac diet|hepatic diet|protein|fiber|fibre|dairy|milk|curd|yogurt|paneer|ghee|butter|cheese|lactose|gluten|wheat|potassium|phosphorus|purine|vitamin k|leafy greens|alcohol|caffeine|coffee|tea|grapefruit|fasting|nil by mouth|\bnpo\b|nothing by mouth|pureed|thickened|semi[- ]solid|clear liquid|full liquid|small frequent|chew|swallow)\b/i;

const NON_DIET_ONLY_RE =
  /\b(smok\w*|incense|dust|cold drafts?|lift\w*|driving|drive|exercise|walking|walk|stairs|bathing|shower|dressing|wound|bandage|strenuous|weight|kg\b|lbs?\b|sleep\w*|bed rest|work|school)\b/i;

const AVOID_CLAUSE_RE =
  /\b(avoid|do not eat|don't eat|do not drink|don't drink|do not take with|no added|no\s+(?:salt|sugar|spicy|oily|fried|alcohol|caffeine|milk|dairy|raw|solid|cold|fatty|red meat|sweets|grapefruit)|without\s+(?:salt|sugar|oil|spice|chilli|milk|dairy)|limit\b|restrict\w*|low[- ]salt|low[- ]sodium|low[- ]sugar|sugar[- ]free|low[- ]fat|fat[- ]free|low[- ]potassium|low[- ]phosphorus|low[- ]protein|low[- ]purine|gluten[- ]free|dairy[- ]free|lactose[- ]free|cut down|reduce\s+(?:salt|sodium|sugar|oil|fat|fluid|caffeine|spice)|stop\s+(?:alcohol|caffeine|spicy|oily|fried)|abstain|nil by mouth|\bnpo\b|nothing by mouth)\b/i;

const EAT_CLAUSE_RE =
  /\b(eat|drink|sip|aim for|take\s+(?:plenty|adequate|warm|soft|small|oral rehydration|ors|fluids?|water)|meals?|soft\b|bland\b|nourish\w*|light\b|warm\b|fluids?|water\b|cups?|hydrat\w*|ors\b|rehydration|soup|broth|khichdi|porridge|high[- ]protein|high[- ]fiber|high[- ]fibre|small[,]?\s+frequent|fruits?|vegetables?|whole grains?|clear liquids?|full liquids?|semi[- ]solid|pureed|thickened|home[- ]cooked|balanced diet|normal diet|regular diet|diabetic diet|cardiac diet|renal diet|hepatic diet)\b/i;

const MED_DIET_INTERACTION_RE =
  /\b(avoid\s+(?:alcohol|grapefruit|dairy|milk|curd|calcium|caffeine|coffee|tea|leafy greens|vitamin k|potassium|salt substitutes?)|do not\s+(?:drink alcohol|eat grapefruit|take with milk|take with dairy)|no alcohol|oral rehydration|ors\b|sip through the day|clean water)\b/i;

function cleanText(input: string): string {
  const trimmed = input
    .replace(/^[-•*–—\d.)\s]+/, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!trimmed) return '';
  return `${trimmed.charAt(0).toUpperCase()}${trimmed.slice(1)}`;
}

function normalizeKey(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
}

function isDietRelevantLine(text: string): boolean {
  const cleaned = cleanText(text);
  if (!cleaned || cleaned.length < 4) return false;
  if (!DIET_TOPIC_RE.test(cleaned)) return false;
  // Exclude lines like "Avoid smoking, incense smoke, dust, and very cold drafts"
  if (
    NON_DIET_ONLY_RE.test(cleaned) &&
    !/\b(diet|food|meal|eat|drink|fluid|water|cup|salt|sodium|sugar|spicy|oily|fried|alcohol|caffeine|dairy|milk|gluten|soft|bland|nourish|ors|rehydration|protein|fiber|potassium|grapefruit|npo|nil by mouth)\b/i.test(
      cleaned
    )
  ) {
    return false;
  }
  return true;
}

function splitDietClauses(text: string): string[] {
  const cleaned = cleanText(text);
  // First split on semicolons or sentence boundaries, keeping meaningful clauses
  const parts = cleaned
    .split(/\s*;\s*|\.(?=\s+[A-Z])/)
    .map((p) => p.trim().replace(/\.$/, ''))
    .filter((p) => p.length >= 4);

  const result: string[] = [];
  for (const part of parts) {
    // Also split "X, avoid Y" or "X and avoid Y" into separate eat / avoid clauses when both appear
    const avoidSplit = part.match(/^(.+?)(?:,\s*|\s+and\s+|\s+but\s+)((?:avoid|limit|restrict|do not eat|do not drink|no added)\b.+)$/i);
    if (avoidSplit && isDietRelevantLine(avoidSplit[1]) && isDietRelevantLine(avoidSplit[2])) {
      result.push(avoidSplit[1].trim());
      result.push(avoidSplit[2].trim());
    } else {
      result.push(part);
    }
  }
  return result.length > 0 ? result : [cleaned];
}

function extractRawDietFallbackLines(rawText: string): Array<{ instruction: string; sourceLine: string }> {
  if (!rawText) return [];
  const lines = rawText.split(/\r?\n/);
  const found: Array<{ instruction: string; sourceLine: string }> = [];
  let inDietSection = false;

  for (const rawLine of lines) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    // Detect section headers
    if (/^[A-Z][A-Z0-9\s/&,-]{2,45}:?$/.test(trimmed)) {
      inDietSection = /\b(DIET|NUTRITION|FOOD|FLUIDS?|FEEDING)\b/i.test(trimmed);
      continue;
    }

    const explicitPrefix = /^(?:diet|dietary\s+advice|nutrition|food|fluids?)\s*[:\-–]\s*(.+)$/i.exec(
      trimmed
    );
    if (explicitPrefix) {
      const body = cleanText(explicitPrefix[1]);
      if (isDietRelevantLine(body)) {
        found.push({ instruction: body, sourceLine: trimmed });
      }
      continue;
    }

    if (inDietSection && isDietRelevantLine(trimmed)) {
      found.push({ instruction: cleanText(trimmed), sourceLine: trimmed });
    }
  }

  return found;
}

interface SpecialConditionRule {
  id: string;
  conditionLabel: string;
  detectRe: RegExp;
  detailSatisfiedRe: RegExp;
  missingDetail: string;
  alwaysBlock?: boolean;
}

const SPECIAL_DIET_CONDITION_RULES: SpecialConditionRule[] = [
  {
    id: 'npo',
    conditionLabel: 'Nil by mouth / NPO instruction',
    detectRe: /\b(nil by mouth|\bnpo\b|nothing by mouth)\b/i,
    detailSatisfiedRe: /$^/, // Never show meal ideas when NPO is mentioned
    missingDetail: 'The summary mentions nil by mouth / NPO — do not follow meal ideas until cleared by the doctor.',
    alwaysBlock: true,
  },
  {
    id: 'diabetes',
    conditionLabel: 'Diabetes / high blood sugar',
    detectRe:
      /\b(diabet\w*|\bt1dm\b|\bt2dm\b|\bdm\s*(?:type\s*)?[12]?\b|hyperglycemi\w*|ketoacidosis|\bdka\b|hba1c|insulin|metformin|glimepiride|gliclazide|sitagliptin|vildagliptin|dapagliflozin|empagliflozin)\b/i,
    detailSatisfiedRe:
      /\b(diabetic diet|low[- ]sugar|no added sugar|no sugar|sugar[- ]free|avoid\s+(?:sugar|sweets|jaggery|honey|refined carbs)|carbohydrate|carbs?\b|glycemic|portion[- ]controlled)\b/i,
    missingDetail: 'No confirmed sugar, carbohydrate, or diabetic diet instructions were written in the summary.',
  },
  {
    id: 'kidney',
    conditionLabel: 'Kidney disease / CKD / Dialysis',
    detectRe:
      /\b(chronic kidney disease|\bckd\b|renal failure|acute kidney injury|\baki\b|dialysis|hemodialysis|peritoneal dialysis|nephrotic|nephritis|hyperkalemia|renal insufficiency|\besrd\b)\b/i,
    detailSatisfiedRe:
      /\b(renal diet|kidney diet|potassium|phosphorus|phosphate|protein\s+(?:limit|restrict|allowance|g\/day)|fluid\s+(?:limit|restrict))/i,
    missingDetail: 'Kidney conditions require doctor-confirmed potassium, phosphorus, protein, and fluid limits.',
  },
  {
    id: 'heart-failure',
    conditionLabel: 'Heart failure / fluid overload',
    detectRe:
      /\b(heart failure|\bchf\b|congestive cardiac failure|\bccf\b|\bhfref\b|\bhfpef\b|reduced ejection fraction|pulmonary edema|fluid overload|cardiomyopathy)\b/i,
    detailSatisfiedRe:
      /\b(cardiac diet|fluid\s+(?:limit|restrict)|limit\s+fluid|restrict\s+fluid|low[- ]salt|low[- ]sodium|salt\s+(?:limit|restrict)|<\s*\d+\s*(?:ml|l|litres?|liters?|g\s*salt))/i,
    missingDetail: 'Heart failure requires doctor-confirmed daily salt and fluid limits.',
  },
  {
    id: 'liver',
    conditionLabel: 'Liver disease / Cirrhosis / Jaundice',
    detectRe:
      /\b(cirrhosis|liver failure|chronic liver disease|\bcld\b|hepatic encephalopathy|ascites|acute hepatitis|alcoholic hepatitis|jaundice)\b/i,
    detailSatisfiedRe:
      /\b(hepatic diet|liver diet|low[- ]fat|fat[- ]free|avoid\s+(?:oily|fried|fat|alcohol)|low[- ]salt|low[- ]sodium|protein\s+(?:limit|restrict|intake))\b/i,
    missingDetail: 'Liver conditions need confirmed fat, salt, protein, and alcohol guidance from the doctor.',
  },
  {
    id: 'dysphagia',
    conditionLabel: 'Swallowing difficulty / tube feeding',
    detectRe:
      /\b(dysphagia|swallowing difficulty|difficulty swallowing|aspiration pneumonia|aspiration risk|ryles tube|ng tube|nasogastric|peg tube|tube feed\w*)\b/i,
    detailSatisfiedRe:
      /\b(pureed|thickened|nectar[- ]thick|honey[- ]thick|soft mechanical|tube feed\w*\s+formula|blenderized)\b/i,
    missingDetail: 'Swallowing or tube-feeding care requires exact texture or feed-volume instructions from the doctor or speech therapist.',
  },
  {
    id: 'celiac',
    conditionLabel: 'Celiac disease',
    detectRe: /\b(celiac|coeliac)\b/i,
    detailSatisfiedRe: /\b(gluten[- ]free|avoid\s+(?:gluten|wheat|barley|rye)|no gluten)\b/i,
    missingDetail: 'Celiac disease requires confirmed strict gluten-free instructions.',
  },
  {
    id: 'pancreatitis-gallbladder',
    conditionLabel: 'Pancreatitis / Gallbladder condition',
    detectRe: /\b(pancreatitis|cholecystitis|gallstones|cholelithiasis|biliary colic)\b/i,
    detailSatisfiedRe: /\b(low[- ]fat|fat[- ]free|avoid\s+(?:oily|fried|fatty|ghee|butter)|clear liquids?)\b/i,
    missingDetail: 'Pancreatitis and gallbladder recovery require confirmed fat-restriction and progression details.',
  },
  {
    id: 'gi-surgery',
    conditionLabel: 'Post-GI / Bariatric / Bowel surgery',
    detectRe:
      /\b(bariatric|gastrectomy|bowel resection|ileostomy|colostomy|colectomy|esophagectomy|whipple|gastric bypass|sleeve gastrectomy)\b/i,
    detailSatisfiedRe:
      /\b(clear liquid|full liquid|low[- ]residue|low[- ]fiber|low[- ]fibre|staged diet|post[- ]op\s+diet|small frequent)\b/i,
    missingDetail: 'Stomach or bowel surgery requires exact staged liquid-to-soft diet rules from the surgeon.',
  },
  {
    id: 'warfarin',
    conditionLabel: 'Warfarin / Acitrom blood thinner',
    detectRe: /\b(warfarin|acitrom|acenocoumarol|coumadin)\b/i,
    detailSatisfiedRe: /\b(vitamin\s*k|leafy greens|spinach|consistent\s+greens)\b/i,
    missingDetail: 'Warfarin / Acitrom requires doctor guidance on keeping Vitamin K (green leafy vegetables) consistent.',
  },
  {
    id: 'gout',
    conditionLabel: 'Gout / high uric acid',
    detectRe: /\b(gout|hyperuricemia)\b/i,
    detailSatisfiedRe: /\b(low[- ]purine|purine|avoid\s+(?:red meat|organ meat|shellfish|alcohol))\b/i,
    missingDetail: 'Gout requires confirmed low-purine food and fluid guidance.',
  },
];

function findMatchingSourceLine(summary: DischargeSummary, regex: RegExp): string {
  const candidates: string[] = [];
  if (summary.rawText) {
    for (const line of summary.rawText.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (trimmed) candidates.push(trimmed);
    }
  }
  if (summary.reasonForStay) candidates.push(summary.reasonForStay);
  if (summary.plainOverview) candidates.push(summary.plainOverview);
  for (const med of summary.medications || []) {
    if (med.sourceLine) candidates.push(med.sourceLine);
    else candidates.push(`${med.name} ${med.dose} ${med.howToTake}`.trim());
  }
  for (const res of summary.restrictions || []) {
    if (res.sourceLine) candidates.push(res.sourceLine);
    else if (res.instruction) candidates.push(res.instruction);
  }

  for (const line of candidates) {
    if (regex.test(line)) {
      return line.length > 220 ? `${line.slice(0, 217)}...` : line;
    }
  }
  return summary.reasonForStay || 'Confirmed discharge summary';
}

export function analyzeConfirmedDiet(summary: DischargeSummary): FoodGuideAnalysis {
  const eatItems: ConfirmedDietItem[] = [];
  const avoidItems: ConfirmedDietItem[] = [];
  const seenEat = new Set<string>();
  const seenAvoid = new Set<string>();

  const pushEat = (instruction: string, sourceLine: string) => {
    const cleaned = cleanText(instruction);
    const cleanSource = sourceLine.trim() || cleaned;
    if (!cleaned) return;
    const key = normalizeKey(cleaned);
    if (!key || seenEat.has(key)) return;
    seenEat.add(key);
    eatItems.push({
      id: `eat-${eatItems.length + 1}`,
      instruction: cleaned,
      sourceLine: cleanSource,
    });
  };

  const pushAvoid = (instruction: string, sourceLine: string) => {
    const cleaned = cleanText(instruction);
    const cleanSource = sourceLine.trim() || cleaned;
    if (!cleaned) return;
    const key = normalizeKey(cleaned);
    if (!key || seenAvoid.has(key)) return;
    seenAvoid.add(key);
    avoidItems.push({
      id: `avoid-${avoidItems.length + 1}`,
      instruction: cleaned,
      sourceLine: cleanSource,
    });
  };

  const classifyEntry = (instruction: string, sourceLine: string) => {
    if (!isDietRelevantLine(instruction)) return;
    const clauses = splitDietClauses(instruction);
    for (const clause of clauses) {
      if (!isDietRelevantLine(clause)) continue;
      const isAvoid = AVOID_CLAUSE_RE.test(clause);
      const isEat = EAT_CLAUSE_RE.test(clause);

      if (isAvoid && !isEat) {
        pushAvoid(clause, sourceLine);
      } else if (isEat && !isAvoid) {
        pushEat(clause, sourceLine);
      } else if (isAvoid && isEat) {
        // e.g. "Low-salt, soft home meals" or "Avoid spicy food and eat bland meals"
        if (/^(?:avoid|do not|don't|no\b|limit\b|restrict|stop\b|nil by mouth|\bnpo\b)/i.test(clause)) {
          pushAvoid(clause, sourceLine);
        } else {
          pushEat(clause, sourceLine);
          if (/\b(low[- ]salt|low[- ]sodium|low[- ]sugar|sugar[- ]free|low[- ]fat|fat[- ]free|low[- ]potassium|low[- ]phosphorus|low[- ]purine|gluten[- ]free|dairy[- ]free|lactose[- ]free)\b/i.test(clause)) {
            pushAvoid(clause, sourceLine);
          }
        }
      } else {
        pushEat(clause, sourceLine);
      }
    }
  };

  // 1. Confirmed restrictions from ExtractionReview
  const seenSourceLines = new Set<string>();
  for (const res of summary.restrictions || []) {
    const text = res.instruction || res.sourceLine || '';
    const src = res.sourceLine || res.instruction || '';
    if (src) seenSourceLines.add(normalizeKey(src));
    classifyEntry(text, src);
  }

  // 2. Explicit diet/hydration interactions on confirmed medications (e.g., ORS, avoid alcohol/grapefruit)
  for (const med of summary.medications || []) {
    const combined = `${med.name} ${med.howToTake} ${med.caution} ${med.sourceLine || ''}`;
    if (!MED_DIET_INTERACTION_RE.test(combined)) continue;
    const src = med.sourceLine || `${med.name} ${med.dose} — ${med.howToTake}`.trim();
    if (/\b(oral rehydration|ors\b)\b/i.test(combined)) {
      const orsInstruction = `${med.name}: ${med.howToTake || med.dose}`.trim();
      pushEat(orsInstruction, src);
    }
    const avoidMatches = combined.match(
      /(?:avoid|do not drink|do not eat|do not take with|no)\s+(?:alcohol|grapefruit|dairy|milk|curd|calcium|caffeine|coffee|tea|leafy greens|vitamin k|potassium|salt substitutes?)(?:[^.;]*)/gi
    );
    if (avoidMatches) {
      for (const m of avoidMatches) {
        pushAvoid(m, src);
      }
    }
  }

  // 3. Fallback scan of explicit Diet/Nutrition lines in rawText ONLY if not already captured
  if (eatItems.length === 0 && avoidItems.length === 0 && summary.rawText) {
    const rawDietLines = extractRawDietFallbackLines(summary.rawText);
    for (const item of rawDietLines) {
      if (seenSourceLines.has(normalizeKey(item.sourceLine))) continue;
      classifyEntry(item.instruction, item.sourceLine);
    }
  }

  // 4. Special-diet condition safety gate
  const fullContext = [
    summary.reasonForStay || '',
    summary.plainOverview || '',
    summary.rawText || '',
    ...(summary.medications || []).map(
      (m) => `${m.name} ${m.plainPurpose} ${m.howToTake} ${m.caution} ${m.sourceLine || ''}`
    ),
    ...(summary.restrictions || []).map((r) => `${r.instruction} ${r.sourceLine}`),
  ].join('\n');

  const confirmedDietBlob = [
    ...eatItems.map((i) => `${i.instruction} ${i.sourceLine}`),
    ...avoidItems.map((i) => `${i.instruction} ${i.sourceLine}`),
  ].join('\n');

  const specialConditionsNeedingDetails: SpecialDietConditionFlag[] = [];
  for (const rule of SPECIAL_DIET_CONDITION_RULES) {
    if (!rule.detectRe.test(fullContext)) continue;
    const hasDetails =
      !rule.alwaysBlock &&
      confirmedDietBlob.length > 0 &&
      rule.detailSatisfiedRe.test(confirmedDietBlob);
    if (!hasDetails) {
      specialConditionsNeedingDetails.push({
        id: rule.id,
        conditionLabel: rule.conditionLabel,
        missingDetail: rule.missingDetail,
        sourceLine: findMatchingSourceLine(summary, rule.detectRe),
      });
    }
  }

  // 5. Determine safety gate outcome & auto-generated Ask Before You Leave question
  let gateStatus: FoodGuideGateStatus = 'ready';
  let askBeforeLeavingQuestion: { question: string; sourceLine: string } | null = null;

  if (specialConditionsNeedingDetails.length > 0) {
    gateStatus = 'special-diet-missing-details';
    const conditionList = specialConditionsNeedingDetails
      .map((c) => c.conditionLabel)
      .join(', ');
    askBeforeLeavingQuestion = {
      question: `The discharge summary mentions ${conditionList}, which may need a special diet, without full meal instructions. What exact foods, drinks, and limits should we follow at home?`,
      sourceLine: specialConditionsNeedingDetails[0].sourceLine,
    };
  } else if (eatItems.length === 0 && avoidItems.length === 0) {
    gateStatus = 'no-diet-advice';
    askBeforeLeavingQuestion = {
      question:
        'The discharge summary does not include specific diet instructions. What foods and fluids should be eaten or avoided during recovery?',
      sourceLine:
        summary.reasonForStay
          ? `Discharge reason: ${summary.reasonForStay} (no confirmed diet instructions listed)`
          : 'No confirmed diet instructions listed in the discharge summary.',
    };
  }

  // 6. Derive diet traits strictly from confirmed items
  const eatBlob = eatItems.map((i) => i.instruction).join(' ');
  const avoidBlob = avoidItems.map((i) => i.instruction).join(' ');
  const allDietBlob = `${eatBlob} ${avoidBlob}`;

  const traits: DietTraits = {
    preferSoft: /\b(soft|bland|light|semi[- ]solid|pureed|easy to digest|nourish|khichdi|porridge)\b/i.test(
      allDietBlob
    ),
    preferWarmFluids: /\b(fluid|water|cups?|hydrat|warm|soup|broth|ors|rehydration|liquid)\b/i.test(
      allDietBlob
    ),
    preferHighProtein: /\b(high[- ]protein|protein[- ]rich|extra protein)\b/i.test(eatBlob),
    preferHighFiber: /\b(high[- ]fiber|high[- ]fibre|fiber[- ]rich|fibre[- ]rich|fruits?|vegetables?)\b/i.test(
      eatBlob
    ),
    avoidSpicy: /\b(spicy|chilli|chili|pepper|masala|pungent)\b/i.test(avoidBlob) || /\bbland\b/i.test(allDietBlob),
    avoidOily: /\b(oily|fried|fatty|ghee|butter|low[- ]fat|fat[- ]free)\b/i.test(allDietBlob),
    avoidSalt: /\b(low[- ]salt|low[- ]sodium|limit salt|avoid salt|less salt|no added salt|salt restriction)\b/i.test(
      allDietBlob
    ),
    avoidSugar: /\b(low[- ]sugar|no sugar|no added sugar|sugar[- ]free|avoid sugar|avoid sweets|diabetic diet|low glycemic)\b/i.test(
      allDietBlob
    ),
    avoidDairy: /\b(avoid\s+(?:dairy|milk|curd|yogurt|paneer)|dairy[- ]free|lactose[- ]free|no milk|no dairy)\b/i.test(
      allDietBlob
    ),
    avoidGluten: /\b(gluten[- ]free|avoid\s+(?:gluten|wheat)|no gluten|no wheat)\b/i.test(
      allDietBlob
    ),
    avoidRawOrCold: /\b(avoid\s+(?:raw|uncooked|cold|chilled|ice)|no raw|no cold)\b/i.test(
      allDietBlob
    ),
    avoidAlcohol: /\b(avoid alcohol|no alcohol|abstain from alcohol)\b/i.test(allDietBlob),
    avoidCaffeine: /\b(avoid\s+(?:caffeine|coffee|tea)|no caffeine|limit caffeine)\b/i.test(
      allDietBlob
    ),
  };

  return {
    eatItems,
    avoidItems,
    specialConditionsNeedingDetails,
    gateStatus,
    askBeforeLeavingQuestion,
    traits,
  };
}

interface MealCatalogItem {
  id: string;
  slot: MealSlot;
  name: string;
  description: string;
  isNonVeg: boolean;
  allergens: CommonAllergyId[];
  ingredients: string[];
  soft: boolean;
  bland: boolean;
  hydrating: boolean;
  lowFat: boolean;
  lowSugar: boolean;
  highProtein: boolean;
  highFiber: boolean;
  rawOrCold: boolean;
}

const INDIAN_MEAL_CATALOG: MealCatalogItem[] = [
  // BREAKFAST
  {
    id: 'bf-idli-sambar',
    slot: 'breakfast',
    name: 'Steamed rice idli with mild moong sambar',
    description: 'Soft steamed idlis paired with lightly seasoned vegetable moong sambar (no heavy chilli).',
    isNonVeg: false,
    allergens: [],
    ingredients: ['rice', 'urad dal', 'moong dal', 'carrot', 'bottle gourd', 'lauki', 'curry leaves', 'turmeric'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: false,
    highFiber: false,
    rawOrCold: false,
  },
  {
    id: 'bf-pongal',
    slot: 'breakfast',
    name: 'Soft moong dal rice pongal',
    description: 'Well-cooked rice and yellow moong dal tempered lightly with cumin and ginger.',
    isNonVeg: false,
    allergens: [],
    ingredients: ['rice', 'moong dal', 'cumin', 'jeera', 'ginger', 'curry leaves'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: true,
    highFiber: false,
    rawOrCold: false,
  },
  {
    id: 'bf-ragi-porridge',
    slot: 'breakfast',
    name: 'Warm savoury ragi malt (finger millet porridge)',
    description: 'Smooth warm finger-millet drink seasoned lightly with roasted cumin — easy to swallow and hydrating.',
    isNonVeg: false,
    allergens: [],
    ingredients: ['ragi', 'finger millet', 'water', 'cumin', 'jeera'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: false,
    highFiber: true,
    rawOrCold: false,
  },
  {
    id: 'bf-dalia-veg',
    slot: 'breakfast',
    name: 'Soft vegetable dalia (broken wheat) khichdi',
    description: 'Warm broken wheat cooked soft with bottle gourd, carrot, and yellow moong dal.',
    isNonVeg: false,
    allergens: ['gluten'],
    ingredients: ['wheat', 'dalia', 'broken wheat', 'moong dal', 'carrot', 'bottle gourd', 'lauki', 'turmeric'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: true,
    highFiber: true,
    rawOrCold: false,
  },
  {
    id: 'bf-poha-soft',
    slot: 'breakfast',
    name: 'Soft vegetable poha (no peanuts)',
    description: 'Flattened rice steamed soft with finely chopped carrots, peas, turmeric, and a squeeze of lemon.',
    isNonVeg: false,
    allergens: [],
    ingredients: ['poha', 'flattened rice', 'rice', 'carrot', 'peas', 'turmeric', 'lemon', 'curry leaves'],
    soft: true,
    bland: true,
    hydrating: false,
    lowFat: true,
    lowSugar: true,
    highProtein: false,
    highFiber: true,
    rawOrCold: false,
  },
  {
    id: 'bf-oats-milk',
    slot: 'breakfast',
    name: 'Warm oats porridge with milk and stewed apple',
    description: 'Soft rolled oats simmered with low-fat milk and gently cooked apple slices.',
    isNonVeg: false,
    allergens: ['dairy'],
    ingredients: ['oats', 'milk', 'apple', 'cardamom'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: true,
    highFiber: true,
    rawOrCold: false,
  },
  {
    id: 'bf-egg-idli',
    slot: 'breakfast',
    name: 'Soft poached or scrambled egg with steamed idli',
    description: 'Gently cooked egg with turmeric and a pinch of salt, served alongside soft steamed rice idli.',
    isNonVeg: true,
    allergens: ['egg'],
    ingredients: ['egg', 'rice', 'urad dal', 'turmeric', 'coriander'],
    soft: true,
    bland: true,
    hydrating: false,
    lowFat: true,
    lowSugar: true,
    highProtein: true,
    highFiber: false,
    rawOrCold: false,
  },
  {
    id: 'bf-chicken-congee',
    slot: 'breakfast',
    name: 'Warm rice ganji with shredded poached chicken',
    description: 'Soft Indian rice porridge topped with tender ginger-poached chicken shreds and clear broth.',
    isNonVeg: true,
    allergens: [],
    ingredients: ['rice', 'chicken', 'ginger', 'garlic', 'turmeric', 'broth', 'water'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: true,
    highFiber: false,
    rawOrCold: false,
  },

  // LUNCH
  {
    id: 'lu-moong-khichdi',
    slot: 'lunch',
    name: 'Soft yellow moong dal and lauki khichdi',
    description: 'Comforting pressure-cooked rice, yellow moong dal, and bottle gourd seasoned with turmeric and cumin.',
    isNonVeg: false,
    allergens: [],
    ingredients: ['rice', 'moong dal', 'bottle gourd', 'lauki', 'turmeric', 'cumin', 'jeera'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: true,
    highFiber: true,
    rawOrCold: false,
  },
  {
    id: 'lu-dal-rice-torai',
    slot: 'lunch',
    name: 'Soft steamed rice with yellow dal and stewed ridge gourd (torai)',
    description: 'Well-cooked rice served with warm, lightly tempered moong/toor dal and tender ridge gourd sabzi.',
    isNonVeg: false,
    allergens: [],
    ingredients: ['rice', 'moong dal', 'toor dal', 'ridge gourd', 'torai', 'turmeric', 'cumin', 'coriander'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: true,
    highFiber: true,
    rawOrCold: false,
  },
  {
    id: 'lu-phulka-dal-lauki',
    slot: 'lunch',
    name: 'Soft whole-wheat phulkas with moong dal and bottle gourd sabzi',
    description: 'Oil-free soft rotis served with warm yellow dal and mildly cooked lauki.',
    isNonVeg: false,
    allergens: ['gluten'],
    ingredients: ['wheat', 'roti', 'phulka', 'moong dal', 'bottle gourd', 'lauki', 'turmeric', 'cumin'],
    soft: true,
    bland: true,
    hydrating: false,
    lowFat: true,
    lowSugar: true,
    highProtein: true,
    highFiber: true,
    rawOrCold: false,
  },
  {
    id: 'lu-curd-rice',
    slot: 'lunch',
    name: 'Soft room-temperature curd rice (thayir sadam)',
    description: 'Mashed soft rice mixed with fresh mild curd, grated carrot, and gentle curry-leaf tempering.',
    isNonVeg: false,
    allergens: ['dairy'],
    ingredients: ['rice', 'curd', 'dahi', 'yogurt', 'carrot', 'curry leaves', 'ginger'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: true,
    highFiber: false,
    rawOrCold: true,
  },
  {
    id: 'lu-chicken-stew-rice',
    slot: 'lunch',
    name: 'Mild chicken and vegetable stew with soft rice',
    description: 'Tender chicken simmered with carrot, bottle gourd, and ginger in a light brothy gravy over soft rice.',
    isNonVeg: true,
    allergens: [],
    ingredients: ['chicken', 'rice', 'carrot', 'bottle gourd', 'lauki', 'ginger', 'turmeric', 'coriander'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: true,
    highFiber: true,
    rawOrCold: false,
  },
  {
    id: 'lu-fish-curry-rice',
    slot: 'lunch',
    name: 'Lightly spiced poached fish stew with steamed rice',
    description: 'Boneless freshwater fish gently poached in a turmeric-coriander broth with soft rice.',
    isNonVeg: true,
    allergens: ['fish'],
    ingredients: ['fish', 'rice', 'turmeric', 'coriander', 'ginger', 'bottle gourd', 'lemon'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: true,
    highFiber: false,
    rawOrCold: false,
  },
  {
    id: 'lu-egg-dal-rice',
    slot: 'lunch',
    name: 'Soft rice with yellow moong dal and boiled egg',
    description: 'Warm, nourishing dal-rice bowl paired with a gently boiled egg for easy-to-digest protein.',
    isNonVeg: true,
    allergens: ['egg'],
    ingredients: ['egg', 'rice', 'moong dal', 'turmeric', 'cumin', 'carrot'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: true,
    highFiber: false,
    rawOrCold: false,
  },

  // SNACK
  {
    id: 'sn-moong-soup',
    slot: 'snack',
    name: 'Warm yellow moong dal and ginger soup',
    description: 'Smooth, nourishing lentil soup thinned to a sippable consistency with roasted cumin.',
    isNonVeg: false,
    allergens: [],
    ingredients: ['moong dal', 'ginger', 'turmeric', 'cumin', 'water', 'coriander'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: true,
    highFiber: true,
    rawOrCold: false,
  },
  {
    id: 'sn-lauki-carrot-broth',
    slot: 'snack',
    name: 'Warm bottle gourd and carrot clear vegetable soup',
    description: 'Lightly blended warm vegetable broth that adds gentle fluids and micronutrients.',
    isNonVeg: false,
    allergens: [],
    ingredients: ['bottle gourd', 'lauki', 'carrot', 'ginger', 'water', 'coriander'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: false,
    highFiber: true,
    rawOrCold: false,
  },
  {
    id: 'sn-stewed-apple',
    slot: 'snack',
    name: 'Warm stewed apple or soft ripe papaya bowl',
    description: 'Peeled, gently steamed apple with a hint of cardamom — soft on the stomach.',
    isNonVeg: false,
    allergens: [],
    ingredients: ['apple', 'papaya', 'cardamom', 'water'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: false,
    highProtein: false,
    highFiber: true,
    rawOrCold: false,
  },
  {
    id: 'sn-makhana',
    slot: 'snack',
    name: 'Dry-roasted makhana (foxnuts) with warm water',
    description: 'Lightly dry-roasted foxnuts seasoned with a pinch of turmeric — crisp yet easy to digest.',
    isNonVeg: false,
    allergens: [],
    ingredients: ['makhana', 'foxnuts', 'lotus seeds', 'turmeric'],
    soft: false,
    bland: true,
    hydrating: false,
    lowFat: true,
    lowSugar: true,
    highProtein: true,
    highFiber: true,
    rawOrCold: false,
  },
  {
    id: 'sn-chaas',
    slot: 'snack',
    name: 'Light cumin buttermilk (chaas)',
    description: 'Thin, diluted curd churned with water, roasted jeera, and fresh coriander for gentle hydration.',
    isNonVeg: false,
    allergens: ['dairy'],
    ingredients: ['curd', 'dahi', 'buttermilk', 'chaas', 'yogurt', 'cumin', 'coriander', 'water'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: true,
    highFiber: false,
    rawOrCold: true,
  },
  {
    id: 'sn-coconut-water',
    slot: 'snack',
    name: 'Fresh tender coconut water with soft rice idli bite',
    description: 'Natural electrolyte-rich tender coconut water served at room temperature.',
    isNonVeg: false,
    allergens: ['coconut'],
    ingredients: ['coconut', 'coconut water', 'rice', 'urad dal'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: false,
    highProtein: false,
    highFiber: false,
    rawOrCold: true,
  },
  {
    id: 'sn-chicken-broth',
    slot: 'snack',
    name: 'Warm clear chicken and ginger broth',
    description: 'Strained home-simmered chicken broth with ginger and coriander for gentle fluids and protein.',
    isNonVeg: true,
    allergens: [],
    ingredients: ['chicken', 'ginger', 'garlic', 'turmeric', 'coriander', 'water', 'broth'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: true,
    highFiber: false,
    rawOrCold: false,
  },
  {
    id: 'sn-boiled-egg',
    slot: 'snack',
    name: 'Soft-boiled egg with warm jeera water',
    description: 'Single freshly boiled egg paired with a warm cup of cumin-infused water.',
    isNonVeg: true,
    allergens: ['egg'],
    ingredients: ['egg', 'cumin', 'jeera', 'water'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: true,
    highFiber: false,
    rawOrCold: false,
  },

  // DINNER
  {
    id: 'dn-pumpkin-khichdi',
    slot: 'dinner',
    name: 'Warm rice, yellow moong dal, and pumpkin khichdi',
    description: 'Extra-soft evening khichdi cooked with sweet pumpkin and gentle turmeric-cumin tempering.',
    isNonVeg: false,
    allergens: [],
    ingredients: ['rice', 'moong dal', 'pumpkin', 'kaddu', 'turmeric', 'cumin', 'jeera'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: true,
    highFiber: true,
    rawOrCold: false,
  },
  {
    id: 'dn-idiyappam-stew',
    slot: 'dinner',
    name: 'Steamed rice idiyappam with mild vegetable broth stew',
    description: 'Soft steamed rice string hoppers served with tender carrots and potatoes in a light, non-spicy broth.',
    isNonVeg: false,
    allergens: [],
    ingredients: ['rice', 'idiyappam', 'carrot', 'potato', 'ginger', 'curry leaves'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: false,
    highFiber: true,
    rawOrCold: false,
  },
  {
    id: 'dn-dalia-soup',
    slot: 'dinner',
    name: 'Warm broken-wheat (dalia) and vegetable soup bowl',
    description: 'Light, brothy evening dalia cooked with tender bottle gourd and carrots.',
    isNonVeg: false,
    allergens: ['gluten'],
    ingredients: ['wheat', 'dalia', 'broken wheat', 'bottle gourd', 'lauki', 'carrot', 'cumin'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: false,
    highFiber: true,
    rawOrCold: false,
  },
  {
    id: 'dn-rasam-rice',
    slot: 'dinner',
    name: 'Soft mashed rice with mild jeera-moong rasam',
    description: 'Warm, soothing cumin-lentil rasam poured over soft-cooked rice for an easy dinner.',
    isNonVeg: false,
    allergens: [],
    ingredients: ['rice', 'moong dal', 'cumin', 'jeera', 'turmeric', 'coriander', 'ginger'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: true,
    highFiber: false,
    rawOrCold: false,
  },
  {
    id: 'dn-chicken-soup-rice',
    slot: 'dinner',
    name: 'Warm chicken, bottle gourd, and rice soup bowl',
    description: 'Tender shredded chicken simmered with lauki and soft rice in a comforting clear broth.',
    isNonVeg: true,
    allergens: [],
    ingredients: ['chicken', 'rice', 'bottle gourd', 'lauki', 'ginger', 'turmeric', 'coriander', 'broth'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: true,
    highFiber: true,
    rawOrCold: false,
  },
  {
    id: 'dn-fish-dal-rice',
    slot: 'dinner',
    name: 'Steamed boneless fish with soft rice and moong broth',
    description: 'Lightly turmeric-steamed fish served with warm moong dal broth and soft cooked rice.',
    isNonVeg: true,
    allergens: ['fish'],
    ingredients: ['fish', 'rice', 'moong dal', 'turmeric', 'ginger', 'coriander'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: true,
    highFiber: false,
    rawOrCold: false,
  },
  {
    id: 'dn-egg-drop-khichdi',
    slot: 'dinner',
    name: 'Soft moong dal khichdi with poached egg',
    description: 'Warm yellow moong khichdi topped with a gently poached egg for restful evening nourishment.',
    isNonVeg: true,
    allergens: ['egg'],
    ingredients: ['egg', 'rice', 'moong dal', 'turmeric', 'cumin'],
    soft: true,
    bland: true,
    hydrating: true,
    lowFat: true,
    lowSugar: true,
    highProtein: true,
    highFiber: false,
    rawOrCold: false,
  },
];

const ALLERGY_SYNONYMS: Record<CommonAllergyId, string[]> = {
  dairy: ['dairy', 'milk', 'curd', 'dahi', 'yogurt', 'yoghurt', 'paneer', 'ghee', 'butter', 'cheese', 'buttermilk', 'chaas', 'lactose'],
  nuts: ['nut', 'nuts', 'peanut', 'peanuts', 'groundnut', 'almond', 'cashew', 'walnut', 'pistachio', 'pista'],
  gluten: ['gluten', 'wheat', 'atta', 'roti', 'phulka', 'chapati', 'dalia', 'suji', 'rava', 'maida', 'semolina'],
  egg: ['egg', 'eggs', 'anda', 'omelette'],
  soy: ['soy', 'soya', 'tofu', 'edamame'],
  fish: ['fish', 'seafood', 'prawn', 'prawns', 'shrimp', 'shellfish', 'crab'],
  sesame: ['sesame', 'til'],
  coconut: ['coconut', 'nariyal'],
};

function expandBlockedAllergies(
  selectedAllergies: CommonAllergyId[],
  customAllergyText: string,
  traits: DietTraits
): { blockedAllergenIds: Set<CommonAllergyId>; blockedTokens: string[] } {
  const blockedAllergenIds = new Set<CommonAllergyId>(selectedAllergies);
  if (traits.avoidDairy) blockedAllergenIds.add('dairy');
  if (traits.avoidGluten) blockedAllergenIds.add('gluten');

  const rawTokens = customAllergyText
    .split(/[,;\n]+/)
    .map((t) => t.trim().toLowerCase())
    .filter((t) => t.length >= 2);

  const blockedTokens = new Set<string>(rawTokens);

  // Map custom tokens to canonical allergen IDs when they match a synonym
  for (const token of rawTokens) {
    for (const [id, synonyms] of Object.entries(ALLERGY_SYNONYMS) as Array<
      [CommonAllergyId, string[]]
    >) {
      if (synonyms.some((syn) => token === syn || token.includes(syn) || syn.includes(token))) {
        blockedAllergenIds.add(id);
      }
    }
  }

  for (const id of blockedAllergenIds) {
    for (const syn of ALLERGY_SYNONYMS[id]) {
      blockedTokens.add(syn);
    }
  }

  return { blockedAllergenIds, blockedTokens: Array.from(blockedTokens) };
}

function dishMatchesAllergy(
  dish: MealCatalogItem,
  blockedAllergenIds: Set<CommonAllergyId>,
  blockedTokens: string[]
): boolean {
  for (const allergen of dish.allergens) {
    if (blockedAllergenIds.has(allergen)) return true;
  }
  if (blockedTokens.length === 0) return false;

  const haystack = [dish.name, dish.description, ...dish.ingredients]
    .join(' ')
    .toLowerCase();

  for (const token of blockedTokens) {
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const re = new RegExp(`\\b${escaped}\\b`, 'i');
    if (re.test(haystack)) return true;
  }
  return false;
}

function buildPrepNote(traits: DietTraits): string | undefined {
  const notes: string[] = [];
  if (traits.avoidSalt) notes.push('prepare with minimal or no added salt');
  if (traits.avoidOily) notes.push('use minimal or no oil/ghee');
  if (traits.avoidSpicy) notes.push('keep spice-free and mild');
  if (traits.avoidSugar) notes.push('do not add sugar, honey, or jaggery');
  if (notes.length === 0) return undefined;
  const joined = notes.join('; ');
  return `${joined.charAt(0).toUpperCase()}${joined.slice(1)}.`;
}

function buildMatchReason(dish: MealCatalogItem, traits: DietTraits): string {
  const reasons: string[] = [];
  if (traits.preferSoft && dish.soft) reasons.push('soft texture');
  if (traits.preferWarmFluids && dish.hydrating) reasons.push('supports daily fluids');
  if (traits.avoidOily && dish.lowFat) reasons.push('low-oil preparation');
  if (traits.avoidSugar && dish.lowSugar) reasons.push('no added sugar');
  if (traits.preferHighProtein && dish.highProtein) reasons.push('good protein');
  if (traits.preferHighFiber && dish.highFiber) reasons.push('gentle fiber');
  if (reasons.length === 0) {
    reasons.push(dish.soft ? 'gentle home-style meal' : 'light recovery option');
  }
  return `Fits confirmed guidance: ${reasons.slice(0, 3).join(', ')}.`;
}

export function getIndianMealIdeas(
  analysis: FoodGuideAnalysis,
  preference: DietPreference,
  selectedAllergies: CommonAllergyId[],
  customAllergyText: string
): IndianMealPlanBySlot | null {
  if (analysis.gateStatus !== 'ready') {
    return null;
  }

  const { traits } = analysis;
  const { blockedAllergenIds, blockedTokens } = expandBlockedAllergies(
    selectedAllergies,
    customAllergyText,
    traits
  );
  const prepNote = buildPrepNote(traits);

  const slots: MealSlot[] = ['breakfast', 'lunch', 'snack', 'dinner'];
  const result: IndianMealPlanBySlot = {
    breakfast: [],
    lunch: [],
    snack: [],
    dinner: [],
  };

  for (const slot of slots) {
    const eligible = INDIAN_MEAL_CATALOG.filter((dish) => {
      if (dish.slot !== slot) return false;
      if (preference === 'veg' && dish.isNonVeg) return false;
      if (traits.avoidOily && !dish.lowFat) return false;
      if (traits.avoidSugar && !dish.lowSugar) return false;
      if (traits.avoidRawOrCold && dish.rawOrCold) return false;
      if (traits.preferSoft && !dish.soft) return false;
      if (dishMatchesAllergy(dish, blockedAllergenIds, blockedTokens)) return false;
      return true;
    });

    const scored = eligible
      .map((dish) => {
        let score = 0;
        if (traits.preferSoft && dish.soft) score += 3;
        if (traits.preferWarmFluids && dish.hydrating) score += 3;
        if (traits.preferHighProtein && dish.highProtein) score += 2;
        if (traits.preferHighFiber && dish.highFiber) score += 2;
        if (dish.bland) score += 1;
        return { dish, score };
      })
      .sort((a, b) => b.score - a.score);

    let chosen: MealCatalogItem[];
    if (preference === 'non-veg') {
      const nonVeg = scored.filter((s) => s.dish.isNonVeg).map((s) => s.dish);
      const veg = scored.filter((s) => !s.dish.isNonVeg).map((s) => s.dish);
      chosen = [...nonVeg.slice(0, 1), ...veg.slice(0, 2)].slice(0, 3);
      if (chosen.length < 3) {
        const extra = nonVeg.slice(1, 3 - chosen.length + 1);
        chosen = [...chosen, ...extra].slice(0, 3);
      }
    } else {
      chosen = scored.slice(0, 3).map((s) => s.dish);
    }

    result[slot] = chosen.map((dish) => ({
      id: dish.id,
      slot: dish.slot,
      name: dish.name,
      description: dish.description,
      isNonVeg: dish.isNonVeg,
      prepNote,
      matchReason: buildMatchReason(dish, traits),
    }));
  }

  return result;
}
