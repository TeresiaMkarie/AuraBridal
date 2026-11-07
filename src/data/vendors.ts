export interface VendorReview {
  author: string;
  role: string;
  date: string;
  comment: string;
  rating: number;
}

export interface VendorItem {
  id: string;
  name: string;
  category: string;
  price: string;
  location: string;
  match: string;
  image: string;
  rating: number;
  reviewCount: number;
  leadTime: string;
  experience: string;
  phone: string;
  email: string;
  instagram: string;
  about: string;
  services: string[];
  portfolio: string[];
  reviews: VendorReview[];
}

export const ALL_VENDORS: VendorItem[] = [
  // Page 1
  {
    id: 'v1',
    name: 'Bella Flora Studio',
    category: 'Photography',
    price: '$3,500 - $8,000',
    location: 'San Francisco, CA',
    match: '98% match',
    image: '/images/real-wedding-paris.jpg',
    rating: 4.95,
    reviewCount: 42,
    leadTime: '4–6 months advance booking',
    experience: '11 years fine art editorial bridal photography',
    phone: '+1 (415) 890-2341',
    email: 'atelier@bellafloraphotos.com',
    instagram: '@bellaflorastudio',
    about: 'Bella Flora Studio specializes in romantic, editorial fine-art bridal photography with luminous natural light and poetic composition. Combining medium-format film aesthetic with modern high-speed digital capture, our signature look balances timeless poise with spontaneous emotional authenticity.',
    services: [
      'Full-day bespoke ceremony & reception coverage (up to 10 hours)',
      'Dual principal photographers with medium-format film gear',
      'Private online archival proofing gallery with full print release',
      'Handcrafted Italian linen heirloom album with embossed gilded lettering',
      'Complimentary pre-wedding engagement portrait session'
    ],
    portfolio: [
      '/images/real-wedding-paris.jpg',
      '/images/real-wedding-ravello.jpg',
      '/images/bridal-veil.jpg',
      '/images/gown-vivienne.jpg'
    ],
    reviews: [
      {
        author: 'Elena Rostova',
        role: 'Bride (Napa Valley)',
        date: 'September 2025',
        comment: 'Bella Flora captured our wedding with such effortless grace. Looking through our gallery felt like stepping into the pages of Vogue Bridal.',
        rating: 5
      },
      {
        author: 'Chloe & Marcus',
        role: 'Bride & Groom (San Francisco)',
        date: 'July 2025',
        comment: 'They made us feel so relaxed and natural in front of the lens. Every delicate detail of my French lace veil was captured in poetic light.',
        rating: 5
      }
    ]
  },
  {
    id: 'v2',
    name: 'Bella Flora Studio',
    category: 'Videography',
    price: '$3,500 - $8,000',
    location: 'San Francisco, CA',
    match: '98% match',
    image: '/images/real-wedding-ravello.jpg',
    rating: 4.92,
    reviewCount: 36,
    leadTime: '3–5 months advance booking',
    experience: '9 years cinematic wedding cinematography',
    phone: '+1 (415) 890-2342',
    email: 'cinema@bellaflorastudio.com',
    instagram: '@bellaflorafilms',
    about: 'Crafting cinematic short films that capture the soul and rhythm of your wedding celebration. Shot in 4K with anamorphic vintage glass and color-graded by dedicated film colorists, our motion vignettes turn cherished vows and laughter into heirloom motion cinema.',
    services: [
      'Cinematic 8–10 minute feature highlight film with licensed score',
      'Full multi-camera documentary recording of vows & champagne speeches',
      '60-second vertical social teaser reel delivered within 72 hours',
      'Licensed 4K drone aerial cinematography for venue establishing shots',
      'Custom engraved wooden keepsake drive with raw archive footage'
    ],
    portfolio: [
      '/images/real-wedding-ravello.jpg',
      '/images/real-wedding-paris.jpg',
      '/images/gown-celestia.jpg',
      '/images/bridal-gown-1.jpg'
    ],
    reviews: [
      {
        author: 'Sophia Chen',
        role: 'Bride (Carmel-by-the-Sea)',
        date: 'October 2025',
        comment: 'We cried happy tears watching our highlight reel! The music choice, the drone shots of the cliffs, and our vow audio was mixed so beautifully.',
        rating: 5
      }
    ]
  },
  {
    id: 'v3',
    name: 'Bella Flora Studio',
    category: 'Floral Design',
    price: '$3,500 - $8,000',
    location: 'San Francisco, CA',
    match: '98% match',
    image: '/images/bridal-gown-1.jpg',
    rating: 4.97,
    reviewCount: 51,
    leadTime: '2–4 months advance booking',
    experience: '14 years European floral architecture',
    phone: '+1 (415) 890-2343',
    email: 'botanicals@bellaflorastudio.com',
    instagram: '@bellaflorabotanicals',
    about: 'Sculptural garden florals, romantic asymmetric ceremony arches, and bespoke bridal bouquets curated from Dutch heirloom roses, gardenias, and seasonal greenery. Every installation is designed to complement your gown and architectural venue aesthetic.',
    services: [
      'Full ceremony arch installation & hanging floral chandeliers',
      'Hand-tied silk ribbon bridal bouquet and matching attendant florals',
      'Bespoke tablescape styling with hand-poured taper candles and brass urns',
      'On-site installation and post-reception teardown & floral donation service',
      'In-person floral mock-up and tablescape tasting consultation'
    ],
    portfolio: [
      '/images/bridal-gown-1.jpg',
      '/images/bridal-gown-2.jpg',
      '/images/wedding-catering.jpg',
      '/images/real-wedding-paris.jpg'
    ],
    reviews: [
      {
        author: 'Audrey Sinclair',
        role: 'Bride (Sonoma)',
        date: 'August 2025',
        comment: 'The scent of garden roses and French jasmine as I walked down the aisle was breathtaking. Guests could not stop raving about our suspended floral arch!',
        rating: 5
      }
    ]
  },
  {
    id: 'v4',
    name: 'Bella Flora Studio',
    category: 'Catering',
    price: '$3,500 - $8,000',
    location: 'San Francisco, CA',
    match: '98% match',
    image: '/images/wedding-catering.jpg',
    rating: 4.98,
    reviewCount: 64,
    leadTime: '3–6 months advance booking',
    experience: '15 years Michelin-trained culinary direction',
    phone: '+1 (415) 890-2344',
    email: 'dining@bellaflorastudio.com',
    instagram: '@bellafloratable',
    about: 'Farm-to-table culinary experiences blending classic French gastronomy with organic coastal ingredients. From handcrafted canapés paired with vintage champagne to multi-course plated banquets, our culinary team delivers impeccable white-glove hospitality.',
    services: [
      'Custom 4-course plated dinner menu with organic seasonal sourcing',
      'Hand-passed cocktail hour hors d’oeuvres with raw oyster bar station',
      'Dedicated private sommelier wine & vintage Champagne pairing',
      'Full white-glove waitstaff, bar captains, and event culinary team',
      'Comprehensive private menu tasting for the couple and parents'
    ],
    portfolio: [
      '/images/wedding-catering.jpg',
      '/images/bridal-clutch.jpg',
      '/images/real-wedding-paris.jpg',
      '/images/gown-genevieve.jpg'
    ],
    reviews: [
      {
        author: 'Vivienne Sterling',
        role: 'Bride (San Francisco)',
        date: 'June 2025',
        comment: 'Hands down the best wedding dinner our guests have ever tasted. The sea bass with saffron emulsion and the midnight truffle fries were unforgettable.',
        rating: 5
      }
    ]
  },

  // Page 2
  {
    id: 'v5',
    name: 'Karen Flagship Atelier',
    category: 'Haute Couture Bridal',
    price: '$4,200 - $12,000',
    location: 'Karen Road, Karen, Nairobi',
    match: '98% match',
    image: '/images/gown-vivienne.jpg',
    rating: 5.0,
    reviewCount: 48,
    leadTime: '4–7 months advance booking',
    experience: '16 years bespoke couture bridal gown creation',
    phone: '+254 712 900 120',
    email: 'karen@aurabridal.co.ke',
    instagram: '@aurabridal.karen',
    about: 'Nestled in the lush leafy tranquility of Karen, Nairobi, our Flagship Atelier creates custom bespoke bridal masterpieces from pure Italian silk faille, French Chantilly lace, and handcrafted corsetry tailored down to the millimeter.',
    services: [
      'Bespoke pattern drafting and muslin toile prototype fitting',
      'Private salon fitting sessions with complimentary reserve Champagne tasting',
      'Hand-embroidered custom monograms and cathedral veil pairing',
      'Dedicated master seamstress present for day-of bridal dressing service',
      'Archival preservation box and silk gown storage travel case'
    ],
    portfolio: [
      '/images/gown-vivienne.jpg',
      '/images/gown-celestia.jpg',
      '/images/gown-genevieve.jpg',
      '/images/bridal-veil.jpg'
    ],
    reviews: [
      {
        author: 'Wanjiku Kamau',
        role: 'Bride (Nairobi)',
        date: 'November 2025',
        comment: 'Wearing my custom Vivienne gown on my wedding day at Karen Blixen was magical. The corsetry was so supportive yet comfortable for 12 hours!',
        rating: 5
      }
    ]
  },
  {
    id: 'v6',
    name: 'Westlands Styling Suite',
    category: 'Bridal Footwear & Accessories',
    price: '$800 - $2,500',
    location: 'Rhapta Road, Westlands, Nairobi',
    match: '96% match',
    image: '/images/bridal-shoes-sandals.jpg',
    rating: 4.93,
    reviewCount: 39,
    leadTime: '1–2 months advance booking',
    experience: '8 years luxury accessories & footwear curation',
    phone: '+254 722 811 450',
    email: 'westlands@aurabridal.co.ke',
    instagram: '@aurabridal.westlands',
    about: 'An intimate styling haven on Rhapta Road offering handcrafted Italian bridal stilettos, block-heel satin sandals, pearl-encrusted minaudières, and bespoke shoe clips engineered for unmatched comfort from ceremony to reception dance floor.',
    services: [
      'One-on-one bridal footwear fitting with ergonomic memory-cushioning service',
      'Custom dye-to-match fabric service for bridal party footwear',
      'Curated bridal handbag & evening clutch pairing consultation',
      'Engraved sole personalization with wedding date and couple initials',
      'Complimentary shoe stretching and heel protector fitting'
    ],
    portfolio: [
      '/images/bridal-shoes-sandals.jpg',
      '/images/bridal-shoes.jpg',
      '/images/bridal-clutch.jpg',
      '/images/jewelry-set.jpg'
    ],
    reviews: [
      {
        author: 'Zainab Omar',
        role: 'Bride (Nairobi)',
        date: 'October 2025',
        comment: 'I danced until 3 AM in my Aura satin block heels without a single blister! The sole engraving was such a romantic surprise for my groom.',
        rating: 5
      }
    ]
  },
  {
    id: 'v7',
    name: 'Gigiri Private Suite',
    category: 'Cathedral Veils & Fine Tulle',
    price: '$650 - $1,800',
    location: 'UN Crescent, Gigiri, Nairobi',
    match: '95% match',
    image: '/images/bridal-veil.jpg',
    rating: 4.96,
    reviewCount: 31,
    leadTime: '1–3 months advance booking',
    experience: '10 years artisanal lace and veil crafting',
    phone: '+254 733 400 982',
    email: 'gigiri@aurabridal.co.ke',
    instagram: '@aurabridal.gigiri',
    about: 'Dedicated exclusively to the art of the veil. From gossamer fingertip tulles to 4-meter cathedral veils trimmed in antique Lyon lace and crystal seed pearls, our Gigiri artisans custom-tailor the perfect crowning flourish for your walk down the aisle.',
    services: [
      'Custom length veil drafting matched to gown train dimensions',
      'Hand-appliquéd floral lace edging matched to gown motifs',
      'Monogrammed blusher embroidery with private couple vows',
      'Premium metal comb installation in 18k gold, rose gold, or silver finish',
      'Complimentary wedding-morning veil steaming and positioning'
    ],
    portfolio: [
      '/images/bridal-veil.jpg',
      '/images/gown-vivienne.jpg',
      '/images/real-wedding-paris.jpg',
      '/images/pearl-earrings.jpg'
    ],
    reviews: [
      {
        author: 'Fatima Al-Mansoor',
        role: 'Bride (Gigiri, Nairobi)',
        date: 'August 2025',
        comment: 'The cathedral veil they made for me was the showstopper of the entire wedding. It floated behind me so effortlessly down the church aisle.',
        rating: 5
      }
    ]
  },
  {
    id: 'v8',
    name: 'Mombasa Coastal Atelier',
    category: 'Destination Weddings & Jewelry',
    price: '$1,200 - $5,000',
    location: 'Nyali, Mombasa, Kenya',
    match: '94% match',
    image: '/images/pearl-earrings.jpg',
    rating: 4.91,
    reviewCount: 27,
    leadTime: '2–4 months advance booking',
    experience: '12 years coastal bridal & fine jewelry design',
    phone: '+254 701 555 830',
    email: 'mombasa@aurabridal.co.ke',
    instagram: '@aurabridal.mombasa',
    about: 'Specialists in breezy Indian Ocean beach weddings, lightweight silk chiffon gowns, and natural saltwater baroque pearl jewelry handcrafted along the Swahili coastline. Perfect for destination ceremonies from Diani to Watamu and Zanzibar.',
    services: [
      'Humidity-resistant bridal gown fabric consulting and styling',
      'Cultured South Sea pearl earrings, chokers, and back-drop necklaces',
      'Barefoot beach bridal jewelry and delicate ankle adornments',
      'Dedicated on-site coastal wedding bridal dresser and travel steamer',
      'Waterproof packaging for beachside ceremony preservation'
    ],
    portfolio: [
      '/images/pearl-earrings.jpg',
      '/images/jewelry-set.jpg',
      '/images/gown-celestia.jpg',
      '/images/bridal-shoes-sandals.jpg'
    ],
    reviews: [
      {
        author: 'Nia Mutua',
        role: 'Bride (Diani Beach)',
        date: 'December 2025',
        comment: 'The baroque pearl drop earrings were stunning in the coastal sunlight, and their lightweight silk gown was a dream in the tropical breeze.',
        rating: 5
      }
    ]
  },

  // Page 3
  {
    id: 'v9',
    name: 'Serena Garden Decor',
    category: 'Ceremony Botanical Architecture',
    price: '$2,800 - $7,500',
    location: 'Nairobi Central, Kenya',
    match: '97% match',
    image: '/images/bridal-gown-2.jpg',
    rating: 4.89,
    reviewCount: 44,
    leadTime: '2–4 months advance booking',
    experience: '13 years botanical ceremony design',
    phone: '+254 720 334 112',
    email: 'decor@serenagardens.co.ke',
    instagram: '@serenagardendecor',
    about: 'Masters of botanical grandeur, transforming ballroom ballrooms and outdoor gardens across Nairobi into enchanted floral sanctuaries. Specializing in cascading wisteria arches, English rose walkways, and warm ambient candlelight installations.',
    services: [
      'Grand circular or rectangular floral ceremony arches with live greenery',
      'Aisle runner floral borders with 100+ glass cylinder hurricane candles',
      'Elevated floral centerpieces with Italian crystal candelabras',
      'Custom upholstered sweetheart table backdrop and monogram projection',
      'Full delivery, setup, and teardown coordination with venue manager'
    ],
    portfolio: [
      '/images/bridal-gown-2.jpg',
      '/images/wedding-catering.jpg',
      '/images/real-wedding-ravello.jpg',
      '/images/bridal-gown-3.jpg'
    ],
    reviews: [
      {
        author: 'Amina & Brian',
        role: 'Couple (Nairobi)',
        date: 'July 2025',
        comment: 'Our guests walked into the reception tent and gasped! The floral arch smelled like heaven and looked like something from a royal wedding.',
        rating: 5
      }
    ]
  },
  {
    id: 'v10',
    name: 'Lumière Fine Strings',
    category: 'Acoustic & String Quartet',
    price: '$1,500 - $4,200',
    location: 'Lavington, Nairobi',
    match: '96% match',
    image: '/images/bridal-gown-3.jpg',
    rating: 4.97,
    reviewCount: 38,
    leadTime: '2–3 months advance booking',
    experience: '10 years classical & contemporary string performance',
    phone: '+254 715 889 200',
    email: 'strings@lumiereensemble.com',
    instagram: '@lumierefinestrings',
    about: 'An elite string quartet comprising musicians from the Nairobi Philharmonic. Blending classical masterworks by Bach and Vivaldi with bespoke string arrangements of modern love ballads, pop favorites, and cinematic film scores for your ceremony and cocktail reception.',
    services: [
      'Prelude music 30 minutes before guest seating begins',
      'Processional, bridal entrance, register signing, and recessional songs',
      '2 custom musical arrangements of the couple’s favorite songs included',
      'Seamless transition into 90-minute upbeat acoustic cocktail hour set',
      'Sound amplification and wireless clip-on microphones for outdoor venues'
    ],
    portfolio: [
      '/images/bridal-gown-3.jpg',
      '/images/real-wedding-paris.jpg',
      '/images/bridal-clutch.jpg',
      '/images/gown-genevieve.jpg'
    ],
    reviews: [
      {
        author: 'Faith Chebet',
        role: 'Bride (Windsor Golf Club)',
        date: 'September 2025',
        comment: 'When they played their string arrangement of "Can\'t Help Falling in Love" as I walked in, there wasn’t a dry eye in the garden.',
        rating: 5
      }
    ]
  },
  {
    id: 'v11',
    name: 'Maison du Champagne',
    category: 'Private Sommelier & Bar Service',
    price: '$2,200 - $6,000',
    location: 'Karen, Nairobi',
    match: '95% match',
    image: '/images/bridal-clutch.jpg',
    rating: 4.94,
    reviewCount: 33,
    leadTime: '2–4 months advance booking',
    experience: '11 years luxury bar crafting & French wine imports',
    phone: '+254 728 661 003',
    email: 'concierge@maisonchampagne.co.ke',
    instagram: '@maisonduchampagne_ke',
    about: 'Curators of celebratory effervescence and luxury bespoke mixology. From 6-tier Champagne coupe towers poured with grand cru bubbles to his-and-hers signature botanical cocktails, our certified sommeliers ensure your reception toasts are legendary.',
    services: [
      'Spectacular 6-tier crystal coupe Champagne tower with dry-ice presentation',
      'Custom cocktail creation with edible floral ice spheres & monogram garnishes',
      'Imported French & South African wine pairing consultation',
      'Certified tuxedo-clad mixologists and dedicated bar back staff',
      'Mobile marble-top Parisian bar station and vintage crystal glassware hire'
    ],
    portfolio: [
      '/images/bridal-clutch.jpg',
      '/images/wedding-catering.jpg',
      '/images/jewelry-set.jpg',
      '/images/real-wedding-paris.jpg'
    ],
    reviews: [
      {
        author: 'Sharon & David',
        role: 'Couple (Karen Country Club)',
        date: 'October 2025',
        comment: 'The Champagne tower was the visual highlight of our reception entrance! The signature passion-fruit gin cocktails were a huge hit.',
        rating: 5
      }
    ]
  },
  {
    id: 'v12',
    name: 'Heirloom Fine Pearls',
    category: 'Custom Bridal Adornments',
    price: '$950 - $3,800',
    location: 'Westlands, Nairobi',
    match: '93% match',
    image: '/images/jewelry-set.jpg',
    rating: 4.98,
    reviewCount: 29,
    leadTime: '1–2 months advance booking',
    experience: '18 years precious gems & bridal pearl jewellery',
    phone: '+254 711 200 448',
    email: 'heirloom@finepearls.co.ke',
    instagram: '@heirloomfinepearls',
    about: 'Creating treasured keepsakes destined to be passed down through generations. Specializing in Akoya and baroque pearls paired with 18-karat recycled gold, delicate tiaras, and bespoke hair pins designed to reflect your neckline and veil silhouette.',
    services: [
      'Custom bridal jewelry design session with 3D CAD visualization',
      'Neckline-matched collar, drop, or layered pearl necklaces',
      'Matching mother-of-the-bride and maid-of-honor gift sets',
      'Cleaning, restringing, and restoration of family vintage heirloom pieces',
      'Certificate of authenticity and plush velvet travel keepsake case'
    ],
    portfolio: [
      '/images/jewelry-set.jpg',
      '/images/pearl-earrings.jpg',
      '/images/bridal-veil.jpg',
      '/images/gown-celestia.jpg'
    ],
    reviews: [
      {
        author: 'Grace Muthoni',
        role: 'Bride (Nairobi)',
        date: 'November 2025',
        comment: 'They designed a bespoke pearl back-drop necklace for my open-back dress. It looked so regal and royal in our wedding portraits!',
        rating: 5
      }
    ]
  }
];
