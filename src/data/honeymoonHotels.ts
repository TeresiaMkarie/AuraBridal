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
  summary: string;
  image: string;
  rating: string;
  nightlyRateUsd: number;
  residentRateUsd: number;
  boardBasis: string;
  honeymoonPerk: string;
}

export const KENYA_HONEYMOON_HOTELS: HoneymoonHotel[] = [
  {
    id: 'hm-alfajiri',
    name: 'Alfajiri Villas',
    location: 'Diani Beach',
    region: 'Diani Beach',
    summary: 'Private cliffside villas with infinity pools and direct white-sand beach access.',
    image: alfajiriDianiImg,
    rating: '4.98',
    nightlyRateUsd: 950,
    residentRateUsd: 680,
    boardBasis: 'All-Inclusive · Butler & Chef',
    honeymoonPerk: 'Sunset cruise & couples massage',
  },
  {
    id: 'hm-ridge-cabin',
    name: 'The Ridge Cabin',
    location: 'Limuru Highlands',
    region: 'Highlands',
    summary: 'Cozy timber cabins overlooking misty tea hills with heated plunge pool and sauna.',
    image: ridgeCabinImg,
    rating: '4.86',
    nightlyRateUsd: 145,
    residentRateUsd: 95,
    boardBasis: 'Half Board · Spa & Sauna',
    honeymoonPerk: 'Rose-petal turndown & sparkling wine',
  },
  {
    id: 'hm-hemingways-watamu',
    name: 'Hemingways Watamu',
    location: 'Watamu Marine Park',
    region: 'Watamu',
    summary: 'Whitewashed beachfront suites overlooking clear turquoise reef waters and sunset coves.',
    image: hemingwaysWatamuImg,
    rating: '4.92',
    nightlyRateUsd: 440,
    residentRateUsd: 310,
    boardBasis: 'Half Board · Ocean Suite',
    honeymoonPerk: 'Starlight dinner & suite upgrade',
  },
  {
    id: 'hm-medina-palms',
    name: 'Medina Palms',
    location: 'Turtle Bay, Watamu',
    region: 'Watamu',
    summary: 'Swahili-Mediterranean penthouses framed by tropical water gardens and ocean spa.',
    image: medinaWatamuImg,
    rating: '4.89',
    nightlyRateUsd: 390,
    residentRateUsd: 265,
    boardBasis: 'Half Board · Ocean Penthouse',
    honeymoonPerk: 'Couples spa ritual & prosecco',
  },
  {
    id: 'hm-angama-mara',
    name: 'Angama Mara',
    location: 'Maasai Mara',
    region: 'Safari & Lamu',
    summary: 'Glass-fronted luxury tents suspended high on the escarpment above the Mara plains.',
    image: angamaMaraImg,
    rating: '4.99',
    nightlyRateUsd: 1180,
    residentRateUsd: 820,
    boardBasis: 'Full Board · Game Drives',
    honeymoonPerk: 'Crest champagne picnic & sundowners',
  },
  {
    id: 'hm-majlis-lamu',
    name: 'The Majlis Resort',
    location: 'Manda Island, Lamu',
    region: 'Safari & Lamu',
    summary: 'Car-free Swahili island retreat with beachfront pools and golden-hour dhow sails.',
    image: majlisLamuImg,
    rating: '4.91',
    nightlyRateUsd: 495,
    residentRateUsd: 340,
    boardBasis: 'Half Board · Dhow Transfers',
    honeymoonPerk: 'Private sunset dhow sail',
  },
];
