import {
  GARMENT_SIZES,
  type BannerRecord,
  type CategoryRecord,
  type ColorOption,
  type CouponRecord,
  type GarmentIllustrationType,
  type GarmentSize,
  type ProductRecord,
  type ReviewRecord,
  type StockMatrix,
  type StoreSettingsRecord,
  type SubcategoryRecord,
} from '../types';

// Local studio-grade fashion photography generated specifically for Vastra Cloth Store
export const STUDIO_IMAGES = {
  hero: '/src/assets/images/hero_vastra_campaign_1797848636698.jpg',
  shirts: '/src/assets/images/cat_shirts_editorial_1797848635200.jpg',
  tshirts: '/src/assets/images/cat_tshirts_editorial_1797848634683.jpg',
  denimTrousers: '/src/assets/images/cat_denim_trousers_1797848637213.jpg',
  traditional: '/src/assets/images/cat_traditional_festive_1797848635040.jpg',
  jacketsCasual: '/src/assets/images/cat_jackets_casual_1797848638406.jpg',
};

export const STORE_ADDRESS_FULL =
  'MHJX+3WV, 14/37, Opp. Lucky Fashions, Backside, Kamalanagar, Anantapur, Andhra Pradesh 515001';
export const STORE_WHATSAPP_DISPLAY = '+91 9000177713';
export const STORE_WHATSAPP_DIGITS = '919000177713';
export const STORE_OPENING_HOURS = '8:30 AM – 10:30 PM';

export const DEFAULT_STORE_SETTINGS: StoreSettingsRecord = {
  storeName: 'Vastra Cloth Store',
  address: STORE_ADDRESS_FULL,
  whatsappNumber: STORE_WHATSAPP_DIGITS,
  phone: '+91 9000177713',
  openingHours: STORE_OPENING_HOURS,
  currencySymbol: '₹',
  loyaltyPointsPerHundred: 5,
  pointValueInRupees: 1,
  freeDeliveryThreshold: 1499,
  deliveryFee: 79,
  codEnabled: true,
  whatsappTemplatePrefix: 'Vastra Cloth Store Order',
};

export const DEFAULT_BANNERS: BannerRecord[] = [
  {
    id: 'banner-main-hero',
    title: 'Tailored for Everyday India',
    subtitle:
      'Refined shirts, heavyweight tees, selvedge denim, and festive silhouettes curated at Kamalanagar, Anantapur.',
    ctaLabel: 'Explore Collection',
    ctaTarget: 'shop',
    imageUrl: STUDIO_IMAGES.hero,
    active: true,
    sortOrder: 1,
  },
  {
    id: 'banner-festive',
    title: 'The Festive Kurta Edit',
    subtitle:
      'Hand-finished raw silk, tonal embroidery, and breathable linen for Sankranti, Ugadi, Dasara, and Diwali.',
    ctaLabel: 'Shop Traditional Wear',
    ctaTarget: 'traditional-wear',
    imageUrl: STUDIO_IMAGES.traditional,
    active: true,
    sortOrder: 2,
  },
  {
    id: 'banner-overshirts',
    title: 'Structured Layers & Outerwear',
    subtitle:
      'Cotton twill overshirts, utility jackets, and modern evening layering built for year-round comfort.',
    ctaLabel: 'Shop Jackets',
    ctaTarget: 'jackets',
    imageUrl: STUDIO_IMAGES.jacketsCasual,
    active: true,
    sortOrder: 3,
  },
];

export const DEFAULT_COUPONS: CouponRecord[] = [
  {
    id: 'VASTRA10',
    code: 'VASTRA10',
    discountType: 'percent',
    value: 10,
    minOrder: 999,
    maxDiscount: 500,
    description: '10% off orders above ₹999 (up to ₹500)',
    active: true,
  },
  {
    id: 'FESTIVE250',
    code: 'FESTIVE250',
    discountType: 'flat',
    value: 250,
    minOrder: 1999,
    description: 'Flat ₹250 off festive purchases above ₹1,999',
    active: true,
  },
  {
    id: 'WELCOME100',
    code: 'WELCOME100',
    discountType: 'flat',
    value: 100,
    minOrder: 599,
    description: '₹100 welcome saving on your first order',
    active: true,
  },
];

export const SEED_CATEGORIES: CategoryRecord[] = [
  {
    id: 'shirts',
    name: 'Shirts',
    slug: 'shirts',
    description: 'Crisp checks, plains, striped oxfords, denim, and occasion shirts.',
    imageUrl: STUDIO_IMAGES.shirts,
    sortOrder: 1,
    active: true,
  },
  {
    id: 't-shirts',
    name: 'T-Shirts',
    slug: 't-shirts',
    description: 'Heavyweight oversized tees, classic polos, graphic and everyday crews.',
    imageUrl: STUDIO_IMAGES.tshirts,
    sortOrder: 2,
    active: true,
  },
  {
    id: 'jeans',
    name: 'Jeans',
    slug: 'jeans',
    description: 'Slim, regular, straight, baggy, relaxed, bootcut, and distressed denim.',
    imageUrl: STUDIO_IMAGES.denimTrousers,
    sortOrder: 3,
    active: true,
  },
  {
    id: 'trousers',
    name: 'Trousers',
    slug: 'trousers',
    description: 'Tailored formal trousers, chinos, cargo pants, and structured joggers.',
    imageUrl: STUDIO_IMAGES.denimTrousers,
    sortOrder: 4,
    active: true,
  },
  {
    id: 'casual-wear',
    name: 'Casual Wear',
    slug: 'casual-wear',
    description: 'Weekend co-ords, linen overshirts, knit polos, and relaxed silhouettes.',
    imageUrl: STUDIO_IMAGES.jacketsCasual,
    sortOrder: 5,
    active: true,
  },
  {
    id: 'formal-wear',
    name: 'Formal Wear',
    slug: 'formal-wear',
    description: 'Boardroom shirts, blazers, pleated trousers, and tailored waistcoats.',
    imageUrl: STUDIO_IMAGES.shirts,
    sortOrder: 6,
    active: true,
  },
  {
    id: 'traditional-wear',
    name: 'Traditional Wear',
    slug: 'traditional-wear',
    description: 'Festive kurtas, Nehru jackets, silk blends, and wedding essentials.',
    imageUrl: STUDIO_IMAGES.traditional,
    sortOrder: 7,
    active: true,
  },
  {
    id: 'jackets',
    name: 'Jackets',
    slug: 'jackets',
    description: 'Utility overshirts, denim truckers, bombers, and quilted layers.',
    imageUrl: STUDIO_IMAGES.jacketsCasual,
    sortOrder: 8,
    active: true,
  },
  {
    id: 'shorts',
    name: 'Shorts',
    slug: 'shorts',
    description: 'Cotton chino shorts, cargo shorts, denim cut-offs, and lounge shorts.',
    imageUrl: STUDIO_IMAGES.tshirts,
    sortOrder: 9,
    active: true,
  },
  {
    id: 'new-arrivals',
    name: 'New Arrivals',
    slug: 'new-arrivals',
    description: 'Latest seasonal releases freshly added to our Anantapur showroom.',
    imageUrl: STUDIO_IMAGES.hero,
    sortOrder: 10,
    active: true,
    isVirtual: true,
  },
  {
    id: 'offers',
    name: 'Offers',
    slug: 'offers',
    description: 'Seasonal markdowns, value bundles, and special festival savings.',
    imageUrl: STUDIO_IMAGES.jacketsCasual,
    sortOrder: 11,
    active: true,
    isVirtual: true,
  },
];

interface SubcategoryBlueprint {
  categoryId: string;
  name: string;
  illustration: GarmentIllustrationType;
  pattern: ProductRecord['pattern'];
  basePrice: number;
  image: string;
  fabric: string;
  fit: string;
  adjectives: [string, string, string, string, string];
  nouns: string[];
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

const COLOR_PALETTES: ColorOption[][] = [
  [
    { name: 'Ivory White', hex: '#F3EFE6' },
    { name: 'Obsidian Black', hex: '#181818' },
    { name: 'Deep Navy', hex: '#1E2A44' },
    { name: 'Burnt Amber', hex: '#B96420' },
  ],
  [
    { name: 'Sandstone', hex: '#CBB89D' },
    { name: 'Charcoal', hex: '#3A3A3D' },
    { name: 'Olive Moss', hex: '#4B5540' },
    { name: 'Slate Blue', hex: '#4D6178' },
  ],
  [
    { name: 'Indigo Rinse', hex: '#233554' },
    { name: 'Washed Ink', hex: '#2F3338' },
    { name: 'Warm Khaki', hex: '#B7A27E' },
    { name: 'Stone Grey', hex: '#8F8E8A' },
  ],
  [
    { name: 'Marigold Ivory', hex: '#E8DFC8' },
    { name: 'Saffron Ochre', hex: '#CA7D1E' },
    { name: 'Midnight Indigo', hex: '#192338' },
    { name: 'Sandal Cream', hex: '#DCD0BA' },
  ],
];

const SUBCATEGORY_BLUEPRINTS: SubcategoryBlueprint[] = [
  // SHIRTS (9)
  { categoryId: 'shirts', name: 'Checks Shirts', illustration: 'shirt', pattern: 'checks', basePrice: 1299, image: STUDIO_IMAGES.shirts, fabric: '100% Combed Cotton Twill', fit: 'Tailored Fit', adjectives: ['Windowpane', 'Tartan', 'Gingham', 'Graph', 'Heritage'], nouns: ['Check Shirt', 'Oxford Check Shirt', 'Poplin Check Shirt'] },
  { categoryId: 'shirts', name: 'Plain Shirts', illustration: 'shirt', pattern: 'plain', basePrice: 1199, image: STUDIO_IMAGES.shirts, fabric: 'Pure Supima Cotton', fit: 'Slim Regular', adjectives: ['Crisp', 'Essential', 'Brushed', 'Classic', 'Fine'], nouns: ['Solid Shirt', 'Poplin Shirt', 'Weave Shirt'] },
  { categoryId: 'shirts', name: 'Printed Shirts', illustration: 'shirt', pattern: 'printed', basePrice: 1349, image: STUDIO_IMAGES.shirts, fabric: 'Breathable Viscose Cotton', fit: 'Relaxed Fit', adjectives: ['Botanical', 'Micro-Motif', 'Geometric', 'Resort', 'Artisan'], nouns: ['Print Shirt', 'Camp Collar Shirt', 'Button-Down'] },
  { categoryId: 'shirts', name: 'Striped Shirts', illustration: 'shirt', pattern: 'striped', basePrice: 1299, image: STUDIO_IMAGES.shirts, fabric: 'Yarn-Dyed Cotton', fit: 'Modern Fit', adjectives: ['Pinstripe', 'Bengal', 'Candy', 'Seersucker', 'Regent'], nouns: ['Stripe Shirt', 'Oxford Shirt', 'Dobby Shirt'] },
  { categoryId: 'shirts', name: 'Casual Shirts', illustration: 'shirt', pattern: 'plain', basePrice: 1249, image: STUDIO_IMAGES.shirts, fabric: 'Washed Cotton Linen', fit: 'Relaxed Fit', adjectives: ['Weekend', 'Garment-Dyed', 'Soft-Wash', 'Coastal', 'Easy'], nouns: ['Casual Shirt', 'Overshirt', 'Linen-Blend Shirt'] },
  { categoryId: 'shirts', name: 'Formal Shirts', illustration: 'shirt', pattern: 'plain', basePrice: 1499, image: STUDIO_IMAGES.shirts, fabric: '2-Ply Egyptian Cotton', fit: 'Tailored Slim', adjectives: ['Executive', 'Wrinkle-Free', 'Spread-Collar', 'Satin-Finish', 'Atelier'], nouns: ['Formal Shirt', 'Dress Shirt', 'Boardroom Shirt'] },
  { categoryId: 'shirts', name: 'Denim Shirts', illustration: 'shirt', pattern: 'denim', basePrice: 1599, image: STUDIO_IMAGES.shirts, fabric: '8 oz Washed Indigo Denim', fit: 'Regular Fit', adjectives: ['Western', 'Selvedge', 'Enzyme-Wash', 'Raw', 'Vintage'], nouns: ['Denim Shirt', 'Chambray Shirt', 'Snap Shirt'] },
  { categoryId: 'shirts', name: 'Full Sleeve Shirts', illustration: 'shirt', pattern: 'checks', basePrice: 1349, image: STUDIO_IMAGES.shirts, fabric: 'Breathable Cotton Oxford', fit: 'Classic Fit', adjectives: ['All-Season', 'Structured', 'Mandarin', 'Button-Down', 'Crisp'], nouns: ['Full Sleeve Shirt', 'Long Sleeve Shirt', 'Everyday Shirt'] },
  { categoryId: 'shirts', name: 'Half Sleeve Shirts', illustration: 'shirt', pattern: 'printed', basePrice: 1099, image: STUDIO_IMAGES.shirts, fabric: 'Lightweight Cotton Linen', fit: 'Easy Fit', adjectives: ['Summer', 'Cuban', 'Breezy', 'Slub', 'Relaxed'], nouns: ['Half Sleeve Shirt', 'Short Sleeve Shirt', 'Resort Shirt'] },

  // T-SHIRTS (8)
  { categoryId: 't-shirts', name: 'Plain T-Shirts', illustration: 'tshirt', pattern: 'plain', basePrice: 599, image: STUDIO_IMAGES.tshirts, fabric: '220 GSM Organic Cotton', fit: 'Regular Fit', adjectives: ['Essential', 'Core', 'Everyday', 'Combed', 'Minimal'], nouns: ['Plain Tee', 'Solid T-Shirt', 'Crew Tee'] },
  { categoryId: 't-shirts', name: 'Printed T-Shirts', illustration: 'tshirt', pattern: 'printed', basePrice: 749, image: STUDIO_IMAGES.tshirts, fabric: '200 GSM Ring-Spun Cotton', fit: 'Relaxed Fit', adjectives: ['Abstract', 'Typo', 'Monochrome', 'Studio', 'Back-Print'], nouns: ['Printed Tee', 'Art T-Shirt', 'Edition Tee'] },
  { categoryId: 't-shirts', name: 'Oversized T-Shirts', illustration: 'tshirt', pattern: 'plain', basePrice: 899, image: STUDIO_IMAGES.tshirts, fabric: '260 GSM Heavy Jersey', fit: 'Drop-Shoulder Oversized', adjectives: ['Heavyweight', 'Boxy', 'Architect', 'Street', 'Mineral'], nouns: ['Oversized Tee', 'Drop-Shoulder Tee', 'Heavy Tee'] },
  { categoryId: 't-shirts', name: 'Graphic T-Shirts', illustration: 'tshirt', pattern: 'printed', basePrice: 799, image: STUDIO_IMAGES.tshirts, fabric: '210 GSM Single Jersey', fit: 'Relaxed Fit', adjectives: ['Heritage', 'Vintage', 'Line-Art', 'Deccan', 'Poster'], nouns: ['Graphic Tee', 'Archive T-Shirt', 'Statement Tee'] },
  { categoryId: 't-shirts', name: 'Polo T-Shirts', illustration: 'polo', pattern: 'plain', basePrice: 999, image: STUDIO_IMAGES.tshirts, fabric: '240 GSM Piqué Cotton', fit: 'Tailored Fit', adjectives: ['Knitted', 'Tipped-Collar', 'Heritage', 'Mercerized', 'Zip'], nouns: ['Polo T-Shirt', 'Piqué Polo', 'Smart Polo'] },
  { categoryId: 't-shirts', name: 'Round Neck T-Shirts', illustration: 'tshirt', pattern: 'striped', basePrice: 649, image: STUDIO_IMAGES.tshirts, fabric: '190 GSM Soft Cotton', fit: 'Regular Fit', adjectives: ['Rib-Neck', 'Classic', 'Soft-Touch', 'Daily', 'Clean'], nouns: ['Round Neck Tee', 'Crewneck T-Shirt', 'Jersey Tee'] },
  { categoryId: 't-shirts', name: 'V-Neck T-Shirts', illustration: 'tshirt', pattern: 'plain', basePrice: 699, image: STUDIO_IMAGES.tshirts, fabric: '190 GSM Stretch Cotton', fit: 'Slim Fit', adjectives: ['Refined', 'Tailored', 'Breathable', 'Fine-Knit', 'Sleek'], nouns: ['V-Neck Tee', 'Tapered V-Neck', 'Everyday V-Neck'] },
  { categoryId: 't-shirts', name: 'Full Sleeve T-Shirts', illustration: 'tshirt', pattern: 'plain', basePrice: 849, image: STUDIO_IMAGES.tshirts, fabric: '230 GSM Waffle / Jersey', fit: 'Modern Fit', adjectives: ['Thermal', 'Henley', 'Raglan', 'Layering', 'Midweight'], nouns: ['Full Sleeve Tee', 'Long Sleeve T-Shirt', 'Crew Pullover'] },

  // JEANS (8)
  { categoryId: 'jeans', name: 'Slim Fit', illustration: 'jeans', pattern: 'denim', basePrice: 1799, image: STUDIO_IMAGES.denimTrousers, fabric: '12 oz Stretch Selvedge Denim', fit: 'Slim Fit', adjectives: ['Indigo', 'Clean-Wash', 'Graphite', 'Comfort-Stretch', 'Midnight'], nouns: ['Slim Jeans', 'Tapered Denim', '5-Pocket Jeans'] },
  { categoryId: 'jeans', name: 'Regular Fit', illustration: 'jeans', pattern: 'denim', basePrice: 1699, image: STUDIO_IMAGES.denimTrousers, fabric: '12.5 oz Pure Cotton Denim', fit: 'Regular Fit', adjectives: ['Classic', 'Authentic', 'Stone-Wash', 'Mid-Blue', 'Heritage'], nouns: ['Regular Jeans', 'Classic Denim', 'Everyday Jeans'] },
  { categoryId: 'jeans', name: 'Straight Fit', illustration: 'jeans', pattern: 'denim', basePrice: 1849, image: STUDIO_IMAGES.denimTrousers, fabric: '13 oz Rigid Cotton Denim', fit: 'Straight Fit', adjectives: ['Raw', 'Vintage', 'Archival', 'Rinsed', 'True'], nouns: ['Straight Jeans', 'Straight Leg Denim', 'Selvedge Jeans'] },
  { categoryId: 'jeans', name: 'Skinny Fit', illustration: 'jeans', pattern: 'denim', basePrice: 1649, image: STUDIO_IMAGES.denimTrousers, fabric: '11 oz High-Recovery Denim', fit: 'Skinny Fit', adjectives: ['Jet-Black', 'Sculpt', 'Power-Stretch', 'Dark-Wash', 'Clean'], nouns: ['Skinny Jeans', 'Super-Stretch Denim', 'Fitted Jeans'] },
  { categoryId: 'jeans', name: 'Baggy Jeans', illustration: 'jeans', pattern: 'denim', basePrice: 1999, image: STUDIO_IMAGES.denimTrousers, fabric: '13.5 oz Heavy Twill Denim', fit: 'Baggy Wide Fit', adjectives: ['90s', 'Wide-Cut', 'Skater', 'Washed-Grey', 'Ecru'], nouns: ['Baggy Jeans', 'Wide-Leg Denim', 'Loose Jeans'] },
  { categoryId: 'jeans', name: 'Relaxed Fit', illustration: 'jeans', pattern: 'denim', basePrice: 1799, image: STUDIO_IMAGES.denimTrousers, fabric: '12 oz Soft-Rinse Denim', fit: 'Relaxed Tapered', adjectives: ['Easy', 'Comfort', 'Weekday', 'Natural-Indigo', 'Soft'], nouns: ['Relaxed Jeans', 'Carrot Fit Denim', 'Comfort Jeans'] },
  { categoryId: 'jeans', name: 'Bootcut Jeans', illustration: 'jeans', pattern: 'denim', basePrice: 1899, image: STUDIO_IMAGES.denimTrousers, fabric: '12.5 oz Comfort Denim', fit: 'Bootcut Flare', adjectives: ['Retro', 'Dark-Tint', 'Classic', 'Tailored', 'Rinse'], nouns: ['Bootcut Jeans', 'Flared Denim', 'Heritage Cut'] },
  { categoryId: 'jeans', name: 'Ripped Jeans', illustration: 'jeans', pattern: 'denim', basePrice: 1949, image: STUDIO_IMAGES.denimTrousers, fabric: '12 oz Distressed Cotton', fit: 'Slim Tapered', adjectives: ['Knee-Slash', 'Repair-Stitch', 'Worn-In', 'Acid-Tint', 'Raw-Edge'], nouns: ['Ripped Jeans', 'Distressed Denim', 'Street Jeans'] },

  // TROUSERS (7)
  { categoryId: 'trousers', name: 'Formal Trousers', illustration: 'trouser', pattern: 'plain', basePrice: 1699, image: STUDIO_IMAGES.denimTrousers, fabric: 'Tropical Wool-Viscose Blend', fit: 'Tailored Fit', adjectives: ['Pleated', 'Crease-Lock', 'Charcoal', 'Executive', 'Flat-Front'], nouns: ['Formal Trousers', 'Dress Pants', 'Suit Trousers'] },
  { categoryId: 'trousers', name: 'Casual Trousers', illustration: 'trouser', pattern: 'plain', basePrice: 1499, image: STUDIO_IMAGES.denimTrousers, fabric: 'Brushed Cotton Twill', fit: 'Relaxed Fit', adjectives: ['Drawstring', 'Soft-Twill', 'Linen-Blend', 'Smart', 'Easy'], nouns: ['Casual Trousers', 'Lounge Pants', 'Weekend Trousers'] },
  { categoryId: 'trousers', name: 'Slim Fit Trousers', illustration: 'trouser', pattern: 'plain', basePrice: 1599, image: STUDIO_IMAGES.denimTrousers, fabric: '4-Way Stretch Poly-Cotton', fit: 'Slim Fit', adjectives: ['Ankle-Crop', 'Clean-Cut', 'Precision', 'Sleek', 'Stretch'], nouns: ['Slim Trousers', 'Tapered Pants', 'City Trousers'] },
  { categoryId: 'trousers', name: 'Regular Fit Trousers', illustration: 'trouser', pattern: 'plain', basePrice: 1499, image: STUDIO_IMAGES.denimTrousers, fabric: 'Durable Cotton Gabardine', fit: 'Regular Fit', adjectives: ['All-Day', 'Classic', 'Comfort-Waist', 'Refined', 'Core'], nouns: ['Regular Trousers', 'Straight Pants', 'Daily Trousers'] },
  { categoryId: 'trousers', name: 'Cargo Pants', illustration: 'cargo', pattern: 'plain', basePrice: 1799, image: STUDIO_IMAGES.denimTrousers, fabric: 'Ripstop Cotton Canvas', fit: 'Relaxed Utility', adjectives: ['Tactical', '6-Pocket', 'Parachute', 'Field', 'Utility'], nouns: ['Cargo Pants', 'Utility Trousers', 'Combat Pants'] },
  { categoryId: 'trousers', name: 'Chinos', illustration: 'trouser', pattern: 'plain', basePrice: 1499, image: STUDIO_IMAGES.denimTrousers, fabric: 'Peached Organic Cotton Twill', fit: 'Slim Regular', adjectives: ['Sand', 'Stretch', 'Garment-Dyed', 'Heritage', 'Clean'], nouns: ['Chinos', 'Twill Pants', 'Everyday Chinos'] },
  { categoryId: 'trousers', name: 'Joggers', illustration: 'cargo', pattern: 'plain', basePrice: 1299, image: STUDIO_IMAGES.denimTrousers, fabric: '300 GSM Loopback Terry', fit: 'Tapered Cuff', adjectives: ['Athletic', 'Tech-Knit', 'Cargo-Zip', 'Minimal', 'Travel'], nouns: ['Joggers', 'Track Trousers', 'Cuff Pants'] },

  // CASUAL WEAR (5)
  { categoryId: 'casual-wear', name: 'Linen Shirts', illustration: 'shirt', pattern: 'plain', basePrice: 1599, image: STUDIO_IMAGES.jacketsCasual, fabric: '100% European Flax Linen', fit: 'Easy Fit', adjectives: ['Resort', 'Mandarin', 'Pure', 'Washed', 'Coastal'], nouns: ['Linen Shirt', 'Summer Shirt', 'Atelier Shirt'] },
  { categoryId: 'casual-wear', name: 'Co-Ord Sets', illustration: 'shirt', pattern: 'striped', basePrice: 2199, image: STUDIO_IMAGES.jacketsCasual, fabric: 'Textured Cotton Slub', fit: 'Relaxed Fit', adjectives: ['Weekend', 'Resort', 'Tonal', 'Minimal', 'Travel'], nouns: ['Co-Ord Set', 'Two-Piece Set', 'Matching Set'] },
  { categoryId: 'casual-wear', name: 'Overshirts', illustration: 'jacket', pattern: 'checks', basePrice: 1899, image: STUDIO_IMAGES.jacketsCasual, fabric: 'Heavy Brushed Twill', fit: 'Boxy Layering', adjectives: ['Utility', 'Flannel', 'Canvas', 'Studio', 'Workwear'], nouns: ['Overshirt', 'Shacket', 'Layer Shirt'] },
  { categoryId: 'casual-wear', name: 'Sweatshirts', illustration: 'tshirt', pattern: 'plain', basePrice: 1399, image: STUDIO_IMAGES.tshirts, fabric: '340 GSM Fleece Cotton', fit: 'Relaxed Fit', adjectives: ['Brushed', 'Crew', 'Half-Zip', 'Garment-Wash', 'Heavy'], nouns: ['Sweatshirt', 'Pullover', 'Fleece Crew'] },
  { categoryId: 'casual-wear', name: 'Hoodies', illustration: 'jacket', pattern: 'plain', basePrice: 1599, image: STUDIO_IMAGES.jacketsCasual, fabric: '360 GSM French Terry', fit: 'Oversized Fit', adjectives: ['Core', 'Boxy', 'Zip-Up', 'Essential', 'Heavyweight'], nouns: ['Hoodie', 'Fleece Hoodie', 'Layer Hoodie'] },

  // FORMAL WEAR (5)
  { categoryId: 'formal-wear', name: 'Blazers', illustration: 'blazer', pattern: 'plain', basePrice: 3999, image: STUDIO_IMAGES.shirts, fabric: 'Fine Wool-Blend Twill', fit: 'Tailored Slim', adjectives: ['Single-Breasted', 'Structured', 'Peak-Lapel', 'Textured', 'Evening'], nouns: ['Blazer', 'Suit Jacket', 'Formal Coat'] },
  { categoryId: 'formal-wear', name: 'Dress Shirts', illustration: 'shirt', pattern: 'striped', basePrice: 1599, image: STUDIO_IMAGES.shirts, fabric: 'Non-Iron 2-Ply Cotton', fit: 'Tailored Fit', adjectives: ['French-Cuff', 'Fine-Twill', 'Broadcloth', 'Satin', 'Crisp'], nouns: ['Dress Shirt', 'Formal Shirt', 'Office Shirt'] },
  { categoryId: 'formal-wear', name: 'Waistcoats', illustration: 'blazer', pattern: 'plain', basePrice: 1999, image: STUDIO_IMAGES.shirts, fabric: 'Woven Suiting Fabric', fit: 'Slim Fit', adjectives: ['5-Button', 'Textured', 'Classic', 'Tailored', 'Occasion'], nouns: ['Waistcoat', 'Suit Vest', 'Formal Vest'] },
  { categoryId: 'formal-wear', name: 'Pleated Trousers', illustration: 'trouser', pattern: 'plain', basePrice: 1899, image: STUDIO_IMAGES.denimTrousers, fabric: 'High-Twist Tropical Blend', fit: 'Relaxed Tapered', adjectives: ['Double-Pleat', 'Side-Tab', 'Sartorial', 'Crisp', 'Classic'], nouns: ['Pleated Trousers', 'Tailored Pants', 'Formal Bottom'] },
  { categoryId: 'formal-wear', name: 'Suit Sets', illustration: 'blazer', pattern: 'plain', basePrice: 5499, image: STUDIO_IMAGES.shirts, fabric: 'Super 110s Blend', fit: 'Tailored Fit', adjectives: ['Two-Piece', 'Executive', 'Evening', 'Ceremonial', 'Modern'], nouns: ['Suit Set', 'Tailored Suit', 'Formal Ensemble'] },

  // TRADITIONAL WEAR (5)
  { categoryId: 'traditional-wear', name: 'Festive Kurtas', illustration: 'kurta', pattern: 'embroidered', basePrice: 1899, image: STUDIO_IMAGES.traditional, fabric: 'Chanderi & Raw Silk Blend', fit: 'Straight Regular', adjectives: ['Zari-Trim', 'Raw-Silk', 'Mandarin', 'Minimal', 'Royal'], nouns: ['Festive Kurta', 'Occasion Kurta', 'Silk Kurta'] },
  { categoryId: 'traditional-wear', name: 'Cotton Kurtas', illustration: 'kurta', pattern: 'plain', basePrice: 1199, image: STUDIO_IMAGES.traditional, fabric: 'Handloom Mulmul Cotton', fit: 'Comfort Straight', adjectives: ['Slub', 'Breezy', 'Hand-Woven', 'Pintuck', 'Classic'], nouns: ['Cotton Kurta', 'Daily Kurta', 'Short Kurta'] },
  { categoryId: 'traditional-wear', name: 'Kurta Pyjama Sets', illustration: 'kurta', pattern: 'embroidered', basePrice: 2499, image: STUDIO_IMAGES.traditional, fabric: 'Art Silk & Cotton Satin', fit: 'Regular Fit', adjectives: ['Sankranti', 'Diwali', 'Wedding', 'Tonal', 'Heritage'], nouns: ['Kurta Set', 'Pyjama Set', 'Festive Ensemble'] },
  { categoryId: 'traditional-wear', name: 'Nehru Jackets', illustration: 'blazer', pattern: 'embroidered', basePrice: 2299, image: STUDIO_IMAGES.traditional, fabric: 'Jacquard & Raw Silk', fit: 'Tailored Fit', adjectives: ['Bandi', 'Woven', 'Matte-Silk', 'Textured', 'Ceremonial'], nouns: ['Nehru Jacket', 'Modi Vest', 'Festive Bandi'] },
  { categoryId: 'traditional-wear', name: 'Pathani & Ethnic Shirts', illustration: 'kurta', pattern: 'plain', basePrice: 1499, image: STUDIO_IMAGES.traditional, fabric: 'Washed Linen Cotton', fit: 'Relaxed Fit', adjectives: ['Deccan', 'Roll-Sleeve', 'Heritage', 'Festive', 'Pleated'], nouns: ['Ethnic Shirt', 'Pathani Kurta', 'Band-Collar Kurta'] },

  // JACKETS (5)
  { categoryId: 'jackets', name: 'Utility Overshirts', illustration: 'jacket', pattern: 'plain', basePrice: 2299, image: STUDIO_IMAGES.jacketsCasual, fabric: 'Heavy Cotton Twill', fit: 'Regular Layer', adjectives: ['Amber', 'Field', 'Chore', 'Patch-Pocket', 'Studio'], nouns: ['Utility Jacket', 'Chore Coat', 'Twill Overshirt'] },
  { categoryId: 'jackets', name: 'Denim Jackets', illustration: 'jacket', pattern: 'denim', basePrice: 2499, image: STUDIO_IMAGES.jacketsCasual, fabric: '13 oz Indigo Cotton Denim', fit: 'Regular Fit', adjectives: ['Trucker', 'Washed', 'Raw', 'Vintage', 'Black-Denim'], nouns: ['Denim Jacket', 'Trucker Coat', 'Jean Jacket'] },
  { categoryId: 'jackets', name: 'Bomber Jackets', illustration: 'jacket', pattern: 'plain', basePrice: 2699, image: STUDIO_IMAGES.jacketsCasual, fabric: 'Matte Water-Repellent Twill', fit: 'Modern Fit', adjectives: ['Flight', 'Rib-Cuff', 'Minimal', 'Evening', 'Core'], nouns: ['Bomber Jacket', 'Zip Jacket', 'Shell Bomber'] },
  { categoryId: 'jackets', name: 'Quilted Jackets', illustration: 'jacket', pattern: 'plain', basePrice: 2999, image: STUDIO_IMAGES.jacketsCasual, fabric: 'Insulated Matte Nylon', fit: 'Regular Fit', adjectives: ['Puffer', 'Diamond-Quilt', 'Packable', 'Winter', 'Light'], nouns: ['Quilted Jacket', 'Padded Coat', 'Warm Jacket'] },
  { categoryId: 'jackets', name: 'Windcheaters', illustration: 'jacket', pattern: 'plain', basePrice: 1999, image: STUDIO_IMAGES.jacketsCasual, fabric: 'Breathable Ripstop Shell', fit: 'Athletic Fit', adjectives: ['Monsoon', 'Zip-Hood', 'Packable', 'City', 'Active'], nouns: ['Windcheater', 'Anorak', 'Shell Jacket'] },

  // SHORTS (4)
  { categoryId: 'shorts', name: 'Chino Shorts', illustration: 'shorts', pattern: 'plain', basePrice: 899, image: STUDIO_IMAGES.tshirts, fabric: 'Stretch Cotton Twill', fit: 'Tailored Mid-Thigh', adjectives: ['Sand', 'Clean', 'Resort', 'Flat-Front', 'Core'], nouns: ['Chino Shorts', 'Twill Shorts', 'Smart Shorts'] },
  { categoryId: 'shorts', name: 'Cargo Shorts', illustration: 'shorts', pattern: 'plain', basePrice: 999, image: STUDIO_IMAGES.tshirts, fabric: 'Washed Cotton Ripstop', fit: 'Relaxed Fit', adjectives: ['Utility', 'Multi-Pocket', 'Field', 'Outdoor', 'Comfort'], nouns: ['Cargo Shorts', 'Pocket Shorts', 'Travel Shorts'] },
  { categoryId: 'shorts', name: 'Denim Shorts', illustration: 'shorts', pattern: 'denim', basePrice: 1099, image: STUDIO_IMAGES.denimTrousers, fabric: '11.5 oz Stretch Denim', fit: 'Regular Fit', adjectives: ['Cuffed', 'Raw-Edge', 'Mid-Blue', 'Vintage', 'Jet-Black'], nouns: ['Denim Shorts', 'Jean Shorts', 'Cut-Off Shorts'] },
  { categoryId: 'shorts', name: 'Lounge Shorts', illustration: 'shorts', pattern: 'plain', basePrice: 699, image: STUDIO_IMAGES.tshirts, fabric: '240 GSM French Terry', fit: 'Easy Fit', adjectives: ['Cotton', 'Drawstring', 'Soft-Terry', 'Weekend', 'Minimal'], nouns: ['Lounge Shorts', 'Knit Shorts', 'Relaxed Shorts'] },
];

function buildStockMatrix(colors: ColorOption[], seedIndex: number): StockMatrix {
  const matrix: StockMatrix = {};
  colors.forEach((color, cIdx) => {
    const row: Record<GarmentSize, number> = { S: 0, M: 0, L: 0, XL: 0, XXL: 0 };
    GARMENT_SIZES.forEach((size, sIdx) => {
      // Deterministic varied stock realistic for retail (with occasional low stock / 0 for realism)
      const val = ((seedIndex * 7 + cIdx * 5 + sIdx * 3) % 18) + 2;
      row[size] = seedIndex % 17 === 0 && sIdx === 4 && cIdx === 1 ? 0 : val;
    });
    matrix[color.name] = row;
  });
  return matrix;
}

export const SEED_SUBCATEGORIES: SubcategoryRecord[] = SUBCATEGORY_BLUEPRINTS.map((bp) => ({
  id: `${bp.categoryId}--${slugify(bp.name)}`,
  categoryId: bp.categoryId,
  name: bp.name,
  slug: slugify(bp.name),
  active: true,
}));

export const SEED_PRODUCTS: ProductRecord[] = (() => {
  const items: ProductRecord[] = [];
  let globalIdx = 1;

  SUBCATEGORY_BLUEPRINTS.forEach((bp, bpIdx) => {
    const subcategoryId = `${bp.categoryId}--${slugify(bp.name)}`;
    const catCode = bp.categoryId.slice(0, 3).toUpperCase();
    const subCode = slugify(bp.name).slice(0, 3).toUpperCase();

    for (let i = 0; i < 5; i++) {
      const palette = COLOR_PALETTES[(bpIdx + i) % COLOR_PALETTES.length];
      const colors: ColorOption[] = palette.map((c) => ({ ...c }));
      const priceDelta = (i - 2) * 100;
      const sellingPrice = Math.max(449, bp.basePrice + priceDelta);
      const discountPercent = [15, 20, 25, 30, 10][(bpIdx + i) % 5];
      const originalPrice = Math.round(sellingPrice / (1 - discountPercent / 100) / 10) * 10 - 1;
      const noun = bp.nouns[i % bp.nouns.length];
      const name = `${bp.adjectives[i]} ${noun}`;
      const id = `VCS-${catCode}-${subCode}-${String(bpIdx + 1).padStart(2, '0')}${i + 1}`;
      const sku = `${catCode}${String(globalIdx).padStart(4, '0')}`;

      const secondaryGalleryImage =
        bp.categoryId === 'shirts'
          ? STUDIO_IMAGES.jacketsCasual
          : bp.categoryId === 'traditional-wear'
          ? STUDIO_IMAGES.hero
          : bp.categoryId === 'jeans' || bp.categoryId === 'trousers'
          ? STUDIO_IMAGES.shirts
          : STUDIO_IMAGES.hero;

      items.push({
        id,
        sku,
        name,
        description: `Crafted in ${bp.fabric.toLowerCase()} with a ${bp.fit.toLowerCase()} silhouette. Designed for breathable all-day wear in Anantapur climates with reinforced seams and durable finish. (Demo inventory listing — owner can replace photos and verify stock from the Dashboard.)`,
        categoryId: bp.categoryId,
        subcategoryId,
        sellingPrice,
        originalPrice,
        discountPercent,
        colors,
        sizes: [...GARMENT_SIZES],
        stockByColorSize: buildStockMatrix(colors, globalIdx),
        images: [bp.image, secondaryGalleryImage],
        illustrationType: bp.illustration,
        pattern: bp.pattern,
        isNewArrival: i === 0 || (bpIdx % 4 === 0 && i === 1),
        isBestSeller: i === 1 || (bpIdx % 3 === 0 && i === 2),
        isTrending: i === 2 || (bpIdx % 5 === 0 && i === 0),
        isOffer: discountPercent >= 25,
        isSoldOut: false,
        isDemoInventory: true,
        fabric: bp.fabric,
        fit: bp.fit,
        care: 'Cold machine wash separately. Dry in shade. Warm iron inside out.',
      });

      globalIdx += 1;
    }
  });

  return items;
})();

export const SEED_REVIEWS: ReviewRecord[] = [
  {
    id: 'sample-rev-1',
    ownerId: 'demo-seed',
    authorName: 'Prakash Reddy',
    productId: SEED_PRODUCTS[0].id,
    rating: 5,
    comment: 'Clean cotton check shirt with a sharp collar and accurate sizing. Picked up directly at Kamalanagar.',
    verified: false,
  },
  {
    id: 'sample-rev-2',
    ownerId: 'demo-seed',
    authorName: 'Harsha Vardhan',
    productId: SEED_PRODUCTS[45].id,
    rating: 5,
    comment: 'The heavyweight oversized tee feels substantial and holds its shape well after multiple washes.',
    verified: false,
  },
  {
    id: 'sample-rev-3',
    ownerId: 'demo-seed',
    authorName: 'Sandeep Kumar',
    productId: SEED_PRODUCTS[200]?.id || SEED_PRODUCTS[0].id,
    rating: 5,
    comment: 'Booked our festive kurta set through WhatsApp and everything matched nicely for the family function.',
    verified: false,
  },
];
