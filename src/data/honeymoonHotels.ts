import alfajiriDianiImg from '../assets/images/honeymoon_alfajiri_diani_1796249028624.jpg';
import ridgeCabinImg from '../assets/images/honeymoon_ridge_cabin_1796249028468.jpg';
import hemingwaysWatamuImg from '../assets/images/honeymoon_hemingways_watamu_1796249029253.jpg';
import medinaWatamuImg from '../assets/images/honeymoon_medina_watamu_1796249029582.jpg';
import angamaMaraImg from '../assets/images/honeymoon_angama_mara_1796249029787.jpg';
import majlisLamuImg from '../assets/images/honeymoon_majlis_lamu_1796249030421.jpg';

export type HoneymoonRegion = 'Diani Beach' | 'Watamu' | 'Highlands' | 'Safari & Lamu';

export interface HoneymoonHotel {
  id: string;
  name: string;
  location: string;
  region: HoneymoonRegion;
  tagline: string;
  description: string;
  image: string;
  rating: string;
  nightlyRateUsd: number;
  residentRateUsd: number;
  boardBasis: string;
  highlights: string[];
  honeymoonPerk: string;
  bestTime: string;
  website: string;
}

export const KENYA_HONEYMOON_HOTELS: HoneymoonHotel[] = [
  {
    id: 'hm-alfajiri',
    name: 'Alfajiri Villas',
    location: 'Diani Beach, South Coast',
    region: 'Diani Beach',
    tagline: 'Private oceanfront villas with dedicated butler and cliffside infinity pools',
    description:
      'Elevated above the powdery white sands of Diani Beach, Alfajiri offers three ultra-exclusive villas with private pools spilling toward the turquoise Indian Ocean, personal chef dining, and total coastal seclusion.',
    image: alfajiriDianiImg,
    rating: '4.98',
    nightlyRateUsd: 950,
    residentRateUsd: 680,
    boardBasis: 'All-Inclusive · Private Butler & Chef',
    highlights: [
      'Private infinity pool overlooking Diani reef',
      'Candlelit seafood dinners right on the tide line',
      'In-villa couples massage & chauffeur transfers',
    ],
    honeymoonPerk: 'Complimentary sunset champagne cruise & couples ocean-view massage',
    bestTime: 'Dec – Mar & Jul – Oct',
    website: 'alfajirivillas.com',
  },
  {
    id: 'hm-ridge-cabin',
    name: 'The Ridge Cabin Resort',
    location: 'Limuru Tea Highlands, Near Nairobi',
    region: 'Highlands',
    tagline: 'Insulated timber cabins tucked inside misty emerald tea estates',
    description:
      'Designed for cozy, romantic highland mornings just outside Nairobi, Ridge Cabin features warm handcrafted wooden cabins, rolling green tea plantation views, heated outdoor pool, sauna, and fireplace lounges.',
    image: ridgeCabinImg,
    rating: '4.86',
    nightlyRateUsd: 145,
    residentRateUsd: 95,
    boardBasis: 'Half Board · Spa & Tea Estate Access',
    highlights: [
      'Heated highland plunge pool & private sauna',
      'Fireside dining overlooking misty tea valleys',
      'Private guided tea farm & waterfall walks',
    ],
    honeymoonPerk: 'Complimentary rose-petal cabin turndown & sparkling wine by the firepit',
    bestTime: 'Year-round cool escape',
    website: 'superiorhotelskenya.com',
  },
  {
    id: 'hm-hemingways-watamu',
    name: 'Hemingways Watamu',
    location: 'Watamu Marine Park, North Coast',
    region: 'Watamu',
    tagline: 'Iconic whitewashed beachfront elegance on Kenya’s clearest coral bay',
    description:
      'Positioned along the protected waters of Watamu Marine National Park, Hemingways blends classic coastal architecture with botanical spa suites, ocean-view balconies, and private dhow excursions over vibrant coral reefs.',
    image: hemingwaysWatamuImg,
    rating: '4.92',
    nightlyRateUsd: 440,
    residentRateUsd: 310,
    boardBasis: 'Half Board · Beachfront Ocean Suite',
    highlights: [
      'Direct white-sand access to Watamu Marine Reserve',
      'Botanical spa & oceanfront sunset bar',
      'Snorkeling with sea turtles & reef excursions',
    ],
    honeymoonPerk: 'Private rooftop starlight dinner & complimentary suite upgrade',
    bestTime: 'Oct – Apr & Aug – Sep',
    website: 'hemingways-collection.com',
  },
  {
    id: 'hm-medina-palms',
    name: 'Medina Palms',
    location: 'Turtle Bay, Watamu',
    region: 'Watamu',
    tagline: 'Swahili-Mediterranean penthouses and serene tropical water gardens',
    description:
      'Set amid lush coastal palms and reflective courtyard pools, Medina Palms pairs intricate Swahili domes and carved archways with plunge-pool suites, Sakina Ocean Spa rituals, and intimate lagoon dining.',
    image: medinaWatamuImg,
    rating: '4.89',
    nightlyRateUsd: 390,
    residentRateUsd: 265,
    boardBasis: 'Half Board · Luxury Ocean Penthouse',
    highlights: [
      'Private rooftop plunge pool & daybed terrace',
      'Sakina Ocean Spa couples wellness rituals',
      'Mida Creek paddleboarding & sunset cocktails',
    ],
    honeymoonPerk: 'Sakina couples aromatherapy ritual & chilled prosecco on arrival',
    bestTime: 'Nov – Mar & Jul – Oct',
    website: 'medinapalms.com',
  },
  {
    id: 'hm-angama-mara',
    name: 'Angama Mara',
    location: 'Oloololo Escarpment, Maasai Mara',
    region: 'Safari & Lamu',
    tagline: 'Glass-fronted luxury tented suites suspended high above the Great Rift Valley',
    description:
      'High above the savannah plains on the edge of the Rift Valley, Angama Mara delivers cinematic Out-of-Africa panoramas, private 4x4 game drives, dawn hot-air balloon flights, and champagne bush breakfasts.',
    image: angamaMaraImg,
    rating: '4.99',
    nightlyRateUsd: 1180,
    residentRateUsd: 820,
    boardBasis: 'Full Board · Private Game Drives Included',
    highlights: [
      'Floor-to-ceiling glass tent overlooking the Mara',
      'Sunrise hot-air balloon safari & bush breakfast',
      'Private escarpment picnic & stargazing deck',
    ],
    honeymoonPerk: 'Private Maasai blessing ceremony & Out-of-Africa crest champagne picnic',
    bestTime: 'Jun – Oct & Dec – Mar',
    website: 'angama.com',
  },
  {
    id: 'hm-majlis-lamu',
    name: 'The Majlis Resort',
    location: 'Manda Island, Lamu Archipelago',
    region: 'Safari & Lamu',
    tagline: 'Car-free Swahili island sanctuary reached by traditional wooden dhow',
    description:
      'On peaceful Manda Island across from historic Lamu Old Town, The Majlis features hand-carved Swahili timber suites, two beachfront infinity pools, and romantic golden-hour dhow sails along quiet mangrove channels.',
    image: majlisLamuImg,
    rating: '4.91',
    nightlyRateUsd: 495,
    residentRateUsd: 340,
    boardBasis: 'Half Board · Island Suite & Dhow Transfer',
    highlights: [
      'Private sunset dhow sailing across Lamu Bay',
      'Beachfront infinity pools & Swahili architecture',
      'Private sandbank picnic & spice market tour',
    ],
    honeymoonPerk: 'Complimentary private sunset dhow sail & beachfront lobster dinner',
    bestTime: 'Dec – Mar & Aug – Oct',
    website: 'themajlisresorts.com',
  },
];
