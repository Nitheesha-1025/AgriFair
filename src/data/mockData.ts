import { MandiPriceItem, FarmerListing, BuyerOrder } from '../types';

export const STATES_DISTRICTS_MARKETS: Record<string, Record<string, string[]>> = {
  'Punjab': {
    'Ludhiana': ['Ludhiana Main Mandi', 'Khanna Grain Market', 'Jagraon Mandi'],
    'Amritsar': ['Amritsar Bhagtanwala Mandi', 'Rayya Mandi', 'Jandiala Guru Mandi'],
    'Patiala': ['Patiala Grain Market', 'Nabha Mandi', 'Samana Mandi'],
  },
  'Haryana': {
    'Karnal': ['Karnal New Grain Market', 'Gharaunda Mandi', 'Taraori Mandi'],
    'Hisar': ['Hisar Mandi', 'Hansi Mandi', 'Adampur Mandi'],
    'Ambala': ['Ambala City Mandi', 'Ambala Cantt Mandi', 'Mullana Market'],
  },
  'Uttar Pradesh': {
    'Agra': ['Agra Fruit & Veg Market', 'Achhnera Mandi', 'Fatehabad Mandi'],
    'Kanpur Nagar': ['Kanpur Collectorganj Mandi', 'Chakeri Mandi', 'Naubasta Mandi'],
    'Lucknow': ['Lucknow Dubagga Mandi', 'Sitapur Road Mandi', 'Nishatganj Market'],
  },
  'Maharashtra': {
    'Nashik': ['Lasalgaon Onion Mandi', 'Pimplgaon Baswant', 'Nashik APMC'],
    'Pune': ['Gultekdi APMC Pune', 'Manchar Mandi', 'Khed Mandi'],
    'Nagpur': ['Nagpur Kalamna APMC', 'Katol Mandi', 'Saoner Mandi'],
  },
  'Madhya Pradesh': {
    'Indore': ['Indore Karond APMC', 'Sanwer Mandi', 'Mhow Grain Market'],
    'Ujjain': ['Ujjain APMC Mandi', 'Nagda Mandi', 'Khachrod Market'],
    'Bhopal': ['Bhopal Karond APMC', 'Berasia Mandi', 'Sehore Mandi'],
  },
  'Gujarat': {
    'Rajkot': ['Rajkot APMC Market', 'Gondal Market Yard', 'Jetpur Mandi'],
    'Surat': ['Surat APMC Market', 'Vyara Mandi', 'Bardoli APMC'],
  }
};

export const COMMODITY_VARIETIES: Record<string, string[]> = {
  'Wheat': ['Sharbati', 'HD-2967', 'PBW-343', 'Lokwan', 'Desi Wheat'],
  'Paddy (Dhan)': ['Basmati 1121', 'Pusa Basmati', 'PR-126', 'Sona Masoori', 'IR-64'],
  'Cotton': ['Bt Cotton', 'Desi Cotton', 'Medium Staple', 'Long Staple'],
  'Onion': ['Red Onion', 'White Onion', 'Garwa', 'Kharif Onion'],
  'Potato': ['Kufri Jyoti', 'Kufri Bahar', 'Lauvkar', 'Chipsona'],
  'Tomato': ['Hybrid Hybrid-3', 'Desi Tomato', 'Roma', 'Heirloom'],
  'Maize': ['Yellow Hybrid', 'White Corn', 'Sweet Corn'],
  'Soybean': ['JS-335', 'JS-9560', 'Yellow Soybean'],
  'Mustard': ['Pusa Bold', 'Kanti', 'Black Mustard'],
};

export const INITIAL_MANDI_PRICES: MandiPriceItem[] = [
  {
    id: 'mp-1',
    state: 'Punjab',
    district: 'Ludhiana',
    market: 'Khanna Grain Market',
    commodity: 'Wheat',
    variety: 'HD-2967',
    grade: 'Grade A',
    minPrice: 2280,
    maxPrice: 2450,
    modalPrice: 2380,
    arrivalDate: '2026-08-05',
    dailyChangePercentage: +1.8,
    history30Days: [2250, 2260, 2270, 2280, 2290, 2300, 2310, 2300, 2320, 2330, 2340, 2325, 2335, 2350, 2360, 2355, 2365, 2370, 2380, 2375, 2360, 2370, 2375, 2380, 2385, 2390, 2380, 2375, 2370, 2380]
  },
  {
    id: 'mp-2',
    state: 'Haryana',
    district: 'Karnal',
    market: 'Karnal New Grain Market',
    commodity: 'Paddy (Dhan)',
    variety: 'Basmati 1121',
    grade: 'Super Grade',
    minPrice: 3850,
    maxPrice: 4200,
    modalPrice: 4050,
    arrivalDate: '2026-08-05',
    dailyChangePercentage: +2.5,
    history30Days: [3800, 3820, 3850, 3880, 3900, 3920, 3950, 3940, 3960, 3980, 4000, 3990, 4010, 4020, 4000, 4020, 4030, 4015, 4030, 4040, 4020, 4030, 4045, 4050, 4040, 4030, 4020, 4035, 4040, 4050]
  },
  {
    id: 'mp-3',
    state: 'Maharashtra',
    district: 'Nashik',
    market: 'Lasalgaon Onion Mandi',
    commodity: 'Onion',
    variety: 'Red Onion',
    grade: 'Grade A',
    minPrice: 1800,
    maxPrice: 2250,
    modalPrice: 2100,
    arrivalDate: '2026-08-05',
    dailyChangePercentage: -1.2,
    history30Days: [2300, 2280, 2260, 2250, 2240, 2220, 2200, 2190, 2180, 2170, 2160, 2150, 2140, 2130, 2120, 2130, 2140, 2150, 2140, 2130, 2120, 2110, 2100, 2090, 2100, 2110, 2120, 2110, 2105, 2100]
  },
  {
    id: 'mp-4',
    state: 'Madhya Pradesh',
    district: 'Indore',
    market: 'Indore Karond APMC',
    commodity: 'Soybean',
    variety: 'JS-335',
    grade: 'FAQ',
    minPrice: 4400,
    maxPrice: 4750,
    modalPrice: 4620,
    arrivalDate: '2026-08-05',
    dailyChangePercentage: +0.6,
    history30Days: [4500, 4510, 4520, 4530, 4550, 4540, 4560, 4570, 4580, 4590, 4600, 4590, 4600, 4610, 4620, 4615, 4625, 4630, 4620, 4610, 4600, 4605, 4610, 4615, 4620, 4625, 4620, 4615, 4618, 4620]
  },
  {
    id: 'mp-5',
    state: 'Gujarat',
    district: 'Rajkot',
    market: 'Gondal Market Yard',
    commodity: 'Cotton',
    variety: 'Bt Cotton',
    grade: 'Super Grade',
    minPrice: 6800,
    maxPrice: 7350,
    modalPrice: 7150,
    arrivalDate: '2026-08-05',
    dailyChangePercentage: +3.1,
    history30Days: [6700, 6720, 6750, 6780, 6800, 6850, 6890, 6920, 6950, 6980, 7000, 7020, 7050, 7080, 7100, 7090, 7110, 7120, 7100, 7115, 7125, 7130, 7140, 7135, 7140, 7145, 7150, 7140, 7145, 7150]
  },
  {
    id: 'mp-6',
    state: 'Uttar Pradesh',
    district: 'Agra',
    market: 'Agra Fruit & Veg Market',
    commodity: 'Potato',
    variety: 'Kufri Bahar',
    grade: 'Medium',
    minPrice: 1450,
    maxPrice: 1720,
    modalPrice: 1600,
    arrivalDate: '2026-08-05',
    dailyChangePercentage: +0.2,
    history30Days: [1550, 1560, 1570, 1560, 1580, 1590, 1600, 1595, 1605, 1610, 1600, 1590, 1595, 1600, 1605, 1610, 1600, 1595, 1600, 1605, 1600, 1595, 1600, 1605, 1600, 1595, 1600, 1602, 1601, 1600]
  }
];

export const INITIAL_FARMER_LISTINGS: FarmerListing[] = [
  {
    id: 'fl-101',
    farmerName: 'Gurpreet Singh',
    farmerPhone: '+91 98765 43210',
    location: {
      state: 'Punjab',
      district: 'Ludhiana',
      villageOrMarket: 'Khanna Near GT Road'
    },
    commodity: 'Wheat',
    variety: 'HD-2967',
    grade: 'Grade A',
    quantityQuintals: 150,
    askingPricePerQuintal: 2420,
    harvestDate: '2026-07-28',
    description: 'Freshly harvested dry wheat grain, moisture content < 11%. Direct from farm storage.',
    status: 'Available',
    createdAt: '2026-08-01'
  },
  {
    id: 'fl-102',
    farmerName: 'Ramesh Patel',
    farmerPhone: '+91 98250 11223',
    location: {
      state: 'Gujarat',
      district: 'Rajkot',
      villageOrMarket: 'Gondal Village'
    },
    commodity: 'Cotton',
    variety: 'Bt Cotton',
    grade: 'Super Grade',
    quantityQuintals: 80,
    askingPricePerQuintal: 7200,
    harvestDate: '2026-08-02',
    description: 'High staple length clean Bt Cotton bolls, minimal trash content.',
    status: 'Available',
    createdAt: '2026-08-03'
  },
  {
    id: 'fl-103',
    farmerName: 'Baldev Prasad',
    farmerPhone: '+91 94120 88776',
    location: {
      state: 'Uttar Pradesh',
      district: 'Agra',
      villageOrMarket: 'Achhnera Block'
    },
    commodity: 'Potato',
    variety: 'Kufri Bahar',
    grade: 'Grade A',
    quantityQuintals: 300,
    askingPricePerQuintal: 1650,
    harvestDate: '2026-08-01',
    description: 'Cold storage premium size potatoes suitable for chips and processing.',
    status: 'Available',
    createdAt: '2026-08-04'
  },
  {
    id: 'fl-104',
    farmerName: 'Santosh Pawar',
    farmerPhone: '+91 97654 33211',
    location: {
      state: 'Maharashtra',
      district: 'Nashik',
      villageOrMarket: 'Lasalgaon Farm'
    },
    commodity: 'Onion',
    variety: 'Red Onion',
    grade: 'Superior',
    quantityQuintals: 120,
    askingPricePerQuintal: 2150,
    harvestDate: '2026-08-03',
    description: 'Deep red medium-large onions, well cured and ready for long transport.',
    status: 'Available',
    createdAt: '2026-08-05'
  }
];

export const INITIAL_BUYER_ORDERS: BuyerOrder[] = [
  {
    id: 'bo-201',
    listingId: 'fl-101',
    commodityName: 'Wheat (HD-2967)',
    buyerName: 'AgroProcure Traders Pvt Ltd',
    buyerPhone: '+91 91234 56789',
    requestedQuantityQuintals: 100,
    offeredPricePerQuintal: 2400,
    status: 'Pending',
    createdAt: '2026-08-04'
  }
];
