const airports = [
  // Pakistan International Airports
  { iata: 'ISB', name: 'Islamabad International Airport', city: 'Islamabad', country: 'Pakistan' },
  { iata: 'KHI', name: 'Jinnah International Airport', city: 'Karachi', country: 'Pakistan' },
  { iata: 'LHE', name: 'Allama Iqbal International Airport', city: 'Lahore', country: 'Pakistan' },
  { iata: 'PEW', name: 'Bacha Khan International Airport', city: 'Peshawar', country: 'Pakistan' },
  { iata: 'UET', name: 'Quetta International Airport', city: 'Quetta', country: 'Pakistan' },
  { iata: 'SKT', name: 'Sialkot International Airport', city: 'Sialkot', country: 'Pakistan' },
  { iata: 'MUX', name: 'Multan International Airport', city: 'Multan', country: 'Pakistan' },
  { iata: 'LYP', name: 'Faisalabad International Airport', city: 'Faisalabad', country: 'Pakistan' },
  { iata: 'GWD', name: 'New Gwadar International Airport', city: 'Gwadar', country: 'Pakistan' },

  // United Arab Emirates Airports
  { iata: 'DXB', name: 'Dubai International Airport', city: 'Dubai', country: 'United Arab Emirates' },
  { iata: 'DWC', name: 'Al Maktoum International Airport', city: 'Dubai', country: 'United Arab Emirates' },
  { iata: 'AUH', name: 'Zayed International Airport', city: 'Abu Dhabi', country: 'United Arab Emirates' },
  { iata: 'AAN', name: 'Al Ain International Airport', city: 'Al Ain', country: 'United Arab Emirates' },
  { iata: 'SHJ', name: 'Sharjah International Airport', city: 'Sharjah', country: 'United Arab Emirates' },
  { iata: 'RKT', name: 'Ras Al Khaimah International Airport', city: 'Ras Al Khaimah', country: 'United Arab Emirates' },
  { iata: 'FJR', name: 'Fujairah International Airport', city: 'Fujairah', country: 'United Arab Emirates' },

  // Saudi Arabia
  { iata: 'JED', name: 'King Abdulaziz International Airport', city: 'Jeddah', country: 'Saudi Arabia' },
  { iata: 'RUH', name: 'King Khalid International Airport', city: 'Riyadh', country: 'Saudi Arabia' },
  { iata: 'MED', name: 'Prince Mohammad Bin Abdulaziz Airport', city: 'Madinah', country: 'Saudi Arabia' },

  // Middle East
  { iata: 'DOH', name: 'Hamad International Airport', city: 'Doha', country: 'Qatar' },
  { iata: 'MCT', name: 'Muscat International Airport', city: 'Muscat', country: 'Oman' },

  // Turkey & Europe
  { iata: 'IST', name: 'Istanbul Airport', city: 'Istanbul', country: 'Turkey' },
  { iata: 'LHR', name: 'Heathrow Airport', city: 'London', country: 'United Kingdom' },
  { iata: 'MAN', name: 'Manchester Airport', city: 'Manchester', country: 'United Kingdom' },
  { iata: 'CDG', name: 'Charles de Gaulle Airport', city: 'Paris', country: 'France' },
  { iata: 'FRA', name: 'Frankfurt Airport', city: 'Frankfurt', country: 'Germany' },
  { iata: 'AMS', name: 'Amsterdam Airport Schiphol', city: 'Amsterdam', country: 'Netherlands' },

  // Asia
  { iata: 'DEL', name: 'Indira Gandhi International Airport', city: 'Delhi', country: 'India' },
  { iata: 'BOM', name: 'Chhatrapati Shivaji Maharaj International Airport', city: 'Mumbai', country: 'India' },
  { iata: 'SIN', name: 'Singapore Changi Airport', city: 'Singapore', country: 'Singapore' },
  { iata: 'KUL', name: 'Kuala Lumpur International Airport', city: 'Kuala Lumpur', country: 'Malaysia' },
  { iata: 'BKK', name: 'Suvarnabhumi Airport', city: 'Bangkok', country: 'Thailand' },
  { iata: 'HKG', name: 'Hong Kong International Airport', city: 'Hong Kong', country: 'Hong Kong' },
  { iata: 'MLE', name: 'Velana International Airport', city: 'Malé', country: 'Maldives' },

  // North America & Australia
  { iata: 'JFK', name: 'John F. Kennedy International Airport', city: 'New York', country: 'United States' },
  { iata: 'LAX', name: 'Los Angeles International Airport', city: 'Los Angeles', country: 'United States' },
  { iata: 'YYZ', name: 'Toronto Pearson International Airport', city: 'Toronto', country: 'Canada' },
  { iata: 'SYD', name: 'Sydney Kingsford Smith Airport', city: 'Sydney', country: 'Australia' }
];

const destinations = [
  // Pakistan
  {
    id: 'ISB',
    city: 'Islamabad',
    country: 'Pakistan',
    airport: 'Islamabad International Airport',
    code: 'ISB',
    region: 'Pakistan',
    image: '/assets/destinations/islamabad.webp',
    alt: 'Faisal Mosque with its four tall minarets against the Margalla Hills in Islamabad',
    tag: 'Capital & hills',
    description: 'White-marble landmarks framed by the green ridges of the Margalla Hills.',
    startingPrice: 410
  },
  {
    id: 'LHE',
    city: 'Lahore',
    country: 'Pakistan',
    airport: 'Allama Iqbal International Airport',
    code: 'LHE',
    region: 'Pakistan',
    image: '/assets/destinations/lahore.webp',
    alt: 'Badshahi Mosque red sandstone courtyard and marble domes in Lahore',
    tag: 'Heritage & food',
    description: 'Mughal-era forts, historic courtyards and timeless culinary streets.',
    startingPrice: 390
  },
  {
    id: 'KHI',
    city: 'Karachi',
    country: 'Pakistan',
    airport: 'Jinnah International Airport',
    code: 'KHI',
    region: 'Pakistan',
    image: '/assets/destinations/karachi.webp',
    alt: 'Karachi coastline and modern waterfront skyline at Clifton Beach',
    tag: 'Coastal city',
    description: 'Arabian Sea breezes, lively waterfronts and vibrant city evenings.',
    startingPrice: 360
  },
  {
    id: 'KDU',
    city: 'Skardu',
    country: 'Pakistan',
    airport: 'Skardu International Airport',
    code: 'KDU',
    region: 'Pakistan',
    image: '/assets/destinations/skardu.webp',
    alt: 'Lower Kachura Lake and red-roofed lodges beneath the mountains in Skardu',
    tag: 'Alpine lakes',
    description: 'Mirror-still glacial lakes beneath towering Karakoram peaks.',
    startingPrice: 540
  },
  {
    id: 'GIL',
    city: 'Hunza',
    country: 'Pakistan',
    airport: 'Gilgit Airport',
    code: 'GIL',
    region: 'Pakistan',
    image: '/assets/destinations/hunza.webp',
    alt: 'Hunza Valley river and dramatic Passu mountain peaks in northern Pakistan',
    tag: 'Mountain valley',
    description: 'Terraced orchards, ancient forts and sweeping high-altitude panoramas.',
    startingPrice: 590
  },

  // UAE
  {
    id: 'DXB',
    city: 'Dubai',
    country: 'United Arab Emirates',
    airport: 'Dubai International Airport',
    code: 'DXB',
    region: 'UAE',
    image: '/assets/destinations/dubai.webp',
    alt: 'Burj Khalifa rising above the Dubai skyline and Sheikh Zayed Road at dusk',
    tag: 'City escapes',
    description: 'Iconic skylines, desert adventures and unforgettable dining.',
    startingPrice: 320
  },
  {
    id: 'AUH',
    city: 'Abu Dhabi',
    country: 'United Arab Emirates',
    airport: 'Zayed International Airport',
    code: 'AUH',
    region: 'UAE',
    image: '/assets/destinations/abu-dhabi.webp',
    alt: 'Sheikh Zayed Grand Mosque domes reflected in a tranquil pool in Abu Dhabi',
    tag: 'Art & serenity',
    description: 'Grand white-marble architecture, island museums and calm waterfronts.',
    startingPrice: 350
  },
  {
    id: 'SHJ',
    city: 'Sharjah',
    country: 'United Arab Emirates',
    airport: 'Sharjah International Airport',
    code: 'SHJ',
    region: 'UAE',
    image: '/assets/destinations/sharjah.webp',
    alt: 'Sharjah waterfront skyline, lagoon promenade, and domed mosque architecture',
    tag: 'Culture & coast',
    description: 'Restored heritage quarters, scenic lagoons and contemporary galleries.',
    startingPrice: 310
  },

  // International
  {
    id: 'IST',
    city: 'Istanbul',
    country: 'Turkey',
    airport: 'Istanbul Airport',
    code: 'IST',
    region: 'International',
    image: '/assets/destinations/istanbul.webp',
    alt: 'Galata Tower rising above historic Istanbul rooftops with seagulls at golden hour',
    tag: 'Culture & history',
    description: 'Where old-world landmarks meet vibrant neighbourhoods.',
    startingPrice: 680
  },
  {
    id: 'PAR',
    city: 'Paris',
    country: 'France',
    airport: 'Charles de Gaulle Airport',
    code: 'CDG',
    region: 'International',
    image: '/assets/destinations/paris.webp',
    alt: 'Pont Alexandre III bridge and ornate streetlamps illuminated along the Seine in Paris at dusk',
    tag: 'Romantic breaks',
    description: 'Beautiful boulevards, art-filled days and café evenings.',
    startingPrice: 990
  },
  {
    id: 'LHR',
    city: 'London',
    country: 'United Kingdom',
    airport: 'Heathrow Airport',
    code: 'LHR',
    region: 'International',
    image: '/assets/destinations/london.webp',
    alt: 'Aerial view of Tower Bridge, the River Thames, and London skyline',
    tag: 'Classic city break',
    description: 'World-class culture, leafy parks and neighbourhood charm.',
    startingPrice: 1180
  },
  {
    id: 'SIN',
    city: 'Singapore',
    country: 'Singapore',
    airport: 'Singapore Changi Airport',
    code: 'SIN',
    region: 'International',
    image: '/assets/destinations/singapore.webp',
    alt: 'Aerial view of Marina Bay Sands, ArtScience Museum, and waterfront skyline in Singapore',
    tag: 'Garden city',
    description: 'Lush waterfront gardens, hawker favourites and sleek architecture.',
    startingPrice: 1090
  },
  {
    id: 'KUL',
    city: 'Kuala Lumpur',
    country: 'Malaysia',
    airport: 'Kuala Lumpur International Airport',
    code: 'KUL',
    region: 'International',
    image: '/assets/destinations/kuala-lumpur.webp',
    alt: 'Petronas Twin Towers illuminated at dusk above Suria KLCC in Kuala Lumpur',
    tag: 'Skyline & markets',
    description: 'Twin-tower vistas, green city parks and bustling night markets.',
    startingPrice: 820
  },
  {
    id: 'BKK',
    city: 'Bangkok',
    country: 'Thailand',
    airport: 'Suvarnabhumi Airport',
    code: 'BKK',
    region: 'International',
    image: '/assets/destinations/bangkok.webp',
    alt: 'Tuk-tuks parked on a neon-lit street in Bangkok Chinatown after rain at night',
    tag: 'Food & discovery',
    description: 'Street-food favourites, riverside temples and lively markets.',
    startingPrice: 790
  },
  {
    id: 'MLE',
    city: 'Maldives',
    country: 'Maldives',
    airport: 'Velana International Airport',
    code: 'MLE',
    region: 'International',
    image: '/assets/destinations/maldives.webp',
    alt: 'Overwater villas stretching across a turquoise lagoon in the Maldives',
    tag: 'Island time',
    description: 'Turquoise water, soft white sands and slow island days.',
    startingPrice: 1450
  }
];

const flights = [
  { id: 'FL-DXB-IST-01', from: 'DXB', to: 'IST', airline: 'Emirates', flightNo: 'EK 117', departure: '08:40', arrival: '13:05', duration: '4h 25m', stops: 'Non-stop', price: 845, cabin: 'Economy', badge: 'Best balance' },
  { id: 'FL-DXB-IST-02', from: 'DXB', to: 'IST', airline: 'flydubai', flightNo: 'FZ 751', departure: '15:20', arrival: '19:45', duration: '4h 25m', stops: 'Non-stop', price: 690, cabin: 'Economy', badge: 'Great value' },
  { id: 'FL-DXB-BKK-01', from: 'DXB', to: 'BKK', airline: 'Emirates', flightNo: 'EK 372', departure: '09:30', arrival: '18:20', duration: '6h 50m', stops: 'Non-stop', price: 1620, cabin: 'Economy', badge: 'Popular' },
  { id: 'FL-DXB-LHR-01', from: 'DXB', to: 'LHR', airline: 'Emirates', flightNo: 'EK 001', departure: '07:45', arrival: '12:15', duration: '7h 30m', stops: 'Non-stop', price: 2380, cabin: 'Economy', badge: 'Popular' },
  { id: 'FL-DXB-MLE-01', from: 'DXB', to: 'MLE', airline: 'Emirates', flightNo: 'EK 656', departure: '02:35', arrival: '07:45', duration: '4h 10m', stops: 'Non-stop', price: 1860, cabin: 'Economy', badge: 'Island escape' },
  { id: 'FL-DXB-CDG-01', from: 'DXB', to: 'CDG', airline: 'Air France', flightNo: 'AF 655', departure: '01:30', arrival: '06:45', duration: '7h 15m', stops: 'Non-stop', price: 2110, cabin: 'Economy', badge: 'City favourite' },
  { id: 'FL-IST-DXB-01', from: 'IST', to: 'DXB', airline: 'flydubai', flightNo: 'FZ 754', departure: '10:10', arrival: '16:15', duration: '4h 05m', stops: 'Non-stop', price: 705, cabin: 'Economy', badge: 'Great value' },
  { id: 'FL-BKK-DXB-01', from: 'BKK', to: 'DXB', airline: 'Emirates', flightNo: 'EK 373', departure: '20:45', arrival: '00:35', duration: '6h 50m', stops: 'Non-stop', price: 1580, cabin: 'Economy', badge: 'Popular' },
  { id: 'FL-LHR-DXB-01', from: 'LHR', to: 'DXB', airline: 'Emirates', flightNo: 'EK 004', departure: '14:20', arrival: '00:15', duration: '6h 55m', stops: 'Non-stop', price: 2290, cabin: 'Economy', badge: 'Popular' },
  { id: 'FL-MLE-DXB-01', from: 'MLE', to: 'DXB', airline: 'Emirates', flightNo: 'EK 659', departure: '11:15', arrival: '14:25', duration: '4h 10m', stops: 'Non-stop', price: 1750, cabin: 'Economy', badge: 'Island escape' },
  { id: 'FL-CDG-DXB-01', from: 'CDG', to: 'DXB', airline: 'Air France', flightNo: 'AF 662', departure: '13:55', arrival: '23:10', duration: '7h 15m', stops: 'Non-stop', price: 2050, cabin: 'Economy', badge: 'City favourite' }
];

const hotels = [
  { id: 'HT-DXB-01', city: 'Dubai', country: 'United Arab Emirates', name: 'The Canvas Dubai', area: 'Bur Dubai', rating: 4.5, reviews: 1840, price: 420, currency: 'AED', image: '/assets/hotels/resort-pool-hotel.webp', amenities: ['Pool', 'Breakfast', 'Free Wi-Fi'], description: 'A relaxed city stay with easy access to Dubai highlights.' },
  { id: 'HT-DXB-02', city: 'Dubai', country: 'United Arab Emirates', name: 'Marina Vista Suites', area: 'Dubai Marina', rating: 4.7, reviews: 920, price: 690, currency: 'AED', image: '/assets/hotels/waterfront-luxury-stay.webp', amenities: ['Sea view', 'Pool', 'Gym'], description: 'Contemporary suites close to the waterfront promenade.' },
  { id: 'HT-AUH-01', city: 'Abu Dhabi', country: 'United Arab Emirates', name: 'Corniche Bay Hotel', area: 'Al Corniche', rating: 4.7, reviews: 840, price: 540, currency: 'AED', image: '/assets/hotels/waterfront-luxury-stay.webp', amenities: ['Beach access', 'Breakfast', 'Wi-Fi'], description: 'Sunlit waterfront rooms steps from the Corniche promenade.' },
  { id: 'HT-SHJ-01', city: 'Sharjah', country: 'United Arab Emirates', name: 'Al Majaz Lagoon Stay', area: 'Al Majaz Waterfront', rating: 4.5, reviews: 510, price: 340, currency: 'AED', image: '/assets/hotels/resort-pool-hotel.webp', amenities: ['Lagoon view', 'Breakfast', 'Free Wi-Fi'], description: 'Calm family-friendly suites overlooking Khalid Lagoon.' },
  { id: 'HT-ISB-01', city: 'Islamabad', country: 'Pakistan', name: 'Margalla Crest Hotel', area: 'F-6 Markaz', rating: 4.7, reviews: 690, price: 310, currency: 'AED', image: '/assets/hotels/city-grand-hotel.webp', amenities: ['Mountain view', 'Breakfast', 'Wi-Fi'], description: 'Quiet tree-lined rooms minutes from Faisal Mosque and Daman-e-Koh.' },
  { id: 'HT-LHE-01', city: 'Lahore', country: 'Pakistan', name: 'Haveli Courtyard Suites', area: 'Gulberg III', rating: 4.6, reviews: 780, price: 295, currency: 'AED', image: '/assets/hotels/boutique-courtyard-hotel.webp', amenities: ['Courtyard dining', 'Breakfast', 'Free Wi-Fi'], description: 'Warm hospitality connecting modern Gulberg with Old Lahore.' },
  { id: 'HT-KHI-01', city: 'Karachi', country: 'Pakistan', name: 'Clifton Seafront Residence', area: 'Clifton Block 4', rating: 4.5, reviews: 620, price: 325, currency: 'AED', image: '/assets/hotels/waterfront-luxury-stay.webp', amenities: ['Ocean breeze', 'Gym', 'Wi-Fi'], description: 'Comfortable coastal rooms close to Clifton Beach and dining districts.' },
  { id: 'HT-KDU-01', city: 'Skardu', country: 'Pakistan', name: 'Shangrila Alpine Lodge', area: 'Lower Kachura', rating: 4.8, reviews: 430, price: 390, currency: 'AED', image: '/assets/hotels/resort-pool-hotel.webp', amenities: ['Lakefront', 'Breakfast', 'Heated rooms'], description: 'Timber-framed mountain lodge overlooking tranquil alpine waters.' },
  { id: 'HT-GIL-01', city: 'Hunza', country: 'Pakistan', name: 'Eagle Nest Terraces', area: 'Karimabad', rating: 4.9, reviews: 515, price: 410, currency: 'AED', image: '/assets/hotels/city-grand-hotel.webp', amenities: ['Valley view', 'Breakfast', 'Terrace'], description: 'Panoramic valley suites facing Rakaposhi and Ultar Sar.' },
  { id: 'HT-IST-01', city: 'Istanbul', country: 'Turkey', name: 'Seven Hills Hotel', area: 'Sultanahmet', rating: 4.6, reviews: 1250, price: 510, currency: 'AED', image: '/assets/hotels/city-grand-hotel.webp', amenities: ['Rooftop terrace', 'Breakfast', 'Wi-Fi'], description: 'A welcoming base for exploring the historic old city.' },
  { id: 'HT-IST-02', city: 'Istanbul', country: 'Turkey', name: 'Bosphorus House', area: 'Karaköy', rating: 4.8, reviews: 760, price: 735, currency: 'AED', image: '/assets/hotels/boutique-courtyard-hotel.webp', amenities: ['Waterfront', 'Restaurant', 'Wi-Fi'], description: 'Modern comfort with easy links to the Bosphorus.' },
  { id: 'HT-SIN-01', city: 'Singapore', country: 'Singapore', name: 'Marina Quay Boutique', area: 'Marina Bay', rating: 4.8, reviews: 1340, price: 890, currency: 'AED', image: '/assets/hotels/waterfront-luxury-stay.webp', amenities: ['Rooftop pool', 'Gym', 'Wi-Fi'], description: 'Sleek rooms moments from Gardens by the Bay and Marina Bay.' },
  { id: 'HT-KUL-01', city: 'Kuala Lumpur', country: 'Malaysia', name: 'KLCC Park Residences', area: 'Kuala Lumpur City Centre', rating: 4.7, reviews: 1180, price: 470, currency: 'AED', image: '/assets/hotels/resort-pool-hotel.webp', amenities: ['Infinity pool', 'Breakfast', 'Wi-Fi'], description: 'Bright suites a short stroll from the Petronas Twin Towers.' },
  { id: 'HT-BKK-01', city: 'Bangkok', country: 'Thailand', name: 'The Standard Bangkok', area: 'Mahanakhon', rating: 4.8, reviews: 2100, price: 560, currency: 'AED', image: '/assets/hotels/city-grand-hotel.webp', amenities: ['Pool', 'Restaurant', 'Gym'], description: 'A design-forward hotel in the heart of the city.' },
  { id: 'HT-LHR-01', city: 'London', country: 'United Kingdom', name: 'The Hoxton Southwark', area: 'Southwark', rating: 4.6, reviews: 980, price: 980, currency: 'AED', image: '/assets/hotels/resort-pool-hotel.webp', amenities: ['Restaurant', 'Bar', 'Wi-Fi'], description: 'A stylish neighbourhood stay close to the river.' },
  { id: 'HT-MLE-01', city: 'Malé', country: 'Maldives', name: 'Lagoon Retreat', area: 'North Malé Atoll', rating: 4.9, reviews: 640, price: 1480, currency: 'AED', image: '/assets/hotels/maldives-lagoon-resort.webp', amenities: ['Beach', 'Breakfast', 'Snorkelling'], description: 'An island hideaway for a peaceful ocean escape.' },
  { id: 'HT-PAR-01', city: 'Paris', country: 'France', name: 'Hôtel Le Six', area: 'Saint-Germain', rating: 4.7, reviews: 1120, price: 890, currency: 'AED', image: '/assets/hotels/boutique-courtyard-hotel.webp', amenities: ['Spa', 'Breakfast', 'Wi-Fi'], description: 'A boutique address in one of Paris’s most loved areas.' }
];

function createSeedData() {
  return {
    meta: { app: 'TripNest', version: 2, createdAt: new Date().toISOString() },
    users: [],
    sessions: [],
    bookings: [],
    airports,
    destinations,
    flights,
    hotels
  };
}

module.exports = { createSeedData, airports, destinations, flights, hotels };
