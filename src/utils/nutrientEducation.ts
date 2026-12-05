import type { NutrientKey } from '../types/nutrition';

export interface NutrientTopFood {
  food: string;
  serving: string;
  amount: string;
}

export interface NutrientEducationalInfo {
  summary: string;
  benefits: string[];
  deficiencyNote: string;
  topFoods: NutrientTopFood[];
}

export const NUTRIENT_EDUCATION_MAP: Record<NutrientKey, NutrientEducationalInfo> = {
  fiber: {
    summary:
      'Dietary fiber feeds beneficial gut bacteria, slows glucose absorption after meals, and supports healthy cholesterol and satiety.',
    benefits: [
      'Blunts post-meal blood sugar spikes and improves insulin sensitivity',
      'Produces short-chain fatty acids (butyrate) that protect the colon lining',
      'Improves LDL cholesterol clearance and digestive regularity',
    ],
    deficiencyNote:
      'Low fiber intake often causes mid-afternoon energy crashes, slower digestion, and reduced gut microbiome diversity.',
    topFoods: [
      { food: 'Chia seeds', serving: '30g (2 tbsp)', amount: '10.3 g' },
      { food: 'Black beans (cooked)', serving: '170g (1 cup)', amount: '15.0 g' },
      { food: 'Raspberries', serving: '125g (1 cup)', amount: '8.0 g' },
      { food: 'Avocado', serving: '150g (1 medium)', amount: '10.0 g' },
    ],
  },
  sugarG: {
    summary:
      'Added sugar is tracked as an upper daily ceiling because excess free sugars drive glycemic volatility, visceral fat gain, and accelerated glycation.',
    benefits: [
      'Keeping added sugar low stabilizes energy and reduces hunger cravings',
      'Protects collagen, blood vessels, and liver insulin sensitivity over time',
      'Leaves caloric room for micronutrient-rich whole foods',
    ],
    deficiencyNote:
      'There is no physiological requirement for added sugar; lower intake supports cleaner metabolic health.',
    topFoods: [
      { food: 'Plain Greek yogurt + berries', serving: '200g + 80g', amount: '0 g added' },
      { food: 'Dark chocolate (85%+ cacao)', serving: '25g square', amount: '3.5 g added' },
      { food: 'Whole fruit (apple or orange)', serving: '150g fresh', amount: '0 g added' },
      { food: 'Roasted nuts & seeds', serving: '30g handful', amount: '0 g added' },
    ],
  },
  vitaminAMcg: {
    summary:
      'Vitamin A is essential for low-light vision, epithelial barrier integrity in skin and lungs, and balanced immune regulation.',
    benefits: [
      'Forms retinal in photoreceptor cells to maintain sharp night and color vision',
      'Keeps mucosal barriers in the respiratory and digestive tracts resilient',
      'Regulates gene expression for skin renewal and white blood cell function',
    ],
    deficiencyNote:
      'Because Vitamin A is fat-soluble and stored in the liver, chronic shortfalls show up gradually as dry skin, sluggish recovery, or impaired night vision.',
    topFoods: [
      { food: 'Beef liver (cooked)', serving: '85g', amount: '6,582 mcg' },
      { food: 'Sweet potato (baked)', serving: '150g', amount: '1,403 mcg' },
      { food: 'Spinach (cooked)', serving: '180g (1 cup)', amount: '943 mcg' },
      { food: 'Carrots (raw or lightly cooked)', serving: '120g', amount: '1,002 mcg' },
    ],
  },
  vitaminCMg: {
    summary:
      'Vitamin C is a critical water-soluble antioxidant and mandatory cofactor for collagen synthesis, immune defense, and non-heme iron absorption.',
    benefits: [
      'Drives collagen cross-linking for tendons, joints, blood vessels, and skin',
      'Protects immune cells from oxidative stress during hard training',
      'Triples absorption of plant-based iron when eaten in the same meal',
    ],
    deficiencyNote:
      'Water-soluble Vitamin C clears rapidly within 24 hours, so consistent daily intake from produce matters for tissue repair and gum/skin health.',
    topFoods: [
      { food: 'Red bell pepper (raw)', serving: '120g', amount: '152 mg' },
      { food: 'Kiwi', serving: '150g (2 fruit)', amount: '138 mg' },
      { food: 'Broccoli (lightly steamed)', serving: '150g', amount: '97 mg' },
      { food: 'Strawberries', serving: '150g (1 cup)', amount: '89 mg' },
    ],
  },
  vitaminDMcg: {
    summary:
      'Vitamin D functions as a steroid prohormone controlling calcium absorption, bone mineral density, muscle force production, and systemic immune tone.',
    benefits: [
      'Enables active calcium and phosphorus absorption for strong bones and teeth',
      'Supports muscle protein synthesis, mood regulation, and hormone balance',
      'Dampens excessive inflammatory signaling and supports respiratory resilience',
    ],
    deficiencyNote:
      'Vitamin D is stored across days in adipose and tissue pools; higher BMI increases volumetric distribution needs, making steady intake or sunlight crucial.',
    topFoods: [
      { food: 'Wild salmon (cooked)', serving: '120g fillet', amount: '17.0 mcg' },
      { food: 'Sardines (canned in oil)', serving: '100g', amount: '4.8 mcg' },
      { food: 'UV-exposed mushrooms', serving: '100g', amount: '10.0 mcg' },
      { food: 'Pasture-raised whole eggs', serving: '120g (2 large)', amount: '2.2 mcg' },
    ],
  },
  vitaminEMg: {
    summary:
      'Vitamin E is the body primary lipid-soluble antioxidant, shielding cell membranes and blood lipids from free-radical peroxidation.',
    benefits: [
      'Protects delicate cell membranes in muscles, nerves, and red blood cells',
      'Works synergistically with Vitamin C to recycle oxidized antioxidants',
      'Supports endothelial blood-vessel health and skin lipid protection',
    ],
    deficiencyNote:
      'Stored in fatty tissues over multiple days; low intake over weeks leaves cell membranes more vulnerable to oxidative exercise damage.',
    topFoods: [
      { food: 'Sunflower seeds (roasted)', serving: '30g (1 oz)', amount: '7.4 mg' },
      { food: 'Almonds', serving: '30g (23 nuts)', amount: '7.3 mg' },
      { food: 'Extra-virgin olive oil', serving: '15ml (1 tbsp)', amount: '2.2 mg' },
      { food: 'Avocado', serving: '150g (1 whole)', amount: '3.1 mg' },
    ],
  },
  vitaminKMcg: {
    summary:
      'Vitamin K activates proteins responsible for healthy blood coagulation and directs calcium into bone rather than arteries.',
    benefits: [
      'Activates osteocalcin to bind calcium into structural bone matrix',
      'Activates Matrix Gla Protein (MGP) to help prevent arterial calcification',
      'Maintains normal clotting factor synthesis in the liver',
    ],
    deficiencyNote:
      'Retained across several days in hepatic and tissue stores, though daily leafy greens keep vascular and bone-regulating proteins fully carboxylated.',
    topFoods: [
      { food: 'Kale (cooked)', serving: '130g (1 cup)', amount: '547 mcg' },
      { food: 'Spinach (raw)', serving: '60g (2 cups)', amount: '290 mcg' },
      { food: 'Broccoli (steamed)', serving: '150g', amount: '211 mcg' },
      { food: 'Natto / fermented soy', serving: '50g', amount: '500 mcg' },
    ],
  },
  vitaminB1Mg: {
    summary:
      'Thiamin (Vitamin B1) is required at the entry point of aerobic energy metabolism to turn carbohydrates into cellular ATP.',
    benefits: [
      'Powers pyruvate dehydrogenase so glucose efficiently produces energy',
      'Supports normal nerve impulse conduction and cardiac muscle function',
      'Demand scales directly with total caloric intake and athletic workload',
    ],
    deficiencyNote:
      'Because Thiamin is water-soluble with small body stores, diets high in refined sugar or intense training can rapidly increase requirements.',
    topFoods: [
      { food: 'Pork tenderloin (cooked)', serving: '120g', amount: '1.1 mg' },
      { food: 'Sunflower seeds', serving: '30g', amount: '0.45 mg' },
      { food: 'Black beans (cooked)', serving: '170g', amount: '0.42 mg' },
      { food: 'Rolled oats (dry)', serving: '60g', amount: '0.46 mg' },
    ],
  },
  vitaminB2Mg: {
    summary:
      'Riboflavin (Vitamin B2) forms the core coenzymes FAD and FMN that power the mitochondrial electron transport chain and antioxidant recycling.',
    benefits: [
      'Drives mitochondrial ATP generation from fats, carbs, and amino acids',
      'Helps regenerate glutathione to neutralize oxidative stress',
      'Needed to activate Vitamin B6 and folate into usable forms',
    ],
    deficiencyNote:
      'Daily intake is necessary; low B2 can slow energy production and reduce utilization of other B-vitamins.',
    topFoods: [
      { food: 'Beef liver', serving: '85g', amount: '2.9 mg' },
      { food: 'Plain yogurt / Greek yogurt', serving: '200g', amount: '0.52 mg' },
      { food: 'Whole eggs', serving: '120g (2 large)', amount: '0.51 mg' },
      { food: 'Almonds', serving: '30g', amount: '0.34 mg' },
    ],
  },
  vitaminB3Mg: {
    summary:
      'Niacin (Vitamin B3) builds NAD+ and NADP+, foundational coenzymes involved in over 400 cellular energy, DNA repair, and metabolic reactions.',
    benefits: [
      'Sustains cellular NAD+ pools critical for mitochondrial energy and DNA repair',
      'Supports healthy lipid metabolism and vascular blood flow',
      'Assists recovery during high caloric turnover and resistance exercise',
    ],
    deficiencyNote:
      'Daily intake supports steady NAD+ turnover, while diets low in protein and whole grains risk suboptimal cellular energy output.',
    topFoods: [
      { food: 'Chicken breast (grilled)', serving: '150g', amount: '19.5 mg' },
      { food: 'Yellowfin tuna (cooked)', serving: '120g', amount: '24.6 mg' },
      { food: 'Peanuts (roasted)', serving: '30g', amount: '4.3 mg' },
      { food: 'Brown rice (cooked)', serving: '195g (1 cup)', amount: '5.2 mg' },
    ],
  },
  vitaminB5Mg: {
    summary:
      'Pantothenic Acid (Vitamin B5) synthesizes Coenzyme A (CoA), the central metabolic hub for burning fatty acids, making hormones, and rebuilding tissues.',
    benefits: [
      'Essential for Coenzyme A formation to oxidize fats and carbs for fuel',
      'Supports adrenal stress-hormone synthesis and neurotransmitter production',
      'Contributes to red blood cell integrity and cholesterol transport',
    ],
    deficiencyNote:
      'Widely distributed in minimally processed foods; ultra-processed diets lose significant B5 during milling and refining.',
    topFoods: [
      { food: 'Shiitake mushrooms (cooked)', serving: '145g', amount: '5.2 mg' },
      { food: 'Avocado', serving: '150g', amount: '2.1 mg' },
      { food: 'Salmon (cooked)', serving: '120g', amount: '1.9 mg' },
      { food: 'Whole eggs', serving: '120g (2 large)', amount: '1.5 mg' },
    ],
  },
  vitaminB6Mg: {
    summary:
      'Vitamin B6 governs amino acid metabolism, hemoglobin formation, and synthesis of serotonin, dopamine, and GABA neurotransmitters.',
    benefits: [
      'Required in higher amounts when protein intake rises to process amino acids',
      'Supports deep sleep and mood via neurotransmitter conversion',
      'Helps convert stored muscle glycogen into fuel during workouts',
    ],
    deficiencyNote:
      'High-protein diets without B6-rich meats, fish, or plants can tighten your daily margin quickly.',
    topFoods: [
      { food: 'Chickpeas (cooked)', serving: '165g (1 cup)', amount: '1.1 mg' },
      { food: 'Wild salmon', serving: '120g', amount: '0.8 mg' },
      { food: 'Chicken breast', serving: '150g', amount: '0.9 mg' },
      { food: 'Banana', serving: '120g (1 medium)', amount: '0.44 mg' },
    ],
  },
  vitaminB7Mcg: {
    summary:
      'Biotin (Vitamin B7) serves as a carboxylase cofactor regulating fatty acid synthesis, blood sugar production, and keratin structure in hair and nails.',
    benefits: [
      'Supports structural protein formation for strong hair, skin, and nails',
      'Assists gluconeogenesis and amino acid catabolism between meals',
      'Maintains nerve health and cellular signaling efficiency',
    ],
    deficiencyNote:
      'Daily intake keeps metabolic carboxylases active; raw egg whites contain avidin which blocks biotin unless cooked.',
    topFoods: [
      { food: 'Whole eggs (cooked)', serving: '120g (2 large)', amount: '20 mcg' },
      { food: 'Beef liver', serving: '85g', amount: '31 mcg' },
      { food: 'Salmon (cooked)', serving: '120g', amount: '6 mcg' },
      { food: 'Sweet potato', serving: '150g', amount: '4.5 mcg' },
    ],
  },
  vitaminB9Mcg: {
    summary:
      'Folate (Vitamin B9) drives DNA replication, red blood cell production, and methylation cycles that keep homocysteine in a healthy range.',
    benefits: [
      'Mandatory for synthesizing new DNA and rapidly dividing immune and muscle cells',
      'Works with Vitamin B12 to support cardiovascular homocysteine balance',
      'Supports cognitive focus and healthy red blood cell oxygen delivery',
    ],
    deficiencyNote:
      'Body folate turns over quickly, so eating dark leafy greens or legumes daily keeps methylation running smoothly.',
    topFoods: [
      { food: 'Lentils (cooked)', serving: '198g (1 cup)', amount: '358 mcg' },
      { food: 'Spinach (cooked)', serving: '180g (1 cup)', amount: '263 mcg' },
      { food: 'Asparagus (steamed)', serving: '135g', amount: '200 mcg' },
      { food: 'Avocado', serving: '150g', amount: '121 mcg' },
    ],
  },
  vitaminB12Mcg: {
    summary:
      'Vitamin B12 protects nerve myelin sheaths, drives red blood cell maturation, and completes cellular methylation alongside folate.',
    benefits: [
      'Maintains nerve conduction velocity and long-term neurological resilience',
      'Prevents megaloblastic anemia so oxygen transport stays high in training',
      'Stored in the liver for slow release across weeks',
    ],
    deficiencyNote:
      'Mainly found in animal foods or fortified products/supplements; vegan or mostly plant-based diets require targeted fortification or supplementation.',
    topFoods: [
      { food: 'Clams / mussels (cooked)', serving: '85g', amount: '84.0 mcg' },
      { food: 'Beef liver', serving: '85g', amount: '70.7 mcg' },
      { food: 'Wild salmon', serving: '120g', amount: '4.8 mcg' },
      { food: 'Greek yogurt (plain)', serving: '200g', amount: '1.5 mcg' },
    ],
  },
  calciumMg: {
    summary:
      'Calcium builds skeletal strength and acts as the instantaneous trigger for muscle contraction, nerve signaling, and heart rhythm.',
    benefits: [
      'Maintains bone mineral density under resistance training load',
      'Triggers actin-myosin cross-bridging for every muscle contraction',
      'Supports vascular tone, hormone secretion, and blood clotting',
    ],
    deficiencyNote:
      'When dietary calcium falls short, the body pulls calcium from bone stores to maintain tight blood concentrations.',
    topFoods: [
      { food: 'Plain Greek yogurt / kefir', serving: '200g', amount: '240 mg' },
      { food: 'Sardines (with bones)', serving: '100g', amount: '382 mg' },
      { food: 'Firm tofu (calcium-set)', serving: '150g', amount: '525 mg' },
      { food: 'Collard greens / kale (cooked)', serving: '150g', amount: '220 mg' },
    ],
  },
  ironMg: {
    summary:
      'Iron sits at the center of hemoglobin and myoglobin to carry oxygen to working muscles and power mitochondrial electron transport.',
    benefits: [
      'Delivers oxygen from lungs to brain and working skeletal muscle',
      'Powers cytochrome enzymes needed for sustained aerobic endurance',
      'Supports immune cell proliferation and cognitive alertness',
    ],
    deficiencyNote:
      'Even mild iron depletion reduces VO2 max and energy well before clinical anemia develops; pair plant iron with Vitamin C.',
    topFoods: [
      { food: 'Oysters / clams (cooked)', serving: '85g', amount: '8.0 mg' },
      { food: 'Lean beef sirloin', serving: '150g', amount: '3.9 mg' },
      { food: 'Lentils (cooked)', serving: '198g (1 cup)', amount: '6.6 mg' },
      { food: 'Pumpkin seeds', serving: '30g', amount: '2.5 mg' },
    ],
  },
  magnesiumMg: {
    summary:
      'Magnesium stabilizes ATP and acts as a cofactor in over 300 enzymatic reactions governing muscle relaxation, sleep architecture, and insulin action.',
    benefits: [
      'Activates cellular energy (every ATP molecule binds a magnesium ion)',
      'Promotes parasympathetic nervous system calm and deeper restorative sleep',
      'Reduces exercise-induced cramping and supports insulin sensitivity',
    ],
    deficiencyNote:
      'Sweat loss during gym sessions and higher body mass both raise daily magnesium requirements.',
    topFoods: [
      { food: 'Pumpkin seeds', serving: '30g (1 oz)', amount: '168 mg' },
      { food: 'Spinach (cooked)', serving: '180g (1 cup)', amount: '157 mg' },
      { food: 'Almonds', serving: '30g', amount: '80 mg' },
      { food: 'Black beans (cooked)', serving: '172g (1 cup)', amount: '120 mg' },
    ],
  },
  phosphorusMg: {
    summary:
      'Phosphorus combines with calcium to mineralize bones and forms the phosphate backbone of ATP, DNA, and cell membranes.',
    benefits: [
      'Builds high-energy ATP and creatine phosphate for explosive gym power',
      'Forms phospholipid bilayers around every cell and mitochondrion',
      'Buffers acid-base balance in blood and muscles during intense sets',
    ],
    deficiencyNote:
      'Abundant in high-protein whole foods; prioritizing natural whole-food sources avoids poorly regulated phosphate food additives.',
    topFoods: [
      { food: 'Wild salmon', serving: '150g', amount: '380 mg' },
      { food: 'Greek yogurt', serving: '200g', amount: '270 mg' },
      { food: 'Lentils (cooked)', serving: '198g', amount: '356 mg' },
      { food: 'Chicken breast', serving: '150g', amount: '330 mg' },
    ],
  },
  potassiumMg: {
    summary:
      'Potassium is the primary intracellular electrolyte regulating blood pressure, nerve firing, muscle glycogen storage, and fluid balance.',
    benefits: [
      'Counterbalances dietary sodium to keep resting blood pressure healthy',
      'Maintains electrical membrane gradients for clean nerve and heart signals',
      'Replaces electrolyte losses from sweat during hard training',
    ],
    deficiencyNote:
      'Modern diets often under-deliver potassium relative to sodium; adding potatoes, greens, legumes, and fruit closes the gap fast.',
    topFoods: [
      { food: 'Baked potato (with skin)', serving: '200g', amount: '950 mg' },
      { food: 'Avocado', serving: '150g', amount: '728 mg' },
      { food: 'Spinach (cooked)', serving: '180g', amount: '839 mg' },
      { food: 'White beans / lentils (cooked)', serving: '180g', amount: '820 mg' },
    ],
  },
  sodiumMg: {
    summary:
      'Sodium maintains extracellular fluid volume and nerve impulses, and is tracked here as an upper ceiling to protect vascular blood pressure.',
    benefits: [
      'Necessary in measured amounts for hydration and gym sweat replacement',
      'Keeping daily intake under ceiling lowers long-term arterial stiffness',
      'Balancing sodium with generous potassium improves electrolyte ratio',
    ],
    deficiencyNote:
      'Excess sodium usually comes from restaurant sauces, cured cheeses, and packaged snacks rather than whole foods.',
    topFoods: [
      { food: 'Fresh herbs, lemon, garlic (low-Na seasoning)', serving: 'meal', amount: '<10 mg' },
      { food: 'Unprocessed meats & fish', serving: '150g', amount: '70-110 mg' },
      { food: 'Steamed vegetables & tubers', serving: '200g', amount: '15-40 mg' },
      { food: 'Plain oats & fruit', serving: '150g', amount: '<10 mg' },
    ],
  },
  zincMg: {
    summary:
      'Zinc drives immune surveillance, protein synthesis, testosterone and hormone signaling, wound healing, and taste perception.',
    benefits: [
      'Accelerates soft-tissue repair and protein translation after workouts',
      'Supports antiviral T-cell immunity and barrier health',
      'Forms zinc-finger transcription proteins required for healthy gene repair',
    ],
    deficiencyNote:
      'Training increases zinc losses in sweat; low zinc can blunt immune recovery and slow tissue repair.',
    topFoods: [
      { food: 'Oysters (cooked)', serving: '85g', amount: '32.0 mg' },
      { food: 'Beef chuck / sirloin (cooked)', serving: '150g', amount: '7.5 mg' },
      { food: 'Pumpkin seeds', serving: '30g', amount: '2.2 mg' },
      { food: 'Chickpeas (cooked)', serving: '165g', amount: '2.5 mg' },
    ],
  },
  copperMcg: {
    summary:
      'Copper powers cytochrome c oxidase in mitochondria, builds collagen and elastin cross-links, and enables normal iron mobilization.',
    benefits: [
      'Required for the final step of mitochondrial oxygen energy generation',
      'Powers lysyl oxidase to keep blood vessels and ligaments strong',
      'Partners with superoxide dismutase to protect cells against oxidative damage',
    ],
    deficiencyNote:
      'High-dose zinc supplementation without copper can deplete copper stores over time; balance zinc and copper intake.',
    topFoods: [
      { food: 'Beef liver', serving: '85g', amount: '12,400 mcg' },
      { food: 'Dark chocolate (85%)', serving: '30g', amount: '530 mcg' },
      { food: 'Cashews', serving: '30g', amount: '620 mcg' },
      { food: 'Shiitake mushrooms (cooked)', serving: '145g', amount: '1,300 mcg' },
    ],
  },
  manganeseMg: {
    summary:
      'Manganese activates mitochondrial superoxide dismutase (MnSOD), protecting mitochondria from reactive oxygen species generated during metabolism.',
    benefits: [
      'Neutralizes mitochondrial free radicals produced during aerobic exercise',
      'Supports cartilage proteoglycan synthesis for healthy joints',
      'Assists amino acid and carbohydrate processing enzymes',
    ],
    deficiencyNote:
      'Abundant in minimally processed whole grains, nuts, tea, and leafy greens.',
    topFoods: [
      { food: 'Mussels (cooked)', serving: '85g', amount: '5.8 mg' },
      { food: 'Hazelnuts / pecans', serving: '30g', amount: '1.6 mg' },
      { food: 'Rolled oats (dry)', serving: '60g', amount: '2.2 mg' },
      { food: 'Pineapple', serving: '165g (1 cup)', amount: '1.5 mg' },
    ],
  },
  seleniumMcg: {
    summary:
      'Selenium integrates directly into selenoproteins that convert thyroid hormone (T4 to active T3) and power glutathione peroxidase antioxidant defense.',
    benefits: [
      'Regulates active thyroid hormone metabolism and resting metabolic rate',
      'Protects tissues via glutathione peroxidase antioxidant enzymes',
      'Supports viral defense and male/female reproductive health',
    ],
    deficiencyNote:
      'Even 1-2 Brazil nuts easily cover daily needs, while excessive supplemental selenium above 400 mcg/day should be avoided.',
    topFoods: [
      { food: 'Brazil nuts', serving: '1-2 nuts (8g)', amount: '95-150 mcg' },
      { food: 'Yellowfin tuna (cooked)', serving: '100g', amount: '92 mcg' },
      { food: 'Sardines', serving: '100g', amount: '53 mcg' },
      { food: 'Whole eggs', serving: '120g (2 large)', amount: '31 mcg' },
    ],
  },
  iodineMcg: {
    summary:
      'Iodine is the essential building block of thyroid hormones T3 and T4, which set whole-body metabolic rate, body temperature, and brain energy.',
    benefits: [
      'Mandatory substrate for thyroid hormone synthesis',
      'Sustains basal metabolic rate, thermoregulation, and cognitive clarity',
      'Important to track cleanly if cooking exclusively with uniodized sea salt',
    ],
    deficiencyNote:
      'People avoiding iodized salt and seafood commonly run low in iodine without noticing until thyroid efficiency dips.',
    topFoods: [
      { food: 'Dried nori / kelp seaweed', serving: '5g sheets', amount: '110-250 mcg' },
      { food: 'Atlantic cod (baked)', serving: '120g', amount: '158 mcg' },
      { food: 'Plain Greek yogurt', serving: '200g', amount: '75 mcg' },
      { food: 'Whole eggs', serving: '120g (2 large)', amount: '52 mcg' },
    ],
  },
  chromiumMcg: {
    summary:
      'Chromium enhances insulin receptor signaling to support clean post-meal glucose uptake into muscle cells.',
    benefits: [
      'Potentiates insulin action for smoother carbohydrate disposal',
      'Helps support lipid and macronutrient metabolism',
      'Best obtained consistently from whole grains, crucifers, and lean proteins',
    ],
    deficiencyNote:
      'Refined sugars increase urinary chromium excretion, making whole-food diets helpful for preservation.',
    topFoods: [
      { food: 'Broccoli (steamed)', serving: '150g', amount: '19 mcg' },
      { food: 'Barley / whole oats', serving: '60g dry', amount: '14 mcg' },
      { food: 'Green beans', serving: '150g', amount: '4 mcg' },
      { food: 'Lean turkey / beef', serving: '150g', amount: '4 mcg' },
    ],
  },
  molybdenumMcg: {
    summary:
      'Molybdenum activates detoxifying oxidase enzymes that clear sulfites, purines, and cellular metabolic byproducts safely.',
    benefits: [
      'Activates sulfite oxidase to clear sulfur-amino byproducts safely',
      'Powers xanthine and aldehyde oxidases in liver detoxification pathways',
      'Maintains balanced uric acid and amino acid clearance',
    ],
    deficiencyNote:
      'Legumes and whole grains naturally cover daily needs reliably when included regularly.',
    topFoods: [
      { food: 'Black-eyed peas / lentils (cooked)', serving: '170g', amount: '148 mcg' },
      { food: 'Lima beans / chickpeas (cooked)', serving: '170g', amount: '104 mcg' },
      { food: 'Rolled oats', serving: '60g dry', amount: '35 mcg' },
      { food: 'Plain yogurt', serving: '200g', amount: '11 mcg' },
    ],
  },
};
