export const APP_NAME = 'VoyageAI';
export const APP_DESCRIPTION = 'AI-Powered Travel Planning & Booking Platform';
export const APP_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export const CATEGORIES = [
  { value: 'ADVENTURE', label: 'Adventure', icon: '🏔️' },
  { value: 'BEACH', label: 'Beach', icon: '🏖️' },
  { value: 'CULTURAL', label: 'Cultural', icon: '🏛️' },
  { value: 'WILDLIFE', label: 'Wildlife', icon: '🦁' },
  { value: 'MOUNTAIN', label: 'Mountain', icon: '⛰️' },
  { value: 'CITY', label: 'City', icon: '🏙️' },
  { value: 'CRUISE', label: 'Cruise', icon: '🚢' },
  { value: 'HONEYMOON', label: 'Honeymoon', icon: '💕' },
  { value: 'FAMILY', label: 'Family', icon: '👨‍👩‍👧‍👦' },
  { value: 'LUXURY', label: 'Luxury', icon: '💎' },
  { value: 'BUDGET', label: 'Budget', icon: '💰' },
  { value: 'SPIRITUAL', label: 'Spiritual', icon: '🙏' },
] as const;

export const REGIONS = [
  { value: 'ASIA', label: 'Asia' },
  { value: 'EUROPE', label: 'Europe' },
  { value: 'NORTH_AMERICA', label: 'North America' },
  { value: 'SOUTH_AMERICA', label: 'South America' },
  { value: 'AFRICA', label: 'Africa' },
  { value: 'OCEANIA', label: 'Oceania' },
  { value: 'MIDDLE_EAST', label: 'Middle East' },
  { value: 'CARIBBEAN', label: 'Caribbean' },
] as const;

export const TRAVEL_INTERESTS = [
  'Adventure', 'Art & Museums', 'Beach & Water Sports', 'Culture & History',
  'Food & Cuisine', 'Hiking & Trekking', 'Luxury & Spa', 'Nature & Wildlife',
  'Nightlife', 'Photography', 'Religious & Spiritual', 'Shopping',
  'Sports', 'Family Fun', 'Romantic',
];

export const TRAVEL_STYLES = [
  { value: 'solo', label: 'Solo Traveler', icon: '🧳' },
  { value: 'couple', label: 'Couple', icon: '💑' },
  { value: 'family', label: 'Family', icon: '👨‍👩‍👧' },
  { value: 'friends', label: 'Friends Group', icon: '👥' },
];

export const NAV_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/destinations', label: 'Destinations' },
  { href: '/explore', label: 'Explore' },
  { href: '/packages', label: 'Packages' },
  { href: '/planner', label: 'AI Planner', highlight: true },
  { href: '/flights', label: 'Flights' },
  { href: '/about', label: 'About' },
  { href: '/contact', label: 'Contact' },
];

export const FOOTER_LINKS = {
  company: [
    { href: '/about', label: 'About Us' },
    { href: '/contact', label: 'Contact' },
    { href: '/careers', label: 'Careers' },
    { href: '/press', label: 'Press' },
  ],
  support: [
    { href: '/help', label: 'Help Center' },
    { href: '/faq', label: 'FAQ' },
    { href: '/terms', label: 'Terms of Service' },
    { href: '/privacy', label: 'Privacy Policy' },
  ],
  discover: [
    { href: '/destinations', label: 'Destinations' },
    { href: '/explore', label: 'Explore Places' },
    { href: '/packages', label: 'Travel Packages' },
    { href: '/planner', label: 'AI Trip Planner' },
    { href: '/flights', label: 'Flight Search' },
  ],
};

export const SOCIAL_LINKS = [
  { href: '#', label: 'Twitter', icon: 'twitter' },
  { href: '#', label: 'Instagram', icon: 'instagram' },
  { href: '#', label: 'Facebook', icon: 'facebook' },
  { href: '#', label: 'YouTube', icon: 'youtube' },
];
