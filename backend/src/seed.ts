import dotenv from 'dotenv';
import path from 'path';

// Load .env from project root
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding database...\n');

  // ── Create Admin User ───────────────────────────────
  const adminPassword = await bcrypt.hash('admin123', 12);
  const admin = await prisma.user.upsert({
    where: { email: 'admin@voyageai.com' },
    update: {},
    create: {
      email: 'admin@voyageai.com',
      name: 'VoyageAI Admin',
      password: adminPassword,
      role: 'ADMIN',
      isVerified: true,
      bio: 'Platform administrator',
    },
  });
  console.log(`✅ Admin user: ${admin.email} (password: admin123)`);

  // ── Create Demo User ───────────────────────────────
  const demoPassword = await bcrypt.hash('demo123', 12);
  const demo = await prisma.user.upsert({
    where: { email: 'john@demo.com' },
    update: {},
    create: {
      email: 'john@demo.com',
      name: 'John Traveler',
      password: demoPassword,
      role: 'USER',
      isVerified: true,
      bio: 'Passionate traveler and adventure seeker',
      preferences: JSON.stringify({
        interests: ['adventure', 'culture', 'food'],
        budget: 'moderate',
        travelStyle: 'backpacker',
      }),
    },
  });
  console.log(`✅ Demo user: ${demo.email} (password: demo123)`);

  // ── Create Travel Packages ──────────────────────────
  const packages = [
    {
      title: 'Royal Rajasthan Heritage Tour',
      slug: 'royal-rajasthan-heritage-tour',
      destination: 'Jaipur, Udaipur, Jodhpur',
      country: 'India',
      description: 'Experience the grandeur of Rajasthan with visits to magnificent palaces, ancient forts, and vibrant bazaars. Journey through the Pink City of Jaipur, the Blue City of Jodhpur, and the romantic lakeside city of Udaipur. Enjoy camel safaris in the Thar Desert, witness traditional Rajasthani dance performances, and savor authentic royal cuisine.',
      shortDesc: 'Discover the royal heritage of Rajasthan through its magnificent palaces, forts, and vibrant culture.',
      price: 35000,
      originalPrice: 45000,
      duration: 7,
      maxGroupSize: 15,
      difficulty: 'easy',
      category: 'CULTURAL',
      region: 'ASIA',
      images: JSON.stringify([
        'https://images.unsplash.com/photo-1477587458883-47145ed94245?w=800',
        'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?w=800',
        'https://images.unsplash.com/photo-1599661046289-e31897846e41?w=800',
      ]),
      highlights: JSON.stringify(['Amber Fort Visit', 'Lake Pichola Boat Ride', 'Thar Desert Safari', 'Traditional Dance Show']),
      includes: JSON.stringify(['Accommodation', 'Breakfast & Dinner', 'AC Transport', 'Guide', 'Entry Tickets']),
      excludes: JSON.stringify(['Flights', 'Lunch', 'Personal Expenses', 'Travel Insurance']),
      itinerary: JSON.stringify([
        { day: 1, title: 'Arrival in Jaipur', description: 'Welcome at airport, transfer to hotel, evening Nahargarh Fort visit', activities: ['Airport pickup', 'Hotel check-in', 'Nahargarh Fort'] },
        { day: 2, title: 'Jaipur Exploration', description: 'Visit Amber Fort, City Palace, Hawa Mahal, and local bazaars', activities: ['Amber Fort', 'City Palace', 'Hawa Mahal', 'Bazaar Shopping'] },
        { day: 3, title: 'Jaipur to Jodhpur', description: 'Drive to Jodhpur, visit Mehrangarh Fort', activities: ['Scenic Drive', 'Mehrangarh Fort', 'Blue City Walk'] },
        { day: 4, title: 'Jodhpur Discovery', description: 'Explore the Blue City, Umaid Bhawan Palace, spice markets', activities: ['Umaid Bhawan Palace', 'Clock Tower Market', 'Spice Tour'] },
        { day: 5, title: 'Desert Experience', description: 'Camel safari in Thar Desert, desert camping under the stars', activities: ['Camel Safari', 'Desert Sunset', 'Camp Dinner', 'Star Gazing'] },
        { day: 6, title: 'Jodhpur to Udaipur', description: 'Drive through Ranakpur temples to the City of Lakes', activities: ['Ranakpur Jain Temple', 'Scenic Drive', 'Lake Pichola Evening'] },
        { day: 7, title: 'Udaipur & Departure', description: 'City Palace visit, boat ride on Lake Pichola, departure', activities: ['City Palace', 'Boat Ride', 'Farewell Lunch', 'Departure'] },
      ]),
      coordinates: JSON.stringify({ lat: 26.9124, lng: 75.7873 }),
      rating: 4.8,
      reviewCount: 156,
      isFeatured: true,
    },
    {
      title: 'Kerala Backwaters Paradise',
      slug: 'kerala-backwaters-paradise',
      destination: 'Kochi, Alleppey, Munnar',
      country: 'India',
      description: 'Immerse yourself in the tropical paradise of Kerala. Cruise through palm-fringed backwaters on a traditional houseboat, explore spice plantations in Munnar, witness the ancient martial art of Kalaripayattu, and relax with authentic Ayurvedic spa treatments. This journey showcases why Kerala is called God\'s Own Country.',
      shortDesc: 'Cruise through Kerala\'s enchanting backwaters and explore misty tea plantations.',
      price: 28000,
      originalPrice: 35000,
      duration: 5,
      maxGroupSize: 12,
      difficulty: 'easy',
      category: 'BEACH',
      region: 'ASIA',
      images: JSON.stringify([
        'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=800',
        'https://images.unsplash.com/photo-1593693397690-362cb9666fc2?w=800',
        'https://images.unsplash.com/photo-1602216056096-3b40cc0c9944?w=800',
      ]),
      highlights: JSON.stringify(['Houseboat Cruise', 'Munnar Tea Plantations', 'Ayurvedic Spa', 'Kathakali Dance']),
      includes: JSON.stringify(['Houseboat Stay', 'All Meals on Boat', 'AC Transport', 'Guide', 'Spa Session']),
      excludes: JSON.stringify(['Flights', 'Personal Expenses', 'Travel Insurance']),
      itinerary: JSON.stringify([
        { day: 1, title: 'Arrival in Kochi', description: 'Fort Kochi heritage walk, Chinese fishing nets', activities: ['Fort Kochi Walk', 'Chinese Nets', 'Spice Market'] },
        { day: 2, title: 'Kochi to Munnar', description: 'Drive through scenic Western Ghats to Munnar', activities: ['Cheeyappara Waterfalls', 'Tea Plantation Visit', 'Tea Museum'] },
        { day: 3, title: 'Munnar Exploration', description: 'Eravikulam National Park, spice plantations', activities: ['Eravikulam Park', 'Spice Garden', 'Mattupetty Dam'] },
        { day: 4, title: 'Backwater Cruise', description: 'Board houseboat in Alleppey for overnight cruise', activities: ['Houseboat Board', 'Backwater Cruise', 'Village Visit', 'Sunset Cruise'] },
        { day: 5, title: 'Ayurveda & Departure', description: 'Ayurvedic spa session, departure from Kochi', activities: ['Ayurvedic Spa', 'Souvenir Shopping', 'Departure'] },
      ]),
      coordinates: JSON.stringify({ lat: 9.9312, lng: 76.2673 }),
      rating: 4.7,
      reviewCount: 98,
      isFeatured: true,
    },
    {
      title: 'Himalayan Adventure Trek',
      slug: 'himalayan-adventure-trek',
      destination: 'Manali, Solang Valley, Rohtang',
      country: 'India',
      description: 'Challenge yourself with an unforgettable Himalayan adventure. Trek through pristine pine forests, cross mountain streams, camp under star-filled skies, and experience the raw beauty of the mighty Himalayas. From the vibrant town of Manali to the snow-capped peaks of Rohtang, this trip is for those who crave adventure.',
      shortDesc: 'Trek through the breathtaking Himalayan landscapes with camping under the stars.',
      price: 22000,
      originalPrice: 28000,
      duration: 6,
      maxGroupSize: 10,
      difficulty: 'challenging',
      category: 'ADVENTURE',
      region: 'ASIA',
      images: JSON.stringify([
        'https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?w=800',
        'https://images.unsplash.com/photo-1585409677983-0f6c41ca9c3b?w=800',
        'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800',
      ]),
      highlights: JSON.stringify(['Mountain Trekking', 'Camping', 'Rohtang Pass', 'River Rafting', 'Paragliding']),
      includes: JSON.stringify(['Camping Gear', 'All Meals', 'Trek Guide', 'Permits', 'First Aid']),
      excludes: JSON.stringify(['Flights', 'Personal Gear', 'Travel Insurance', 'Adventure Activities']),
      itinerary: JSON.stringify([
        { day: 1, title: 'Arrival & Acclimatization', description: 'Arrive in Manali, light walk, briefing', activities: ['Hotel Check-in', 'Old Manali Walk', 'Trek Briefing'] },
        { day: 2, title: 'Solang Valley Trek', description: 'Trek to Solang Valley, adventure activities', activities: ['Trek Start', 'Solang Valley', 'Paragliding Option'] },
        { day: 3, title: 'Forest Trail', description: 'Trek through pine and deodar forests', activities: ['Forest Trek', 'Stream Crossing', 'Camp Setup'] },
        { day: 4, title: 'High Altitude Camp', description: 'Climb to high altitude meadow camp', activities: ['Alpine Meadow', 'Mountain Views', 'Campfire Night'] },
        { day: 5, title: 'Summit Day', description: 'Push to highest point, panoramic Himalayan views', activities: ['Summit Push', 'Photo Session', 'Descent to Camp'] },
        { day: 6, title: 'Return & Departure', description: 'Trek back to Manali, celebration lunch', activities: ['Return Trek', 'River Rafting', 'Farewell Lunch'] },
      ]),
      coordinates: JSON.stringify({ lat: 32.2396, lng: 77.1887 }),
      rating: 4.9,
      reviewCount: 72,
      isFeatured: true,
    },
    {
      title: 'Goa Beach & Nightlife Experience',
      slug: 'goa-beach-nightlife-experience',
      destination: 'North Goa, South Goa',
      country: 'India',
      description: 'Sun, sand, and spectacular sunsets — experience the best of Goa. From the lively beaches of North Goa to the serene shores of South Goa, enjoy water sports, explore Portuguese heritage architecture, feast on seafood, and experience the legendary Goa nightlife.',
      shortDesc: 'Experience sun, sand, and legendary nightlife on Goa\'s stunning beaches.',
      price: 18000,
      originalPrice: 25000,
      duration: 4,
      maxGroupSize: 20,
      difficulty: 'easy',
      category: 'BEACH',
      region: 'ASIA',
      images: JSON.stringify([
        'https://images.unsplash.com/photo-1512343879784-a960bf40e7f2?w=800',
        'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=800',
        'https://images.unsplash.com/photo-1519046904884-53103b34b206?w=800',
      ]),
      highlights: JSON.stringify(['Beach Parties', 'Water Sports', 'Portuguese Heritage', 'Seafood Feasts', 'Sunset Cruise']),
      includes: JSON.stringify(['Beach Resort Stay', 'Breakfast', 'Sunset Cruise', 'Heritage Tour']),
      excludes: JSON.stringify(['Flights', 'Lunch & Dinner', 'Water Sports', 'Nightlife Expenses']),
      itinerary: JSON.stringify([
        { day: 1, title: 'Arrival & Beach Vibes', description: 'Check into resort, beach time, sunset', activities: ['Resort Check-in', 'Calangute Beach', 'Beach Sunset'] },
        { day: 2, title: 'North Goa Explorer', description: 'Water sports, Old Goa churches, markets', activities: ['Water Sports', 'Basilica of Bom Jesus', 'Saturday Night Market'] },
        { day: 3, title: 'South Goa Serenity', description: 'Pristine beaches, spice plantation, sunset cruise', activities: ['Palolem Beach', 'Spice Plantation', 'Sunset River Cruise'] },
        { day: 4, title: 'Leisure & Departure', description: 'Beach morning, shopping, departure', activities: ['Beach Morning', 'Souvenir Shopping', 'Departure'] },
      ]),
      coordinates: JSON.stringify({ lat: 15.2993, lng: 74.1240 }),
      rating: 4.5,
      reviewCount: 234,
      isFeatured: true,
    },
    {
      title: 'Bali Island Paradise Escape',
      slug: 'bali-island-paradise-escape',
      destination: 'Ubud, Seminyak, Nusa Penida',
      country: 'Indonesia',
      description: 'Discover the magic of Bali — from ancient temples and lush rice terraces to world-class surf breaks and vibrant nightlife. Explore the cultural heart of Ubud, relax on the stunning beaches of Seminyak, and take a boat to the pristine island of Nusa Penida for Instagram-worthy landscapes.',
      shortDesc: 'Discover Bali\'s enchanting temples, rice terraces, and stunning beaches.',
      price: 65000,
      originalPrice: 82000,
      duration: 7,
      maxGroupSize: 12,
      difficulty: 'easy',
      category: 'HONEYMOON',
      region: 'ASIA',
      images: JSON.stringify([
        'https://images.unsplash.com/photo-1537996194471-e657df975ab4?w=800',
        'https://images.unsplash.com/photo-1552733407-5d5c46c3bb3b?w=800',
        'https://images.unsplash.com/photo-1518548419970-58e3b4079ab2?w=800',
      ]),
      highlights: JSON.stringify(['Tegallalang Rice Terraces', 'Tanah Lot Temple', 'Nusa Penida Day Trip', 'Ubud Monkey Forest', 'Seminyak Beach Club']),
      includes: JSON.stringify(['Villa Stay', 'Daily Breakfast', 'Airport Transfers', 'Nusa Penida Tour', 'Temple Tours']),
      excludes: JSON.stringify(['International Flights', 'Visa', 'Lunch & Dinner', 'Personal Expenses']),
      itinerary: JSON.stringify([
        { day: 1, title: 'Arrival in Bali', description: 'Airport pickup, Seminyak check-in, beach sunset', activities: ['Airport Transfer', 'Hotel Check-in', 'Seminyak Beach Sunset'] },
        { day: 2, title: 'Seminyak & Temples', description: 'Beach morning, Tanah Lot sunset temple', activities: ['Beach Club', 'Tanah Lot Temple', 'Sunset Dinner'] },
        { day: 3, title: 'Ubud Cultural Day', description: 'Sacred Monkey Forest, rice terraces, art galleries', activities: ['Monkey Forest', 'Tegallalang', 'Art Village', 'Traditional Dance'] },
        { day: 4, title: 'Ubud Adventures', description: 'Waterfall hike, coffee plantation, cooking class', activities: ['Tegenungan Waterfall', 'Coffee Plantation', 'Cooking Class'] },
        { day: 5, title: 'Nusa Penida Island', description: 'Speedboat to Nusa Penida, snorkeling, iconic viewpoints', activities: ['Kelingking Beach', 'Angel Billabong', 'Snorkeling', 'Manta Point'] },
        { day: 6, title: 'Spiritual Bali', description: 'Tirta Empul water temple, Mount Batur sunrise option', activities: ['Tirta Empul', 'Spa Treatment', 'Farewell Dinner'] },
        { day: 7, title: 'Departure', description: 'Leisure morning, airport transfer', activities: ['Leisure', 'Airport Transfer'] },
      ]),
      coordinates: JSON.stringify({ lat: -8.4095, lng: 115.1889 }),
      rating: 4.8,
      reviewCount: 189,
      isFeatured: true,
    },
    {
      title: 'Swiss Alps & Lakes Explorer',
      slug: 'swiss-alps-lakes-explorer',
      destination: 'Zurich, Interlaken, Lucerne',
      country: 'Switzerland',
      description: 'Experience the fairy-tale landscapes of Switzerland. Ride the famous Glacier Express through stunning Alpine scenery, cruise on crystal-clear lakes, visit charming mountain villages, and indulge in Swiss chocolate and cheese. From the cosmopolitan city of Zurich to the adventure capital Interlaken, this tour is pure magic.',
      shortDesc: 'Journey through Switzerland\'s breathtaking Alps, pristine lakes, and charming villages.',
      price: 180000,
      originalPrice: 220000,
      duration: 8,
      maxGroupSize: 10,
      difficulty: 'easy',
      category: 'LUXURY',
      region: 'EUROPE',
      images: JSON.stringify([
        'https://images.unsplash.com/photo-1530122037265-a5f1f91d3b99?w=800',
        'https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=800',
        'https://images.unsplash.com/photo-1527668752968-14dc70a27c95?w=800',
      ]),
      highlights: JSON.stringify(['Jungfraujoch Top of Europe', 'Lake Lucerne Cruise', 'Glacier Express', 'Swiss Chocolate Factory', 'Interlaken Paragliding']),
      includes: JSON.stringify(['4-Star Hotels', 'Daily Breakfast', 'Swiss Travel Pass', 'Guided Tours', 'Jungfraujoch Ticket']),
      excludes: JSON.stringify(['International Flights', 'Visa', 'Lunch & Dinner', 'Adventure Activities', 'Travel Insurance']),
      itinerary: JSON.stringify([
        { day: 1, title: 'Zurich Arrival', description: 'Arrive in Zurich, city tour, Old Town walk', activities: ['Airport Transfer', 'City Tour', 'Bahnhofstrasse', 'Lake Zurich Walk'] },
        { day: 2, title: 'Zurich to Lucerne', description: 'Train to Lucerne, Chapel Bridge, Lion Monument', activities: ['Scenic Train', 'Chapel Bridge', 'Lion Monument', 'Lake Cruise'] },
        { day: 3, title: 'Mount Pilatus', description: 'Golden Round Trip to Mount Pilatus', activities: ['Gondola Ride', 'Summit Views', 'Dragon Trail', 'Cogwheel Descent'] },
        { day: 4, title: 'Lucerne to Interlaken', description: 'GoldenPass Line to Interlaken', activities: ['GoldenPass Express', 'Interlaken Stroll', 'Adventure Planning'] },
        { day: 5, title: 'Jungfraujoch', description: 'Top of Europe - highest railway station', activities: ['Jungfraujoch Railway', 'Ice Palace', 'Sphinx Observatory', 'Snow Fun'] },
        { day: 6, title: 'Interlaken Adventures', description: 'Paragliding, Lake Brienz, Grindelwald', activities: ['Paragliding Option', 'Lake Brienz', 'Grindelwald Village'] },
        { day: 7, title: 'Bernese Oberland', description: 'Lauterbrunnen Valley, Swiss chocolate factory', activities: ['Lauterbrunnen', 'Staubbach Falls', 'Chocolate Factory', 'Cheese Tasting'] },
        { day: 8, title: 'Departure', description: 'Transfer to Zurich airport, departure', activities: ['Souvenir Shopping', 'Airport Transfer', 'Departure'] },
      ]),
      coordinates: JSON.stringify({ lat: 46.6863, lng: 7.8632 }),
      rating: 4.9,
      reviewCount: 64,
      isFeatured: true,
    },
    {
      title: 'Dubai Luxury Experience',
      slug: 'dubai-luxury-experience',
      destination: 'Dubai, Abu Dhabi',
      country: 'UAE',
      description: 'Indulge in the ultimate luxury experience in Dubai and Abu Dhabi. From the world\'s tallest building to Ferrari World, desert safaris to luxury yacht cruises, this trip defines opulence. Shop in glittering malls, dine at Michelin-starred restaurants, and experience the future of travel.',
      shortDesc: 'Experience unparalleled luxury in Dubai\'s stunning skyline and golden deserts.',
      price: 95000,
      originalPrice: 120000,
      duration: 5,
      maxGroupSize: 15,
      difficulty: 'easy',
      category: 'LUXURY',
      region: 'MIDDLE_EAST',
      images: JSON.stringify([
        'https://images.unsplash.com/photo-1512453979798-5ea266f8880c?w=800',
        'https://images.unsplash.com/photo-1518684079-3c830dcef090?w=800',
        'https://images.unsplash.com/photo-1582672060674-bc2bd808a8b5?w=800',
      ]),
      highlights: JSON.stringify(['Burj Khalifa At The Top', 'Desert Safari', 'Dubai Marina Cruise', 'Abu Dhabi Day Trip', 'Gold Souk']),
      includes: JSON.stringify(['5-Star Hotel', 'Daily Breakfast', 'Desert Safari', 'Burj Khalifa Ticket', 'Airport Transfers']),
      excludes: JSON.stringify(['Flights', 'Visa', 'Lunch & Dinner', 'Shopping', 'Optional Activities']),
      itinerary: JSON.stringify([
        { day: 1, title: 'Welcome to Dubai', description: 'Airport VIP transfer, hotel check-in, Dubai Mall', activities: ['VIP Transfer', '5-Star Check-in', 'Dubai Mall', 'Fountain Show'] },
        { day: 2, title: 'Iconic Dubai', description: 'Burj Khalifa, Old Dubai, Gold Souk, Creek Cruise', activities: ['Burj Khalifa', 'Dubai Creek', 'Gold Souk', 'Spice Souk'] },
        { day: 3, title: 'Desert Adventure', description: 'Morning at leisure, afternoon desert safari', activities: ['Beach Morning', 'Desert Safari', 'Dune Bashing', 'BBQ Dinner'] },
        { day: 4, title: 'Abu Dhabi Excursion', description: 'Grand Mosque, Louvre Abu Dhabi, Corniche', activities: ['Sheikh Zayed Mosque', 'Louvre Abu Dhabi', 'Corniche Walk', 'Marina Dinner'] },
        { day: 5, title: 'Leisure & Departure', description: 'Palm Jumeirah, Atlantis visit, departure', activities: ['Palm Jumeirah', 'Atlantis Visit', 'Last Shopping', 'Departure'] },
      ]),
      coordinates: JSON.stringify({ lat: 25.2048, lng: 55.2708 }),
      rating: 4.6,
      reviewCount: 142,
      isFeatured: true,
    },
    {
      title: 'Maldives Overwater Villa Retreat',
      slug: 'maldives-overwater-villa-retreat',
      destination: 'Malé, Resort Island',
      country: 'Maldives',
      description: 'The ultimate tropical escape. Stay in an overwater villa with a glass floor, swim with manta rays, enjoy private candlelit dinners on the beach, and dive into some of the world\'s most vibrant coral reefs. The Maldives is paradise found.',
      shortDesc: 'Stay in luxury overwater villas surrounded by crystal-clear turquoise waters.',
      price: 250000,
      originalPrice: 320000,
      duration: 5,
      maxGroupSize: 8,
      difficulty: 'easy',
      category: 'HONEYMOON',
      region: 'ASIA',
      images: JSON.stringify([
        'https://images.unsplash.com/photo-1514282401047-d79a71a590e8?w=800',
        'https://images.unsplash.com/photo-1573843981267-be1999ff37cd?w=800',
        'https://images.unsplash.com/photo-1540202404-a2f29016b523?w=800',
      ]),
      highlights: JSON.stringify(['Overwater Villa', 'Snorkeling & Diving', 'Sunset Dolphin Cruise', 'Spa & Wellness', 'Private Beach Dinner']),
      includes: JSON.stringify(['Overwater Villa', 'All-Inclusive Meals', 'Speedboat Transfers', 'Snorkeling Gear', 'Sunset Cruise']),
      excludes: JSON.stringify(['International Flights', 'Diving Courses', 'Premium Beverages', 'Spa Treatments']),
      itinerary: JSON.stringify([
        { day: 1, title: 'Paradise Arrival', description: 'Speedboat to resort, villa check-in, beach welcome', activities: ['Speedboat Transfer', 'Villa Tour', 'Welcome Cocktail', 'Beach Sunset'] },
        { day: 2, title: 'Ocean Adventures', description: 'Snorkeling safari, water sports, spa', activities: ['Snorkeling Safari', 'Kayaking', 'Floating Breakfast', 'Spa Session'] },
        { day: 3, title: 'Island Discovery', description: 'Island hopping, sandbank picnic, dolphin cruise', activities: ['Island Hop', 'Sandbank Picnic', 'Sunset Dolphin Cruise'] },
        { day: 4, title: 'Diving & Romance', description: 'Coral reef diving, private beach dinner', activities: ['Reef Diving', 'Beach Yoga', 'Private Beach Dinner', 'Stargazing'] },
        { day: 5, title: 'Farewell Paradise', description: 'Last swim, departure', activities: ['Overwater Breakfast', 'Last Swim', 'Departure Transfer'] },
      ]),
      coordinates: JSON.stringify({ lat: 3.2028, lng: 73.2207 }),
      rating: 4.9,
      reviewCount: 48,
      isFeatured: true,
    },
  ];

  for (const pkg of packages) {
    await prisma.travelPackage.upsert({
      where: { slug: pkg.slug },
      update: {},
      create: pkg as any,
    });
  }
  console.log(`✅ Created ${packages.length} travel packages`);

  // ── Create Sample Reviews ───────────────────────────
  const pkgs = await prisma.travelPackage.findMany({ take: 3 });
  for (const pkg of pkgs) {
    try {
      await prisma.review.upsert({
        where: { userId_packageId: { userId: demo.id, packageId: pkg.id } },
        update: {},
        create: {
          userId: demo.id,
          packageId: pkg.id,
          rating: 5,
          title: 'Amazing experience!',
          comment: 'This was one of the best trips I\'ve ever taken. The itinerary was perfectly planned, the accommodations were excellent, and our guide was incredibly knowledgeable. Would highly recommend to anyone looking for an unforgettable travel experience!',
        },
      });
    } catch (err) {
      // Skip if review already exists
      console.log(`  ℹ️  Review for ${pkg.title} already exists, skipping`);
    }
  }
  console.log('✅ Created sample reviews');

  console.log('\n🎉 Database seeded successfully!');
  console.log('──────────────────────────────────');
  console.log('Admin Login:');
  console.log('  Email:    admin@voyageai.com');
  console.log('  Password: admin123');
  console.log('Demo Login:');
  console.log('  Email:    john@demo.com');
  console.log('  Password: demo123');
  console.log('──────────────────────────────────\n');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
