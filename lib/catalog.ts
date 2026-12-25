import type {
  Audience,
  Category,
  DealMood,
  PriceHistory,
  Product,
  ProductTag,
  StoreOffer,
} from './types'
import { isStoreId, STORES, type StoreId } from './stores'
import { clamp } from './format'

export interface CatalogSeed {
  id: string
  title: string
  brand: string
  category: Category
  audience: Audience
  description: string
  image: string
  mrp: number
  price: number
  rating: number
  reviews: number
  stores: StoreId[]
  cashback?: number
  mood?: DealMood
  tags?: ProductTag[]
  highlight?: string
}

export const DEAL_MOOD_META: Record<DealMood, { label: string; hint: string; tone: 'brand' | 'rose' | 'amber' }> = {
  loot: {
    label: 'Asli Loot Deal',
    hint: 'Current price is genuinely below its recent average — a real saving worth grabbing.',
    tone: 'brand',
  },
  fake: {
    label: 'Fake Discount Alert',
    hint: 'The MRP looks inflated. Judge this deal by the final price, not the crossed-out number.',
    tone: 'rose',
  },
  wait: {
    label: 'Price High - Wait',
    hint: 'This price is above its recent low. Set a price alert and we will ping you when it drops.',
    tone: 'amber',
  },
}

const BANK_OFFERS: Record<StoreId, string[]> = {
  amazon: ['10% instant discount with HDFC Bank Credit Cards', 'No-cost EMI on orders above ₹5,000', '5% cashback on Amazon Pay ICICI Card'],
  flipkart: ['10% instant discount with Axis Bank Credit Cards', 'No-cost EMI available on select cards', '5% cashback with Flipkart Axis Card'],
  myntra: ['Extra 10% off with Myntra Kotak Credit Card', 'Buy 2 get extra 15% off on fashion', 'No-cost EMI on orders above ₹3,000'],
  meesho: ['Extra 5% off on prepaid orders', 'Flat ₹50 off with UPI on first order', 'Free delivery on orders above ₹499'],
  ajio: ['Extra 15% off on Ajio Luxe with ICICI Cards', 'Additional 5% off on 3+ items', 'No-cost EMI on orders above ₹2,500'],
  shopsy: ['Extra 5% off on prepaid orders', 'Lowest prices with free delivery', 'Flat ₹30 off on UPI payments'],
  croma: ['10% instant discount with HDFC Bank Cards', 'No-cost EMI up to 12 months', '₹1,000 off on exchange of old appliance'],
  tatacliq: ['Extra 10% off with Tata Neu Infinity Card', 'No-cost EMI on orders above ₹5,000', 'Additional 5% NeuCoins on every order'],
  nykaa: ['Extra 10% off with Nykaa ICICI Credit Card', 'Free gift on orders above ₹1,299', 'No-cost EMI on orders above ₹2,000'],
  mamaearth: ['Extra 10% off on orders above ₹999', 'Free travel-size gift with every order', '5% cashback on prepaid orders'],
  shyaway: ['Extra 10% off on first order', 'Free shipping on orders above ₹1,499', 'No-cost EMI on orders above ₹3,000'],
  boat: ['Extra ₹200 off with boAt Axis Card', 'No-cost EMI on orders above ₹2,000', 'Free shipping on all prepaid orders'],
}

const DELIVERY = ['Free delivery in 2-3 days', 'Free delivery by tomorrow', 'Same-day delivery available', 'Free delivery in 3-5 days']

function hash(str: string) {
  let h = 2166136261
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32(seed: number) {
  let a = seed
  return () => {
    a |= 0
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function priceStep(price: number) {
  if (price >= 20000) return 100
  if (price >= 1000) return 10
  if (price >= 300) return 5
  return 1
}

function roundTo(value: number, step: number) {
  return Math.max(step, Math.round(value / step) * step)
}

function buildOffers(seed: CatalogSeed, rnd: () => number): StoreOffer[] {
  const step = priceStep(seed.price)
  const baseRate = seed.cashback ?? 3
  const gaps = [0, 0.024, 0.052, 0.081, 0.112, 0.141]

  const offers = seed.stores.map((store, index) => {
    const gap = index === 0 ? 0 : gaps[Math.min(index, gaps.length - 1)] + rnd() * 0.014
    const price = index === 0 ? seed.price : roundTo(seed.price * (1 + gap), step)
    const rate = Math.round(clamp(baseRate + (index === 3 ? 0.8 : 0) + rnd() * 1.3, 1, 9) * 10) / 10
    const cashback = roundTo((price * rate) / 100, step)
    const bankOffers = BANK_OFFERS[store]
    return {
      store,
      price,
      mrp: seed.mrp,
      discountPercent: Math.round(((seed.mrp - price) / seed.mrp) * 100),
      cashback: Math.max(step, cashback),
      cashbackRate: rate,
      bankOffer: bankOffers[Math.floor(rnd() * bankOffers.length)],
      delivery: DELIVERY[Math.floor(rnd() * DELIVERY.length)],
      url: STORES[store].search(seed.title),
    } satisfies StoreOffer
  })

  return offers.sort((a, b) => a.price - b.price)
}

function buildSeries(price: number, points: number, mood: DealMood, rnd: () => number, spread: number) {
  const step = priceStep(price)
  const out: number[] = []
  for (let i = 0; i < points; i++) {
    const t = i / (points - 1)
    let factor: number
    if (mood === 'wait') {
      factor = 1 - spread * 0.72 * (1 - t)
    } else if (mood === 'fake') {
      factor = 1 + 0.009 * Math.sin(i * 1.35)
    } else {
      factor = 1 + spread * (1 - Math.pow(t, 0.78))
    }
    const noise = (rnd() - 0.5) * (mood === 'fake' ? 0.008 : 0.022)
    let value = roundTo(price * (factor + noise), step)
    if (i < points - 1) {
      if (mood === 'loot') value = Math.max(value, price + step)
      if (mood === 'wait') value = Math.min(value, price - step)
    }
    out.push(i === points - 1 ? price : Math.max(step, value))
  }
  return out
}

function buildHistory(price: number, mood: DealMood, rnd: () => number): PriceHistory {
  const d7 = buildSeries(price, 7, mood, rnd, 0.05)
  const m3 = buildSeries(price, 13, mood, rnd, 0.1)
  const max = buildSeries(price, 12, mood, rnd, 0.17)
  const low = Math.min(...max)
  const high = Math.max(...max)
  const average = Math.round(max.reduce((sum, value) => sum + value, 0) / max.length)
  return { d7, m3, max, low, average, high }
}

export function buildProduct(seed: CatalogSeed): Product {
  const rnd = mulberry32(hash(seed.id))
  const offers = buildOffers(seed, rnd)
  const bestOffer = offers[0]
  const discountPercent = Math.round(((seed.mrp - bestOffer.price) / seed.mrp) * 100)
  const mood: DealMood = seed.mood ?? (discountPercent >= 55 ? 'fake' : discountPercent >= 15 ? 'loot' : 'wait')
  const history = buildHistory(bestOffer.price, mood, rnd)
  const savingsVsAverage = (history.average - bestOffer.price) / history.average

  const verifiedDiscount = mood === 'fake' ? Math.min(discountPercent, 22) : discountPercent
  let score =
    34 +
    Math.min(30, verifiedDiscount * 0.55) +
    Math.max(0, (seed.rating - 3.6) * 20) +
    clamp(savingsVsAverage * 190, -10, 22) +
    Math.min(10, (bestOffer.cashback / bestOffer.price) * 230)
  if (mood === 'fake') score = Math.min(score - 8, 62)
  if (mood === 'wait') score -= 6
  score = Math.round(clamp(score, 32, 98))

  return {
    id: seed.id,
    title: seed.title,
    brand: seed.brand,
    category: seed.category,
    audience: seed.audience,
    description: seed.description,
    image: seed.image,
    highlight: seed.highlight ?? '',
    mrp: seed.mrp,
    price: bestOffer.price,
    discountPercent,
    rating: seed.rating,
    reviews: seed.reviews,
    offers,
    bestOffer,
    cashback: bestOffer.cashback,
    netPrice: bestOffer.price - bestOffer.cashback,
    mood,
    dealScore: score,
    savingsVsAverage,
    history,
    tags: seed.tags ?? [],
    source: 'buykart',
  }
}

const SEEDS: CatalogSeed[] = [
  {
    id: 'galaxy-s25',
    title: 'Samsung Galaxy S25 5G (12GB RAM, 256GB)',
    brand: 'Samsung',
    category: 'Mobiles',
    audience: 'All',
    description: 'Flagship Galaxy AI performance with a 50MP triple camera, 6.2" Dynamic AMOLED 2X display and 7 years of OS upgrades.',
    image: '/products/phone-galaxy.webp',
    highlight: 'Snapdragon 8 Elite · 50MP Triple Camera · Galaxy AI',
    mrp: 89999,
    price: 74999,
    rating: 4.6,
    reviews: 18420,
    stores: ['flipkart', 'amazon', 'croma', 'tatacliq'],
    cashback: 3,
    mood: 'loot',
    tags: ['hot', 'trending', 'premium'],
  },
  {
    id: 'iphone-16',
    title: 'Apple iPhone 16 (128GB, Black)',
    brand: 'Apple',
    category: 'Mobiles',
    audience: 'All',
    description: 'A18 chip, Camera Control button and all-day battery in a durable aluminium design with iOS 18.',
    image: '/products/phone-iphone.webp',
    highlight: 'A18 Chip · Camera Control · USB-C',
    mrp: 79900,
    price: 69900,
    rating: 4.7,
    reviews: 9230,
    stores: ['amazon', 'flipkart', 'croma', 'tatacliq'],
    cashback: 2,
    mood: 'wait',
    tags: ['hot', 'premium'],
  },
  {
    id: 'oneplus-13r',
    title: 'OnePlus 13R 5G (12GB RAM, 256GB)',
    brand: 'OnePlus',
    category: 'Mobiles',
    audience: 'All',
    description: 'Flagship-grade Snapdragon 8 Gen 3 power with a 6000mAh battery and 80W SUPERVOOC charging.',
    image: '/products/phone-oneplus.webp',
    highlight: '6000mAh Battery · 80W SUPERVOOC · 120Hz ProXDR',
    mrp: 49999,
    price: 42999,
    rating: 4.5,
    reviews: 12480,
    stores: ['amazon', 'flipkart', 'croma', 'tatacliq'],
    cashback: 2.5,
    mood: 'loot',
    tags: ['hot', 'trending'],
  },
  {
    id: 'redmi-note-14-pro',
    title: 'Redmi Note 14 Pro+ 5G (8GB RAM, 256GB)',
    brand: 'Xiaomi',
    category: 'Mobiles',
    audience: 'All',
    description: '200MP OIS camera, 120Hz curved AMOLED and 90W HyperCharge at a mid-range price.',
    image: '/products/phone-redmi.webp',
    highlight: '200MP OIS Camera · 120Hz Curved AMOLED',
    mrp: 31999,
    price: 24999,
    rating: 4.4,
    reviews: 23110,
    stores: ['flipkart', 'amazon', 'croma', 'shopsy'],
    cashback: 3,
    mood: 'loot',
    tags: ['hot'],
  },
  {
    id: 'boat-airdopes-141',
    title: 'boAt Airdopes 141 TWS Earbuds (42H Playback)',
    brand: 'boAt',
    category: 'Electronics',
    audience: 'All',
    description: 'ENx noise cancellation, 42 hours of total playback and BEAST low-latency mode for gaming.',
    image: '/products/earbuds.webp',
    highlight: 'ENx Noise Cancellation · 42H Playback · ASAP Charge',
    mrp: 2990,
    price: 1099,
    rating: 4.3,
    reviews: 182340,
    stores: ['amazon', 'flipkart', 'croma', 'boat'],
    cashback: 5,
    mood: 'loot',
    tags: ['hot', 'trending'],
  },
  {
    id: 'noise-colorfit-pro-5',
    title: 'Noise ColorFit Pro 5 Smartwatch (1.85" AMOLED)',
    brand: 'Noise',
    category: 'Electronics',
    audience: 'All',
    description: 'Bluetooth calling, 1.85" AMOLED display and 100+ sports modes with a 7-day battery life.',
    image: '/products/smartwatch.webp',
    highlight: 'Bluetooth Calling · 100+ Sports Modes',
    mrp: 6999,
    price: 2999,
    rating: 4.4,
    reviews: 44210,
    stores: ['amazon', 'flipkart', 'croma', 'tatacliq'],
    cashback: 4,
    mood: 'loot',
    tags: ['hot'],
  },
  {
    id: 'sony-wh-ch720n',
    title: 'Sony WH-CH720N Wireless Noise Cancelling Headphones',
    brand: 'Sony',
    category: 'Electronics',
    audience: 'All',
    description: 'Lightweight wireless headphones with dual noise sensor technology and up to 35 hours of battery life.',
    image: '/products/headphones.webp',
    highlight: '35H Battery · Dual Noise Sensor · Multipoint Connect',
    mrp: 14990,
    price: 8990,
    rating: 4.5,
    reviews: 8710,
    stores: ['amazon', 'flipkart', 'croma', 'tatacliq'],
    cashback: 3,
    mood: 'loot',
    tags: ['hot', 'premium'],
  },
  {
    id: 'hp-15s-laptop',
    title: 'HP 15s Ryzen 5 Laptop (16GB RAM, 512GB SSD)',
    brand: 'HP',
    category: 'Electronics',
    audience: 'All',
    description: 'Everyday performance laptop with AMD Ryzen 5, 16GB DDR4 memory and a micro-edge FHD anti-glare display.',
    image: '/products/laptop.webp',
    highlight: 'AMD Ryzen 5 7520U · 16GB RAM · 512GB SSD',
    mrp: 62990,
    price: 48990,
    rating: 4.4,
    reviews: 5120,
    stores: ['amazon', 'flipkart', 'croma', 'tatacliq'],
    cashback: 2,
    mood: 'loot',
    tags: ['hot'],
  },
  {
    id: 'cotton-overshirt',
    title: "Men's Premium Cotton Overshirt (Teal)",
    brand: 'Snitch',
    category: 'Fashion',
    audience: 'Men',
    description: 'Relaxed-fit overshirt crafted from breathable 100% cotton — layer it over a tee for an instant street-smart look.',
    image: '/products/overshirt.webp',
    highlight: '100% Breathable Cotton · Relaxed Fit',
    mrp: 2999,
    price: 1299,
    rating: 4.3,
    reviews: 3210,
    stores: ['myntra', 'ajio', 'flipkart', 'amazon', 'meesho'],
    cashback: 6,
    mood: 'loot',
    tags: ['hot', 'trending'],
  },
  {
    id: 'floral-anarkali-kurta',
    title: "Women's Floral Anarkali Kurta Set with Dupatta",
    brand: 'Libas',
    category: 'Fashion',
    audience: 'Women',
    description: 'Flowy rayon Anarkali kurta with matching pants and a printed dupatta — festive-ready comfort for every occasion.',
    image: '/products/kurta.webp',
    highlight: 'Rayon Blend · Festive Floral Print · 3-Piece Set',
    mrp: 3999,
    price: 1599,
    rating: 4.4,
    reviews: 7840,
    stores: ['myntra', 'ajio', 'amazon', 'flipkart', 'meesho'],
    cashback: 6,
    mood: 'loot',
    tags: ['hot', 'trending'],
  },
  {
    id: 'campus-running-sneakers',
    title: "Campus Men's Running Sneakers (White / Emerald)",
    brand: 'Campus',
    category: 'Footwear',
    audience: 'Men',
    description: 'Feather-light running sneakers with memory foam insoles and a grippy EVA outsole for all-day comfort.',
    image: '/products/sneakers.webp',
    highlight: 'Memory Foam Insole · Lightweight EVA Sole',
    mrp: 2999,
    price: 1399,
    rating: 4.2,
    reviews: 6120,
    stores: ['flipkart', 'myntra', 'ajio', 'amazon', 'meesho'],
    cashback: 5,
    mood: 'loot',
    tags: ['hot'],
  },
  {
    id: 'kanjeevaram-silk-saree',
    title: 'Kanjeevaram Soft Silk Saree with Zari Border',
    brand: 'Pothys',
    category: 'Fashion',
    audience: 'Women',
    description: 'Traditional zari-weave soft silk saree with an unstitched blouse piece — a timeless festive classic.',
    image: '/products/saree.webp',
    highlight: 'Traditional Zari Weave · Unstitched Blouse Piece',
    mrp: 7999,
    price: 3499,
    rating: 4.6,
    reviews: 2140,
    stores: ['myntra', 'ajio', 'amazon', 'meesho', 'flipkart'],
    cashback: 5,
    mood: 'fake',
    tags: ['premium', 'trending'],
  },
  {
    id: 'levis-slim-fit-jeans',
    title: "Levi's Men's Slim Fit Stretchable Denim Jeans",
    brand: "Levi's",
    category: 'Fashion',
    audience: 'Men',
    description: 'Classic slim-fit jeans in dark indigo wash with a comfort stretch fabric that moves with you.',
    image: '/products/jeans.webp',
    highlight: '98% Cotton · 2% Elastane Stretch',
    mrp: 3999,
    price: 1999,
    rating: 4.4,
    reviews: 9820,
    stores: ['myntra', 'ajio', 'flipkart', 'amazon'],
    cashback: 4,
    mood: 'loot',
    tags: ['hot'],
  },
  {
    id: 'handblock-maxi-dress',
    title: "Women's Handblock Printed Cotton Maxi Dress",
    brand: 'Rangriti',
    category: 'Fashion',
    audience: 'Women',
    description: 'Pure cotton handblock-printed maxi dress with a flattering flared silhouette and a matching fabric belt.',
    image: '/products/dress.webp',
    highlight: 'Pure Cotton · Flared Fit with Belt',
    mrp: 2799,
    price: 1199,
    rating: 4.3,
    reviews: 2310,
    stores: ['myntra', 'ajio', 'amazon', 'meesho'],
    cashback: 6,
    mood: 'loot',
    tags: ['trending'],
  },
  {
    id: 'mamaearth-ubtan-facewash',
    title: 'Mamaearth Ubtan Natural Glow Face Wash (100ml)',
    brand: 'Mamaearth',
    category: 'Beauty',
    audience: 'All',
    description: 'Turmeric and saffron face wash that gently cleanses while removing tan — free from sulphates and parabens.',
    image: '/products/facewash.webp',
    highlight: 'Turmeric & Saffron · No Sulphates',
    mrp: 399,
    price: 249,
    rating: 4.3,
    reviews: 51200,
    stores: ['amazon', 'flipkart', 'nykaa', 'mamaearth', 'meesho'],
    cashback: 5,
    mood: 'loot',
    tags: ['hot'],
  },
  {
    id: 'vitamin-c-serum',
    title: 'Vitamin C 10% Face Serum with Hyaluronic Acid (30ml)',
    brand: 'Minimalist',
    category: 'Beauty',
    audience: 'All',
    description: 'Lightweight brightening serum that fights dullness and uneven tone with stabilised vitamin C and hyaluronic acid.',
    image: '/products/serum.webp',
    highlight: 'Brightens Dull Skin · Fragrance Free',
    mrp: 699,
    price: 599,
    rating: 4.5,
    reviews: 31200,
    stores: ['nykaa', 'amazon', 'flipkart', 'meesho'],
    cashback: 4,
    mood: 'loot',
    tags: ['trending'],
  },
  {
    id: 'matte-lipstick-set',
    title: 'Matte Liquid Lipstick Set — Rose, Berry & Brick (Pack of 3)',
    brand: 'SUGAR',
    category: 'Beauty',
    audience: 'Women',
    description: 'Transfer-proof, 12-hour matte lipsticks in three everyday shades, enriched with vitamin E for comfortable wear.',
    image: '/products/lipstick.webp',
    highlight: '12-Hour Transfer Proof · Vitamin E',
    mrp: 1797,
    price: 899,
    rating: 4.4,
    reviews: 14300,
    stores: ['nykaa', 'myntra', 'amazon', 'flipkart', 'meesho'],
    cashback: 5,
    mood: 'loot',
    tags: ['hot', 'trending'],
  },
  {
    id: 'eau-de-parfum',
    title: 'Luxury Eau de Parfum for All — Amber Oud (100ml)',
    brand: 'Bella Vita',
    category: 'Beauty',
    audience: 'All',
    description: 'Long-lasting unisex eau de parfum with warm amber, oud and a soft citrus opening for everyday luxury.',
    image: '/products/perfume.webp',
    highlight: 'Long-Lasting 12H · Woody Amber Notes',
    mrp: 2999,
    price: 1299,
    rating: 4.4,
    reviews: 9200,
    stores: ['amazon', 'flipkart', 'nykaa', 'myntra', 'meesho'],
    cashback: 5,
    mood: 'fake',
    tags: ['premium'],
  },
  {
    id: 'prestige-mixer-grinder',
    title: 'Prestige Mixer Grinder 750W with 3 Jars',
    brand: 'Prestige',
    category: 'Home & Kitchen',
    audience: 'All',
    description: 'Powerful 750W mixer grinder with three stainless steel jars and an overload protector for everyday Indian cooking.',
    image: '/products/mixer.webp',
    highlight: '750W Motor · 3 Stainless Steel Jars',
    mrp: 5495,
    price: 3299,
    rating: 4.5,
    reviews: 41200,
    stores: ['amazon', 'flipkart', 'croma', 'tatacliq', 'meesho'],
    cashback: 3,
    mood: 'loot',
    tags: ['hot'],
  },
  {
    id: 'milton-thermosteel-bottle',
    title: 'Milton Thermosteel Insulated Water Bottle 1L (Emerald)',
    brand: 'Milton',
    category: 'Home & Kitchen',
    audience: 'All',
    description: 'Double-walled stainless steel bottle that keeps drinks hot or cold for 24 hours with a 100% leak-proof lid.',
    image: '/products/bottle.webp',
    highlight: '24H Hot / Cold · 100% Leak Proof',
    mrp: 1499,
    price: 899,
    rating: 4.5,
    reviews: 62100,
    stores: ['amazon', 'flipkart', 'tatacliq', 'meesho'],
    cashback: 4,
    mood: 'loot',
    tags: ['hot'],
  },
  {
    id: 'philips-air-fryer',
    title: 'Philips Digital Air Fryer 4.1L (7 Presets)',
    brand: 'Philips',
    category: 'Home & Kitchen',
    audience: 'All',
    description: 'Rapid Air Technology fries with up to 90% less oil, with 7 one-touch presets and a dishwasher-safe basket.',
    image: '/products/airfryer.webp',
    highlight: 'Rapid Air Technology · 90% Less Oil',
    mrp: 12995,
    price: 7999,
    rating: 4.5,
    reviews: 18900,
    stores: ['amazon', 'flipkart', 'croma', 'tatacliq'],
    cashback: 3,
    mood: 'loot',
    tags: ['trending'],
  },
  {
    id: 'wakefit-bedsheet-set',
    title: 'Wakefit King Size Bedsheet Set with 2 Pillow Covers',
    brand: 'Wakefit',
    category: 'Home & Kitchen',
    audience: 'All',
    description: 'Soft 300 thread-count cotton bedsheet in a sage geometric print with two matching pillow covers.',
    image: '/products/bedsheet.webp',
    highlight: '300 TC Cotton · 5-Year Warranty',
    mrp: 2499,
    price: 1099,
    rating: 4.4,
    reviews: 7620,
    stores: ['amazon', 'flipkart', 'meesho', 'tatacliq'],
    cashback: 5,
    mood: 'loot',
    tags: ['hot'],
  },
  {
    id: 'hopscotch-kids-tshirts',
    title: 'Kids Cartoon Print Cotton T-Shirts (Pack of 3)',
    brand: 'Hopscotch',
    category: 'Fashion',
    audience: 'Kids',
    description: 'Soft, skin-friendly cotton t-shirts in bright colours with fun prints — a pack of three for everyday wear.',
    image: '/products/kids-tshirt.webp',
    highlight: '100% Cotton · Vibrant Colours',
    mrp: 1499,
    price: 699,
    rating: 4.3,
    reviews: 4120,
    stores: ['meesho', 'flipkart', 'amazon', 'myntra', 'ajio'],
    cashback: 6,
    mood: 'loot',
    tags: ['hot'],
  },
  {
    id: 'babyhug-romper-set',
    title: 'Babyhug Soft Cotton Romper Set (Pack of 5)',
    brand: 'Babyhug',
    category: 'Fashion',
    audience: 'Baby',
    description: 'Ultra-soft hosiery cotton rompers with easy snap closures and gentle pastel prints, made for delicate skin.',
    image: '/products/baby-romper.webp',
    highlight: 'Skin-Friendly Hosiery Cotton · Snap Closure',
    mrp: 1999,
    price: 899,
    rating: 4.4,
    reviews: 2310,
    stores: ['amazon', 'flipkart', 'meesho', 'myntra'],
    cashback: 5,
    mood: 'loot',
    tags: ['trending'],
  },
  {
    id: 'titan-emerald-dial-watch',
    title: "Titan Men's Emerald Dial Stainless Steel Watch",
    brand: 'Titan',
    category: 'Watches',
    audience: 'Men',
    description: 'Sharp emerald green dial with a polished stainless steel bracelet and sapphire glass — boardroom to weekend ready.',
    image: '/products/watch-men.webp',
    highlight: 'Sapphire Glass · 5 ATM Water Resistant',
    mrp: 5995,
    price: 3495,
    rating: 4.5,
    reviews: 3120,
    stores: ['amazon', 'flipkart', 'tatacliq', 'myntra'],
    cashback: 4,
    mood: 'loot',
    tags: ['premium', 'trending'],
  },
  {
    id: 'fossil-rose-gold-watch',
    title: "Women's Rose Gold Mesh Analog Watch",
    brand: 'Fossil',
    category: 'Watches',
    audience: 'Women',
    description: 'Slim rose-gold case with a blush mesh strap and minimalist dial that pairs with both ethnic and western edits.',
    image: '/products/watch-women.webp',
    highlight: 'Slim Rose Gold Case · Adjustable Mesh Strap',
    mrp: 10995,
    price: 5995,
    rating: 4.4,
    reviews: 1280,
    stores: ['amazon', 'flipkart', 'myntra', 'tatacliq'],
    cashback: 3,
    mood: 'wait',
    tags: ['premium'],
  },
]

export const CATALOG: Product[] = SEEDS.map(buildProduct)

export const CATALOG_MAP: Record<string, Product> = Object.fromEntries(CATALOG.map((product) => [product.id, product]))

const CATEGORY_STORES: Record<Category, StoreId[]> = {
  Mobiles: ['flipkart', 'amazon', 'croma', 'tatacliq', 'shopsy'],
  Electronics: ['amazon', 'flipkart', 'croma', 'tatacliq'],
  Fashion: ['myntra', 'ajio', 'flipkart', 'amazon', 'meesho'],
  Footwear: ['flipkart', 'myntra', 'ajio', 'amazon', 'meesho'],
  Beauty: ['nykaa', 'amazon', 'flipkart', 'myntra', 'meesho'],
  'Home & Kitchen': ['amazon', 'flipkart', 'croma', 'tatacliq', 'meesho'],
  Watches: ['amazon', 'flipkart', 'myntra', 'tatacliq'],
}

function inferCategory(text: string): Category {
  const value = text.toLowerCase()
  if (/(mobile|phone|smartphone|iphone|galaxy|redmi|oneplus|realme|poco|vivo|oppo)/.test(value)) return 'Mobiles'
  if (/(laptop|earbud|headphone|speaker|smartwatch|camera|tablet|tv|television|charger|power bank|console)/.test(value)) return 'Electronics'
  if (/(shoe|sneaker|sandal|footwear|boot|heel|flip[- ]?flop)/.test(value)) return 'Footwear'
  if (/(watch|smartwatch)/.test(value)) return 'Watches'
  if (/(beauty|makeup|lipstick|serum|face wash|cream|shampoo|perfume|fragrance|cosmetic|skin|hair)/.test(value)) return 'Beauty'
  if (/(kitchen|home|bedsheet|bottle|mixer|air fryer|fryer|cooker|pillow|mattress|curtain|sofa|decor)/.test(value)) return 'Home & Kitchen'
  return 'Fashion'
}

const CATEGORY_ALIASES: Record<string, Category> = {
  mobile: 'Mobiles',
  mobiles: 'Mobiles',
  phone: 'Mobiles',
  phones: 'Mobiles',
  smartphone: 'Mobiles',
  smartphones: 'Mobiles',
  electronic: 'Electronics',
  electronics: 'Electronics',
  gadget: 'Electronics',
  gadgets: 'Electronics',
  fashion: 'Fashion',
  clothing: 'Fashion',
  apparel: 'Fashion',
  beauty: 'Beauty',
  cosmetics: 'Beauty',
  'home & kitchen': 'Home & Kitchen',
  'home and kitchen': 'Home & Kitchen',
  home: 'Home & Kitchen',
  kitchen: 'Home & Kitchen',
  footwear: 'Footwear',
  shoes: 'Footwear',
  watches: 'Watches',
  watch: 'Watches',
}

function resolveCategory(raw: unknown, title: string): Category {
  if (typeof raw === 'string') {
    const alias = CATEGORY_ALIASES[raw.trim().toLowerCase()]
    if (alias) return alias
  }
  return inferCategory(`${String(raw ?? '')} ${title}`)
}

/** Converts a row from the Supabase `products` table into the app's Product shape. */
export function buildProductFromSupabaseRow(row: Record<string, unknown>): Product | null {
  const title = typeof row.title === 'string' ? row.title.trim() : ''
  if (!title || title === '.' || /^untitled/i.test(title)) return null

  const mrp = Number(row.mrp)
  if (!Number.isFinite(mrp) || mrp <= 0) return null

  const image = typeof row.image_url === 'string' ? row.image_url.trim() : ''
  if (!image) return null

  const id = String(row.id ?? `sb-${hash(title)}`)
  const rating = clamp(Number(row.rating) || 4.2, 3, 5)
  const brand = typeof row.brand === 'string' && row.brand.trim() ? row.brand.trim() : title.split(' ')[0]
  const category = resolveCategory(row.category, title)
  const description =
    typeof row.description === 'string' && row.description.trim().length > 12
      ? row.description.trim()
      : `Compare ${title} prices across top Indian shopping apps and earn extra Buykart cashback.`

  const seedHash = hash(id)
  const discountFactor = 0.6 + (seedHash % 19) / 100
  const price = roundTo(mrp * discountFactor, priceStep(mrp))
  const stores = CATEGORY_STORES[category]

  const product = buildProduct({
    id,
    title,
    brand,
    category,
    audience: 'All',
    description,
    image,
    highlight: 'Live price from Buykart partner stores',
    mrp,
    price,
    rating,
    reviews: 500 + (seedHash % 9000),
    stores,
    cashback: 4,
    mood: discountFactor >= 0.74 ? 'fake' : 'loot',
    tags: ['trending'],
  })

  const affiliateUrl = typeof row.affiliate_url === 'string' ? row.affiliate_url.trim() : ''
  if (/^https?:\/\//i.test(affiliateUrl)) {
    product.offers = product.offers.map((offer, index) => (index === 0 ? { ...offer, url: affiliateUrl } : offer))
    product.bestOffer = product.offers[0]
  }
  product.source = 'supabase'
  return product
}

export function findCatalogProduct(idOrSlug: string): Product | undefined {
  if (CATALOG_MAP[idOrSlug]) return CATALOG_MAP[idOrSlug]
  const decoded = decodeURIComponent(idOrSlug)
  if (CATALOG_MAP[decoded]) return CATALOG_MAP[decoded]
  return CATALOG.find((product) => product.id === idOrSlug || product.title.toLowerCase() === decoded.toLowerCase())
}

export function isStore(value: unknown): value is StoreId {
  return typeof value === 'string' && isStoreId(value)
}
