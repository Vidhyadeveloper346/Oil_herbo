import {
  MarketPriceRecord,
  ProductPackageRecord,
  ProductRecord,
  StoreSettingsRecord,
} from '../types.ts';
import { ENV } from '../config/env.ts';

export function buildSeedData() {
  const now = new Date().toISOString();

  const products: ProductRecord[] = [
    {
      id: 'prod_groundnut',
      slug: 'groundnut-oil',
      name: 'Groundnut Oil',
      nameTa: 'கடலை எண்ணெய்',
      category: 'Cooking Oil',
      description:
        'Single-origin groundnut kernels cleaned, sun-checked, and gently pressed to retain natural nutty aroma and golden clarity suited for everyday frying, sautéing, and regional cooking.',
      descriptionTa:
        'தேர்ந்தெடுக்கப்பட்ட நிலக்கடலை பருப்புகளை சுத்தப்படுத்தி, இயற்கையான நறுமணமும் பொன்னிறத் தெளிவும் பாதுகாக்கப்படும் வகையில் அரைத்த சமையல் எண்ணெய்.',
      extractionMethod: 'Traditional Chekku (Wood-Pressed)',
      extractionMethodTa: 'பாரம்பரிய செக்கு (மரச்செக்கு)',
      culinaryNotes: 'Suitable for shallow frying, deep frying, tempering, and daily household dishes.',
      culinaryNotesTa: 'வறுவல், பொரியல், தாளிப்பு மற்றும் அன்றாட சமையலுக்கு ஏற்றது.',
      storageNotes: 'Store sealed in a cool, dry cabinet away from direct sunlight and stove heat.',
      storageNotesTa: 'சூரிய ஒளி மற்றும் அடுப்பு வெப்பம் படாத குளிர்ந்த, உலர்ந்த இடத்தில் மூடி வைக்கவும்.',
      commodityKeyword: 'Groundnut Oil',
      densityKgPerLitre: 0.914,
      imageUrl: '/src/assets/images/oil_groundnut_1798596417628.jpg',
      visualKey: 'groundnut',
      featured: true,
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prod_sesame',
      slug: 'sesame-oil',
      name: 'Sesame Oil',
      nameTa: 'நல்லெண்ணெய்',
      category: 'Cooking Oil',
      description:
        'Rich amber sesame cooking oil extracted slowly from cleaned sesame seeds for a balanced, savoury kitchen profile. Filtered gently and packed in food-grade containers.',
      descriptionTa:
        'சுத்தப்படுத்தப்பட்ட எள் விதைகளிலிருந்து மெதுவாகப் பிழிந்தெடுக்கப்பட்ட ஆழ்ந்த பொன்னிற சமையல் நல்லெண்ணெய். வடிகட்டப்பட்டு உணவுப் பாதுகாப்பான பாட்டில்களில் நிரப்பப்படுகிறது.',
      extractionMethod: 'Traditional Chekku (Wood-Pressed)',
      extractionMethodTa: 'பாரம்பரிய செக்கு (மரச்செக்கு)',
      culinaryNotes: 'Ideal for chutneys, stir-fries, pickles, gravies, and finishing cooked dishes.',
      culinaryNotesTa: 'சட்னி, ஊறுகாய், குழம்பு, பொரியல் மற்றும் சமையல் தாளிப்புகளுக்கு சிறந்தது.',
      storageNotes: 'Keep tightly capped at room temperature away from moisture.',
      storageNotesTa: 'ஈரப்பதம் இல்லாத அறை வெப்பநிலையில் இறுக்கமாக மூடி பாதுகாக்கவும்.',
      commodityKeyword: 'Gingelly Oil',
      densityKgPerLitre: 0.919,
      imageUrl: '/src/assets/images/oil_sesame_1798596419574.jpg',
      visualKey: 'sesame',
      featured: true,
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prod_coconut',
      slug: 'coconut-oil',
      name: 'Coconut Oil',
      nameTa: 'தேங்காய் எண்ணெய்',
      category: 'Cooking Oil',
      description:
        'Clear culinary coconut oil milled from dried white copra selected for low moisture and clean aroma. Carefully filtered and sealed for consistent kitchen performance.',
      descriptionTa:
        'குறைந்த ஈரப்பதமும் சுத்தமான நறுமணமும் கொண்ட உலர்ந்த தேங்காய் கொப்பரையிலிருந்து தயாரிக்கப்படும் தெளிவான சமையல் தேங்காய் எண்ணெய்.',
      extractionMethod: 'Traditional Chekku (Wood-Pressed)',
      extractionMethodTa: 'பாரம்பரிய செக்கு (மரச்செக்கு)',
      culinaryNotes: 'Well suited for coastal curries, vegetable stir-fries, baking, and gentle sautéing.',
      culinaryNotesTa: 'குழம்புகள், காய்கறி வறுவல், பேக்கிங் மற்றும் மென்மையான சமையலுக்கு ஏற்றது.',
      storageNotes: 'May naturally solidify below 24°C. Place container in warm water briefly to liquefy.',
      storageNotesTa: '24°C-க்குக் கீழே இயற்கையாக உறையும். வெதுவெதுப்பான நீரில் வைத்தால் மீண்டும் திரவமாகும்.',
      commodityKeyword: 'Coconut Oil',
      densityKgPerLitre: 0.924,
      imageUrl: '/src/assets/images/oil_coconut_1798596417105.jpg',
      visualKey: 'coconut',
      featured: true,
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prod_sunflower',
      slug: 'sunflower-oil',
      name: 'Sunflower Oil',
      nameTa: 'சூரியகாந்தி எண்ணெய்',
      category: 'Cooking Oil',
      description:
        'Light, pale-gold sunflower cooking oil processed in modern food-grade equipment with multi-stage filtration for a clean, neutral taste that keeps ingredients centre stage.',
      descriptionTa:
        'நவீன உணவுத் தர இயந்திரங்களில் பலகட்ட வடிகட்டலுடன் தயாரிக்கப்பட்ட லேசான பொன்னிற சூரியகாந்தி சமையல் எண்ணெய்.',
      extractionMethod: 'Modern Controlled Extraction',
      extractionMethodTa: 'நவீன கட்டுப்படுத்தப்பட்ட பிரித்தெடுப்பு',
      culinaryNotes: 'Neutral flavour ideal for everyday cooking, shallow frying, marinades, and baking.',
      culinaryNotesTa: 'அன்றாட சமையல், வறுவல், பேக்கிங் மற்றும் அனைத்து உணவு வகைகளுக்கும் ஏற்றது.',
      storageNotes: 'Store closed away from direct light to preserve freshness and colour.',
      storageNotesTa: 'தரத்தையும் நிறத்தையும் காக்க நேரடி ஒளி படாமல் மூடி வைக்கவும்.',
      commodityKeyword: 'Sunflower Oil',
      densityKgPerLitre: 0.918,
      imageUrl: '/src/assets/images/oil_sunflower_1798596419677.jpg',
      visualKey: 'sunflower',
      featured: true,
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prod_rice_bran',
      slug: 'rice-bran-oil',
      name: 'Rice Bran Oil',
      nameTa: 'அரிசி தவிடு எண்ணெய்',
      category: 'Cooking Oil',
      description:
        'Mild, golden cooking oil derived from the outer brown layer of paddy grain using modern controlled extraction and physical filtration for smooth, versatile high-heat cooking.',
      descriptionTa:
        'நவீன கட்டுப்படுத்தப்பட்ட பிரித்தெடுப்பு மற்றும் வடிகட்டல் முறையில் நெல் தவிடிலிருந்து தயாரிக்கப்படும் மென்மையான பொன்னிற சமையல் எண்ணெய்.',
      extractionMethod: 'Modern Controlled Extraction',
      extractionMethodTa: 'நவீன கட்டுப்படுத்தப்பட்ட பிரித்தெடுப்பு',
      culinaryNotes: 'Designed for high-temperature stir-frying, roasting, and neutral daily meal preparation.',
      culinaryNotesTa: 'அதிக வெப்ப சமையல், வறுவல் மற்றும் அன்றாட சமையலுக்கு ஏற்றது.',
      storageNotes: 'Keep tightly sealed in a cool pantry away from strong kitchen odours.',
      storageNotesTa: 'குளிர்ந்த சமையலறை அலமாரியில் இறுக்கமாக மூடி பாதுகாக்கவும்.',
      commodityKeyword: 'Rice Bran Oil',
      densityKgPerLitre: 0.917,
      imageUrl: '',
      visualKey: 'rice-bran',
      featured: true,
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prod_mustard',
      slug: 'mustard-oil',
      name: 'Mustard Oil',
      nameTa: 'கடுகு எண்ணெய்',
      category: 'Cooking Oil',
      description:
        'Aromatic honey-gold mustard cooking oil pressed from cleaned brown and yellow mustard seeds, offering a distinctive pungent warmth favoured across regional Indian kitchens.',
      descriptionTa:
        'சுத்தப்படுத்தப்பட்ட பழுப்பு மற்றும் மஞ்சள் கடுகு விதைகளிலிருந்து தயாரிக்கப்பட்ட நறுமணமிக்க தேன்-பொன்னிற கடுகு சமையல் எண்ணெய்.',
      extractionMethod: 'Traditional Chekku / Cold-Pressed',
      extractionMethodTa: 'பாரம்பரிய செக்கு / குளிர் அழுத்தம்',
      culinaryNotes: 'Preferred for pickling, tadka, curries, and traditional pan-fried preparations.',
      culinaryNotesTa: 'ஊறுகாய், தாளிப்பு, குழம்புகள் மற்றும் பாரம்பரிய வறுவல்களுக்கு ஏற்றது.',
      storageNotes: 'Store in a tightly closed bottle out of direct sunlight.',
      storageNotesTa: 'நேரடி சூரிய ஒளி படாமல் இறுக்கமாக மூடிய பாட்டிலில் வைக்கவும்.',
      commodityKeyword: 'Mustard Oil',
      densityKgPerLitre: 0.915,
      imageUrl: '/src/assets/images/oil_mustard_1798596419077.jpg',
      visualKey: 'mustard',
      featured: true,
      active: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  const basePricing: Record<string, Array<{ label: '500 ml' | '1 L' | '2 L' | '5 L'; vol: number; price: number; stock: number; code: string }>> = {
    prod_groundnut: [
      { label: '500 ml', vol: 0.5, price: 195, stock: 60, code: 'GN-500' },
      { label: '1 L', vol: 1, price: 375, stock: 95, code: 'GN-1L' },
      { label: '2 L', vol: 2, price: 735, stock: 42, code: 'GN-2L' },
      { label: '5 L', vol: 5, price: 1790, stock: 20, code: 'GN-5L' },
    ],
    prod_sesame: [
      { label: '500 ml', vol: 0.5, price: 240, stock: 50, code: 'SS-500' },
      { label: '1 L', vol: 1, price: 465, stock: 74, code: 'SS-1L' },
      { label: '2 L', vol: 2, price: 910, stock: 28, code: 'SS-2L' },
      { label: '5 L', vol: 5, price: 2225, stock: 12, code: 'SS-5L' },
    ],
    prod_coconut: [
      { label: '500 ml', vol: 0.5, price: 185, stock: 58, code: 'CC-500' },
      { label: '1 L', vol: 1, price: 355, stock: 80, code: 'CC-1L' },
      { label: '2 L', vol: 2, price: 695, stock: 30, code: 'CC-2L' },
      { label: '5 L', vol: 5, price: 1690, stock: 14, code: 'CC-5L' },
    ],
    prod_sunflower: [
      { label: '500 ml', vol: 0.5, price: 115, stock: 90, code: 'SF-500' },
      { label: '1 L', vol: 1, price: 215, stock: 140, code: 'SF-1L' },
      { label: '2 L', vol: 2, price: 420, stock: 65, code: 'SF-2L' },
      { label: '5 L', vol: 5, price: 1020, stock: 34, code: 'SF-5L' },
    ],
    prod_rice_bran: [
      { label: '500 ml', vol: 0.5, price: 120, stock: 68, code: 'RB-500' },
      { label: '1 L', vol: 1, price: 225, stock: 110, code: 'RB-1L' },
      { label: '2 L', vol: 2, price: 440, stock: 52, code: 'RB-2L' },
      { label: '5 L', vol: 5, price: 1075, stock: 26, code: 'RB-5L' },
    ],
    prod_mustard: [
      { label: '500 ml', vol: 0.5, price: 150, stock: 45, code: 'MS-500' },
      { label: '1 L', vol: 1, price: 285, stock: 64, code: 'MS-1L' },
      { label: '2 L', vol: 2, price: 555, stock: 8, code: 'MS-2L' },
      { label: '5 L', vol: 5, price: 1350, stock: 16, code: 'MS-5L' },
    ],
  };

  const packages: ProductPackageRecord[] = [];
  for (const product of products) {
    const tiers = basePricing[product.id] || [];
    for (const tier of tiers) {
      packages.push({
        id: `pkg_${tier.code.toLowerCase()}`,
        productId: product.id,
        label: tier.label,
        volumeLitres: tier.vol,
        sku: `NAT-${tier.code}`,
        sellingPriceInr: tier.price,
        stock: tier.stock,
        lowStockThreshold: 10,
        active: true,
        createdAt: now,
        updatedAt: now,
      });
    }
  }

  // Market reference prices MUST NEVER be fabricated as live prices.
  // They start explicitly as "unavailable" until fetched from a real API or entered manually by an admin.
  const marketPrices: MarketPriceRecord[] = products.map((product) => ({
    id: `mkt_${product.id}`,
    productId: product.id,
    commodityName: product.commodityKeyword,
    status: 'unavailable',
    pricePerLitreInr: null,
    rawPrice: null,
    rawUnit: '',
    conversionFactorNote: `Density factor: ${product.densityKgPerLitre} kg/L`,
    marketLocation: '',
    market: '',
    district: '',
    state: '',
    variety: '',
    grade: '',
    minPrice: null,
    maxPrice: null,
    modalPrice: null,
    isRawCommodity: false,
    sourceName: 'AGMARKNET / data.gov.in',
    sourceType: 'none',
    arrivalDate: '',
    lastFetchedAt: null,
    lastVerifiedAt: null,
    note: 'Live market price feed is not configured yet. Set DATA_GOV_IN_API_KEY on the server or enter a verified manual fallback in the Admin Dashboard.',
    updatedAt: now,
  }));

  const settings: StoreSettingsRecord = {
    id: 'default',
    deliveryChargeInr: ENV.DELIVERY_CHARGE_INR,
    freeDeliveryThresholdInr: ENV.FREE_DELIVERY_THRESHOLD_INR,
    companyAddressPlaceholder: '[Manufacturing Facility Address — Edit in Admin Settings]',
    companyPhonePlaceholder: '[Official Phone Number — Edit in Admin Settings]',
    companyEmailPlaceholder: '[Official Email Address — Edit in Admin Settings]',
    companyHoursPlaceholder: '[Monday–Saturday, Business Hours — Edit in Admin Settings]',
    companyRegistrationPlaceholder: '[FSSAI / GST Registration Details — Edit in Admin Settings]',
    updatedAt: now,
  };

  return { products, packages, marketPrices, settings };
}
