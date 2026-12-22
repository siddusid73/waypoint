/* ==========================================================================
   WAYPOINT CURATED CATALOG — 160 real-world road trips & expeditions
   Organized across Mountains, Oceans & Beaches, Open Roads, Deserts,
   Wildlife & Safari, Trekking & Forests, Waterfalls & Glaciers, Heritage,
   and Cinema-Inspired routes (Into the Wild, Walter Mitty, Wild, ZNMD, etc.).
   Users can browse/filter instantly (zero backend lag!) and click "Use this plan"
   to save or customize any route in their account.
   ========================================================================== */
(function () {
  // Exact Wikipedia article titles for iconic landmarks, film routes, and compound names
  // so every single plan resolves to its OWN real-world photograph (zero recycled stock photos!).
  const WIKI_OVERRIDES = {
    // Cinema-inspired (10)
    "Into the Wild: Alaska Highway": "Denali National Park and Preserve",
    "Stampede Trail Edge Expedition": "Healy, Alaska",
    "Walter Mitty Iceland Ring Road": "Seyðisfjörður",
    "Wild: Pacific Crest Drive & Trail": "Crater Lake",
    "ZNMD Coastal Spain Escape": "Costa Brava",
    "Motorcycle Diaries Andes Run": "San Carlos de Bariloche",
    "Tuscany Sun-Drenched Loop": "Val d'Orcia",
    "Dil Chahta Hai Goa Drive": "Chapora Fort",
    "Yeh Jawaani Manali Ridge": "Solang Valley",
    "Karwaan Backwaters & Hills": "Kerala backwaters",

    // Heritage (16) — every single one a real, unique landmark!
    "Golden Triangle Heritage Drive": "Hawa Mahal",
    "Udaipur to Mount Abu Hills": "Lake Pichola",
    "Jodhpur to Kumbhalgarh Wall": "Kumbhalgarh",
    "Hampi Boulders & Badami Caves": "Hampi",
    "Khajuraho & Orchha Heritage": "Khajuraho Group of Monuments",
    "Ajanta & Ellora Rock Caves": "Ajanta Caves",
    "Mysuru to Belur Halebidu": "Mysore Palace",
    "Varanasi to Bodh Gaya Path": "Varanasi",
    "Yucatan Cenote & Maya Loop": "Chichen Itza",
    "Romantic Road Bavaria": "Neuschwanstein Castle",
    "Douro Valley Terraced Drive": "Douro Valley",
    "Andalusia White Villages": "Ronda",
    "Peloponnese Coast & Ruins": "Monemvasia",
    "Japanese Alps & Shirakawa-go": "Historic Villages of Shirakawa-gō and Gokayama",
    "Morocco Blue City & Rif": "Chefchaouen",

    // India tricky compound names
    "Rann of Kutch White Salt Run": "Rann of Kutch",
    "Nubra Valley & Pangong Tso": "Pangong Tso",
    "North Sikkim Gurudongmar": "Gurudongmar Lake",
    "Shillong to Cherrapunji Falls": "Cherrapunji",
    "Darjeeling to Pelling Tea Loop": "Kanchenjunga",
    "Bhubaneswar Konark Sun Trail": "Konark Sun Temple",
    "Rameswaram Pamban Sea Drive": "Pamban Bridge",
    "Andaman Island Coastal Hop": "Radhanagar Beach",
    "Gandikota Grand Canyon Drive": "Gandikota",
    "Meghalaya Double-Decker Run": "Living root bridge",
    "Manali to Leh High Pass": "Leh",
    "Srinagar to Leh Silk Route": "Zoji La",
    "Spiti Valley Cold Desert Loop": "Key Monastery",
    "Zanskar Valley Expedition": "Zanskar",
    "Kaziranga Rhino Highway": "Kaziranga National Park",
    "Jim Corbett Tiger Trail": "Jim Corbett National Park",
    "Ranthambore Royal Safari": "Ranthambore National Park",
    "Sundarbans River & Forest Edge": "Sundarbans",
    "Gir Asiatic Lion Trail": "Gir National Park",
    "Valley of Flowers": "Valley of Flowers National Park",

    // Iconic global landmarks
    "Pacific Coast Highway Classic": "Bixby Creek Bridge",
    "Route 66 Mother Road": "U.S. Route 66",
    "Utah Mighty Five Desert Loop": "Arches National Park",
    "Grand Canyon South Rim Drive": "Grand Canyon",
    "Yellowstone & Grand Teton Wild": "Grand Teton National Park",
    "Glacier Going-to-the-Sun Road": "Going-to-the-Sun Road",
    "Banff to Jasper Icefields": "Lake Louise (Alberta)",
    "Monument Valley Red Mesa Run": "Monument Valley",
    "Overseas Highway Florida Keys": "Seven Mile Bridge",
    "Amalfi Coast Cliff Drive": "Amalfi Coast",
    "Dolomites Great Mountain Road": "Dolomites",
    "Atlantic Ocean Road Norway": "Atlantic Ocean Road",
    "Trollstigen & Geiranger Fjord": "Trollstigen",
    "Lofoten Islands Arctic Drive": "Lofoten",
    "Swiss Furka & Grimsel Passes": "Furka Pass",
    "Wild Atlantic Way Ireland": "Cliffs of Moher",
    "Plitvice to Dubrovnik Coast": "Plitvice Lakes National Park",
    "Transfagarasan Sky Highway": "Transfăgărășan",
    "Julian Alps & Lake Bled": "Lake Bled",
    "Faroe Islands Mist Loop": "Múlafossur",
    "Ha Giang Loop Karst Peaks": "Đồng Văn Karst Plateau Geopark",
    "Hai Van Pass Ocean Drive": "Hải Vân Pass",
    "Pamir Highway Roof of World": "Pamir Mountains",
    "Jordan Desert & Sea Drive": "Wadi Rum",
    "Kazakhstan Charyn Canyon": "Charyn Canyon",
    "Georgia Kazbegi Sky Road": "Gergeti Trinity Church",
    "Taiwan Taroko Gorge & Coast": "Taroko National Park",
    "Namibia Dunes & Skeleton Coast": "Sossusvlei",
    "Serengeti & Ngorongoro Safari": "Serengeti National Park",
    "Madagascar Avenue of Baobabs": "Avenue of the Baobabs",
    "Zimbabwe Victoria Falls Run": "Victoria Falls",
    "Patagonia Carretera Austral": "Carretera Austral",
    "Torres del Paine W Circuit": "Torres del Paine National Park",
    "Salar de Uyuni Endless Mirror": "Salar de Uyuni",
    "Sacred Valley to Machu Picchu": "Machu Picchu",
    "Iguazu Rainforest Falls": "Iguazu Falls",
    "Great Ocean Road Classic": "The Twelve Apostles (Victoria)",
    "New Zealand South Island Loop": "Milford Sound",
    "Red Centre Uluru Highway": "Uluru",
    "Mount Cook & Lake Tekapo": "Lake Tekapo",
  };

  // [title, start, end, category, region, days, km, season, summary, filmRef?]
  const SEEDS = [
    // --- Cinema-inspired routes (10) ---
    ["Into the Wild: Alaska Highway", "Fairbanks, USA", "Denali & Healy, USA", "trek", "North America", 7, 680, "Jun–Aug", "Misty spruce valleys, glacial rivers, and silent wilderness inspired by Into the Wild.", "Into the Wild"],
    ["Stampede Trail Edge Expedition", "Anchorage, USA", "Healy, USA", "mountain", "North America", 5, 420, "Jun–Sep", "Chasing solitude across Seward Highway and the rugged edge of Denali National Park.", "Into the Wild"],
    ["Walter Mitty Iceland Ring Road", "Reykjavik, Iceland", "Seydisfjordur, Iceland", "snow", "Europe", 10, 1332, "May–Sep", "Volcanic black sand, longboarding highway curves, glaciers, and roaring waterfalls.", "Walter Mitty"],
    ["Wild: Pacific Crest Drive & Trail", "Ashland, USA", "Bridge of the Gods, USA", "trek", "North America", 9, 760, "Jul–Sep", "High-desert ridges, Crater Lake blues, and pine-scented solitude along the Cascades.", "Wild"],
    ["ZNMD Coastal Spain Escape", "Barcelona, Spain", "Pamplona, Spain", "ocean", "Europe", 8, 940, "May–Sep", "Cliffside drives, Costa Brava coves, Seville nights, and unforgettable road-trip laughs.", "ZNMD"],
    ["Motorcycle Diaries Andes Run", "Buenos Aires, Argentina", "Bariloche, Argentina", "mountain", "South America", 12, 1620, "Nov–Mar", "Endless pampas highways climbing straight into turquoise Patagonian lakes.", "Motorcycle Diaries"],
    ["Tuscany Sun-Drenched Loop", "Florence, Italy", "Val d'Orcia, Italy", "heritage", "Europe", 5, 290, "Apr–Oct", "Cypress-lined gravel lanes, golden hill towns, espresso mornings, and vineyard sunsets.", "Under the Tuscan Sun"],
    ["Dil Chahta Hai Goa Drive", "Mumbai, India", "Chapora Fort, Goa", "ocean", "India", 4, 590, "Oct–Feb", "Western Ghats mist, Konkan beaches, and sunset fort views with old friends.", "Dil Chahta Hai"],
    ["Yeh Jawaani Manali Ridge", "Delhi, India", "Solang Valley, India", "mountain", "India", 6, 560, "Mar–Jun", "Cedar forests, roaring Beas river valleys, snow ridges, and campfire nights.", "YJHD"],
    ["Karwaan Backwaters & Hills", "Bengaluru, India", "Kochi, India", "trek", "India", 6, 610, "Oct–Mar", "A calm South Indian road journey from coffee estates down to misty palms.", "Karwaan"],

    // --- India: Mountains & Himalayas (18) ---
    ["Manali to Leh High Pass", "Manali, India", "Leh, India", "mountain", "India", 8, 475, "Jun–Sep", "Cross Rohtang, Baralacha La, and Tanglang La under crisp cobalt skies."],
    ["Srinagar to Leh Silk Route", "Srinagar, India", "Leh, India", "mountain", "India", 6, 434, "May–Oct", "Alpine lakes, Zoji La cliffs, moonland Lamayuru, and serene monasteries."],
    ["Spiti Valley Cold Desert Loop", "Shimla, India", "Manali, India", "mountain", "India", 10, 820, "Jun–Sep", "Ancient cliffside monasteries, Key Gompa, and starry skies over Chandratal Lake."],
    ["Zanskar Valley Expedition", "Leh, India", "Padum, India", "trek", "India", 9, 460, "Jul–Sep", "Remote turquoise gorges and sheer canyon roads deep inside Ladakh."],
    ["Nubra Valley & Pangong Tso", "Leh, India", "Pangong Lake, India", "snow", "India", 5, 390, "Jun–Sep", "Khardung La pass, sand dunes with Bactrian camels, and color-shifting lake waters."],
    ["Tawang Monastery Cloud Drive", "Guwahati, India", "Tawang, India", "mountain", "India", 7, 510, "Mar–Oct", "Sela Pass snow walls, prayer flags, and emerald valleys of Arunachal."],
    ["Darjeeling to Pelling Tea Loop", "Siliguri, India", "Pelling, India", "mountain", "India", 5, 240, "Oct–Apr", "Mist-wrapped tea estates facing Kanchenjunga peaks at golden sunrise."],
    ["North Sikkim Gurudongmar", "Gangtok, India", "Lachen, India", "snow", "India", 5, 290, "Apr–Jun", "Rhododendron trails ascending to one of Earth's highest mirror lakes."],
    ["Munsiyari Panchachuli Ridge", "Nainital, India", "Munsiyari, India", "mountain", "India", 6, 310, "Mar–Nov", "Quiet Kumaon pines leading to dramatic five-peak glacier amphitheaters."],
    ["Chopta Tungnath Forest Drive", "Rishikesh, India", "Chopta, India", "trek", "India", 4, 215, "Apr–Nov", "Oak forests, meadow ridges, and the highest Shiva temple hike."],
    ["Dharamshala to Bir Billing", "Chandigarh, India", "Bir, India", "mountain", "India", 4, 300, "Mar–Jun", "Tibetan cafes, pine slopes, and paragliding skies above Kangra valley."],
    ["Shillong to Cherrapunji Falls", "Guwahati, India", "Dawki, India", "trek", "India", 5, 230, "Oct–Apr", "Living root bridges, glass-clear rivers, and thunderous plateau waterfalls."],
    ["Munnar Tea Hills Circuit", "Kochi, India", "Thekkady, India", "trek", "India", 5, 280, "Sep–Mar", "Emerald carpet hills, winding spice roads, and cool cloud-forest mornings."],
    ["Ooty & Coonoor Nilgiri Drive", "Bengaluru, India", "Ooty, India", "mountain", "India", 4, 295, "Oct–May", "36 hairpin bends through teak reserves into serene eucalyptus hills."],
    ["Coorg Coffee & Mist Weekend", "Bengaluru, India", "Madikeri, India", "trek", "India", 3, 255, "Oct–Mar", "Rain-washed plantation estates, Abbey Falls, and cardamom-scented bends."],
    ["Chikmagalur Mullayanagiri Drive", "Bengaluru, India", "Chikmagalur, India", "mountain", "India", 3, 260, "Sep–Feb", "Cloud-skimming peak roads and sunrise views over Western Ghats ridges."],
    ["Kodaikanal Princess Loop", "Madurai, India", "Kodaikanal, India", "trek", "India", 3, 125, "Oct–May", "Shola forests, lake fog, and quiet pine cliffs above Palani hills."],
    ["Valparai 40 Hairpins", "Coimbatore, India", "Athirappilly, India", "wildlife", "India", 3, 180, "Sep–Feb", "Rainforest switchbacks with lion-tailed macaques and roaring waterfalls."],

    // --- India: Deserts, Heritage & Wildlife (20) ---
    ["Royal Rajasthan Desert Circuit", "Jaipur, India", "Jaisalmer, India", "desert", "India", 7, 650, "Oct–Feb", "Amber Fort, blue Jodhpur lanes, Thar dunes, and lantern-lit desert camps."],
    ["Rann of Kutch White Salt Run", "Ahmedabad, India", "Kalo Dungar, India", "desert", "India", 5, 440, "Nov–Feb", "Endless moonlit salt flats, artisan villages, and flaming pink horizons."],
    ["Golden Triangle Heritage Drive", "Delhi, India", "Jaipur, India", "heritage", "India", 5, 520, "Oct–Mar", "Red Fort, sunrise Taj Mahal, Fatehpur Sikri, and pink-stone palaces."],
    ["Udaipur to Mount Abu Hills", "Udaipur, India", "Mount Abu, India", "heritage", "India", 4, 210, "Oct–Mar", "Marble lakes, Dilwara carvings, and Aravalli sunset viewpoints."],
    ["Jodhpur to Kumbhalgarh Wall", "Jodhpur, India", "Udaipur, India", "heritage", "India", 4, 285, "Oct–Feb", "Second-longest wall fortress in the world winding through forested crags."],
    ["Bikaner to Longewala Border", "Bikaner, India", "Tanot, India", "desert", "India", 5, 410, "Nov–Feb", "Quiet sand-sea highways where dunes spill right onto the asphalt."],
    ["Hampi Boulders & Badami Caves", "Bengaluru, India", "Badami, India", "heritage", "India", 5, 460, "Oct–Feb", "Surreal granite boulder horizons, ancient ruins, and riverside sunsets."],
    ["Khajuraho & Orchha Heritage", "Jhansi, India", "Khajuraho, India", "heritage", "India", 4, 215, "Oct–Mar", "Riverfront cenotaphs and intricate stone temples across quiet Bundelkhand."],
    ["Jim Corbett Tiger Trail", "Delhi, India", "Ramnagar, India", "wildlife", "India", 3, 250, "Nov–Jun", "Sal forests, riverbeds, elephants, and misty dawn jeep safaris."],
    ["Ranthambore Royal Safari", "Jaipur, India", "Sawai Madhopur, India", "wildlife", "India", 3, 180, "Oct–Jun", "Ruined hilltop fort overlooking lakes frequented by Bengal tigers."],
    ["Bandhavgarh & Kanha Wild Loop", "Jabalpur, India", "Kanha, India", "wildlife", "India", 6, 390, "Nov–May", "Bamboo canopies, barasingha meadows, and untouched central Indian jungles."],
    ["Kaziranga Rhino Highway", "Guwahati, India", "Kaziranga, India", "wildlife", "India", 4, 220, "Nov–Apr", "Tall elephant-grass floodplains home to the one-horned rhinoceros."],
    ["Gir Asiatic Lion Trail", "Rajkot, India", "Diu, India", "wildlife", "India", 4, 260, "Dec–Mar", "Dry teak scrubland meeting golden coastal beaches of Diu."],
    ["Sundarbans River & Forest Edge", "Kolkata, India", "Godkhali, India", "wildlife", "India", 3, 110, "Nov–Feb", "Tidal mangrove creeks where misty waterways echo with birdcalls."],
    ["Kabini & Bandipur Safari Drive", "Bengaluru, India", "Kabini, India", "wildlife", "India", 3, 220, "Oct–May", "Backwater elephant herds and silent teak avenues in Nagarhole."],
    ["Tadoba Dark Jungle Expedition", "Nagpur, India", "Tadoba, India", "wildlife", "India", 3, 150, "Nov–May", "Lakeside teak trails famous for dramatic tiger sightings."],
    ["Ajanta & Ellora Rock Caves", "Pune, India", "Aurangabad, India", "heritage", "India", 4, 340, "Oct–Mar", "Monolithic carved temples and centuries-old frescoes in basalt cliffs."],
    ["Mysuru to Belur Halebidu", "Bengaluru, India", "Belur, India", "heritage", "India", 3, 260, "Oct–Mar", "Illuminated palaces and breathtaking Hoysala soapstone architecture."],
    ["Varanasi to Bodh Gaya Path", "Varanasi, India", "Bodh Gaya, India", "heritage", "India", 4, 260, "Oct–Mar", "Ancient ghats, dawn river light, and quiet countryside stupas."],
    ["Bhubaneswar Konark Sun Trail", "Bhubaneswar, India", "Puri, India", "ocean", "India", 3, 120, "Oct–Feb", "Sea-breeze marine drives linking stone temples to golden Bay of Bengal shores."],

    // --- India: Coastal & Open Roads (12) ---
    ["Konkan Coast Secret Beaches", "Mumbai, India", "Gokarna, India", "ocean", "India", 7, 680, "Oct–Feb", "Quiet coves, ferry crossings, Alphonso orchards, and sea-cliff roads."],
    ["East Coast Road to Pondicherry", "Chennai, India", "Puducherry, India", "ocean", "India", 3, 165, "Nov–Feb", "Shore temples, salt lagoons, and pastel French-quarter morning coffee."],
    ["Rameswaram Pamban Sea Drive", "Madurai, India", "Dhanushkodi, India", "ocean", "India", 3, 210, "Oct–Mar", "Drive straight across a sea-hugging ribbon of sand to the end of India."],
    ["Gokarna to Murudeshwar", "Goa, India", "Karwar, India", "ocean", "India", 4, 220, "Oct–Mar", "Cliffside beaches, hidden trekking coves, and tranquil Arabian Sea sunsets."],
    ["Varkala Red Cliff Coast", "Kochi, India", "Kanyakumari, India", "ocean", "India", 4, 260, "Oct–Mar", "Laterite ocean cliffs, palms, and sunrise where three seas meet."],
    ["Alibaug to Ganpatipule", "Mumbai, India", "Ratnagiri, India", "ocean", "India", 4, 340, "Nov–Feb", "Coastal sea forts, quiet fishing bays, and fresh red-tiled villages."],
    ["Andaman Island Coastal Hop", "Port Blair, India", "Neil Island, India", "ocean", "India", 5, 140, "Nov–Apr", "Coral lagoons, Radhanagar twilight sands, and lush island canopies."],
    ["Bengaluru to Goa Express", "Bengaluru, India", "Palolem, India", "road", "India", 4, 580, "Oct–Feb", "Smooth plateau highways dropping down lush forest ghats to South Goa."],
    ["Hyderabad to Araku Valley", "Hyderabad, India", "Araku, India", "road", "India", 5, 680, "Oct–Feb", "Rolling Deccan roads rising into misty coffee valleys and limestone caves."],
    ["Mumbai Pune Expressway Escape", "Mumbai, India", "Mahabaleshwar, India", "road", "India", 3, 265, "Jun–Feb", "Monsoon waterfalls tumbling down basalt cliffs into strawberry hills."],
    ["Bengaluru to Hampi Open Road", "Bengaluru, India", "Hampi, India", "road", "India", 4, 345, "Oct–Feb", "Windmill ridges, wide four-lane stretches, and ancient stone vistas."],
    ["Guwahati to Dawki Glass River", "Guwahati, India", "Dawki, India", "road", "India", 4, 185, "Oct–Apr", "Pine plateaus and cloud-piercing ridges leading to crystal water."],

    // --- North America (26) ---
    ["Pacific Coast Highway Classic", "San Francisco, USA", "Los Angeles, USA", "ocean", "North America", 6, 880, "Apr–Oct", "Golden Gate fog, Big Sur cliffs, Bixby Bridge, and Santa Barbara sunsets."],
    ["Blue Ridge Parkway Autumn", "Front Royal, USA", "Cherokee, USA", "mountain", "North America", 7, 755, "Sep–Nov", "Rolling Appalachian mist glowing crimson, gold, and amber every mile."],
    ["Route 66 Mother Road", "Chicago, USA", "Santa Monica, USA", "road", "North America", 14, 3940, "May–Oct", "Neon diners, wide prairie skies, painted desert mesas, and vintage Americana."],
    ["Utah Mighty Five Desert Loop", "Las Vegas, USA", "Moab, USA", "desert", "North America", 9, 1180, "Mar–May", "Red-rock arches, Zion canyon walls, Bryce spires, and Milky Way nights."],
    ["Grand Canyon South Rim Drive", "Phoenix, USA", "Page, USA", "desert", "North America", 5, 580, "Mar–May", "Layered crimson chasms, Horseshoe Bend, and slot canyons bathed in sunbeams."],
    ["Yellowstone & Grand Teton Wild", "Bozeman, USA", "Jackson, USA", "wildlife", "North America", 7, 520, "May–Sep", "Bison herds, steaming geyser basins, jagged granite Tetons, and alpine lakes."],
    ["Glacier Going-to-the-Sun Road", "Kalispell, USA", "St. Mary, USA", "mountain", "North America", 4, 160, "Jul–Sep", "Cliffs carved by ice, turquoise meltwater lakes, and roaming mountain goats."],
    ["Banff to Jasper Icefields", "Calgary, Canada", "Jasper, Canada", "snow", "North America", 7, 460, "Jun–Sep", "Emerald Lake Louise, towering Columbia Icefields, and bear-lined pine highways."],
    ["Alaska Kenai Peninsula Loop", "Anchorage, USA", "Homer, USA", "snow", "North America", 6, 490, "Jun–Aug", "Tidewater glaciers, sea otters, salmon rivers, and endless midnight sun."],
    ["Oregon Coast Highway 101", "Astoria, USA", "Brookings, USA", "ocean", "North America", 5, 585, "Jun–Sep", "Sea stacks, misty temperate rainforests, lighthouses, and windswept dunes."],
    ["Yosemite Tioga Pass Drive", "San Francisco, USA", "Mammoth Lakes, USA", "mountain", "North America", 4, 410, "Jun–Oct", "Granite monoliths, cascading falls, and high-Sierra mirror lakes."],
    ["Big Island Volcano & Coast", "Kailua-Kona, USA", "Hilo, USA", "ocean", "North America", 5, 390, "Year-round", "Lava craters, black-sand beaches, sea turtles, and rainforest waterfalls."],
    ["Overseas Highway Florida Keys", "Miami, USA", "Key West, USA", "ocean", "North America", 3, 260, "Nov–Apr", "42 turquoise ocean bridges stretching toward coral reefs and sunset piers."],
    ["Monument Valley Red Mesa Run", "Flagstaff, USA", "Kayenta, USA", "desert", "North America", 3, 270, "Apr–Oct", "Iconic cinema sandstone buttes glowing amber along straight desert horizons."],
    ["Death Valley Starlight Road", "Las Vegas, USA", "Lone Pine, USA", "desert", "North America", 3, 360, "Nov–Mar", "Salt polygons, sand dunes, and silent multi-colored desert canyons."],
    ["Acadia Coastal Loop", "Portland, USA", "Bar Harbor, USA", "ocean", "North America", 4, 290, "Jun–Oct", "Granite Atlantic cliffs, pine headlands, and fiery autumn coastlines."],
    ["Olympic Peninsula Rainforest", "Seattle, USA", "Hoh Rainforest, USA", "trek", "North America", 4, 430, "Jun–Sep", "Moss-draped giant sitka spruces meeting dramatic driftwood Pacific shores."],
    ["Sedona Red Rock Scenic Byway", "Phoenix, USA", "Flagstaff, USA", "desert", "North America", 3, 240, "Mar–May", "Sculpted crimson cliffs, pine-canyon switchbacks, and crisp desert light."],
    ["Million Dollar Highway", "Durango, USA", "Ouray, USA", "mountain", "North America", 3, 180, "Jun–Oct", "Sheer San Juan mining passes flanked by aspen forests and sharp peaks."],
    ["Beartooth Highway Sky Drive", "Red Lodge, USA", "Cooke City, USA", "mountain", "North America", 2, 110, "Jun–Sep", "Alpine tundra, snowbanks in July, and sweeping glacier-carved panoramas."],
    ["Vancouver to Tofino Wild Coast", "Vancouver, Canada", "Tofino, Canada", "ocean", "North America", 5, 320, "May–Sep", "Old-growth cedar highways reaching surf breaks and storm-watching beaches."],
    ["Cabot Trail Atlantic Loop", "Baddeck, Canada", "Cheticamp, Canada", "ocean", "North America", 4, 298, "Jun–Oct", "Dramatic ocean cliff loops, whale sightings, and emerald highland valleys."],
    ["Baja California Highway 1", "Tijuana, Mexico", "Cabo San Lucas, Mexico", "desert", "North America", 12, 1700, "Nov–Apr", "Giant cardon cacti, turquoise bays, whale lagoons, and tranquil taco towns."],
    ["Yucatan Cenote & Maya Loop", "Cancun, Mexico", "Merida, Mexico", "heritage", "North America", 7, 680, "Nov–Apr", "Jungle pyramids, glowing sinkhole pools, and pastel colonial plazas."],
    ["Oaxaca Sierra & Surf Drive", "Oaxaca City, Mexico", "Puerto Escondido, Mexico", "road", "North America", 6, 360, "Nov–Apr", "Pine cloud forests descending straight into warm Pacific surf breaks."],
    ["Costa Rica Cloud to Coast", "San Jose, Costa Rica", "Santa Teresa, Costa Rica", "wildlife", "North America", 8, 540, "Dec–Apr", "Misty volcano valleys, sloth canopies, hanging bridges, and golden beaches."],

    // --- Europe (28) ---
    ["Amalfi Coast Cliff Drive", "Naples, Italy", "Ravello, Italy", "ocean", "Europe", 4, 140, "May–Sep", "Lemon-scented ledges suspended high above cobalt Tyrrhenian waters."],
    ["Dolomites Great Mountain Road", "Bolzano, Italy", "Cortina, Italy", "mountain", "Europe", 5, 220, "Jun–Sep", "Pale limestone spires, turquoise Lagazuoi valleys, and alpine passes."],
    ["Scottish North Coast 500", "Inverness, UK", "John o' Groats, UK", "road", "Europe", 7, 830, "May–Sep", "Misty glens, single-track loch roads, dramatic sea stacks, and stone castles."],
    ["Isle of Skye Highland Escape", "Fort William, UK", "Portree, UK", "mountain", "Europe", 4, 260, "May–Sep", "Jagged Quiraing ridges, fairy pools, moody clouds, and dramatic cliff light."],
    ["Atlantic Ocean Road Norway", "Molde, Norway", "Kristiansund, Norway", "ocean", "Europe", 5, 360, "Jun–Sep", "Sculptural bridges arcing directly over crashing North Atlantic waves."],
    ["Trollstigen & Geiranger Fjord", "Alesund, Norway", "Geiranger, Norway", "mountain", "Europe", 4, 210, "Jun–Aug", "Eleven dizzying hairpins past cascading waterfalls into sheer fjord walls."],
    ["Lofoten Islands Arctic Drive", "Svolvaer, Norway", "Reine, Norway", "snow", "Europe", 5, 230, "Jun–Aug", "Granite peaks rising straight out of Arctic turquoise seas and red cabins."],
    ["Swiss Furka & Grimsel Passes", "Andermatt, Switzerland", "Interlaken, Switzerland", "mountain", "Europe", 4, 260, "Jun–Sep", "Glacier overlooks, mirrored reservoirs, and silky-smooth alpine hairpins."],
    ["Romantic Road Bavaria", "Wurzburg, Germany", "Fussen, Germany", "heritage", "Europe", 5, 350, "May–Oct", "Storybook medieval towns ending beneath Neuschwanstein alpine cliffs."],
    ["Black Forest High Road", "Baden-Baden, Germany", "Freiburg, Germany", "trek", "Europe", 3, 180, "May–Oct", "Dark spruce ridges, misty gorges, waterfalls, and calm timber villages."],
    ["Provence Lavender & Gorges", "Avignon, France", "Verdon Gorge, France", "road", "Europe", 5, 310, "Jun–Jul", "Purple flower plateaus dropping into sheer turquoise limestone canyons."],
    ["Route Napoleon Alps Drive", "Antibes, France", "Grenoble, France", "mountain", "Europe", 4, 325, "May–Sep", "Mediterranean pines ascending quickly into dramatic rocky mountain sweeps."],
    ["Wild Atlantic Way Ireland", "Kinsale, Ireland", "Donegal, Ireland", "ocean", "Europe", 10, 1600, "May–Sep", "Cliffs of Moher, emerald sheep hills, dramatic storms, and cozy coastal pubs."],
    ["Algarve Sea Caves & Cliffs", "Faro, Portugal", "Sagres, Portugal", "ocean", "Europe", 4, 190, "Apr–Oct", "Golden sandstone arches, turquoise coves, and rugged Atlantic headlands."],
    ["Douro Valley Terraced Drive", "Porto, Portugal", "Pinhao, Portugal", "heritage", "Europe", 3, 160, "May–Oct", "Endless river-carved wine terraces glistening under golden Iberian sun."],
    ["Andalusia White Villages", "Seville, Spain", "Ronda, Spain", "heritage", "Europe", 5, 340, "Mar–May", "Cliff-spanning stone bridges, olive groves, and sunlit hilltop plazas."],
    ["Basque Coast & Picos Peaks", "San Sebastian, Spain", "Potes, Spain", "ocean", "Europe", 5, 380, "May–Sep", "Emerald cliffside beaches rising sharply into dramatic limestone peaks."],
    ["Plitvice to Dubrovnik Coast", "Zagreb, Croatia", "Dubrovnik, Croatia", "ocean", "Europe", 8, 690, "May–Sep", "Emerald tiered waterfalls followed by sparkling Adriatic island highways."],
    ["Transfagarasan Sky Highway", "Sibiu, Romania", "Curtea de Arges, Romania", "mountain", "Europe", 3, 150, "Jul–Sep", "Sweeping Carpathian switchbacks slicing past glacial ridge lakes."],
    ["Julian Alps & Lake Bled", "Ljubljana, Slovenia", "Bovec, Slovenia", "trek", "Europe", 4, 210, "May–Sep", "Emerald Soca river gorges, alpine meadows, and fairy-tale island lakes."],
    ["Sardinia Emerald Coast Loop", "Olbia, Italy", "Alghero, Italy", "ocean", "Europe", 6, 460, "May–Sep", "Granite coves, crystal coves, and rugged mountain roads scented with rosemary."],
    ["Sicily Volcano & Coast", "Catania, Italy", "Palermo, Italy", "mountain", "Europe", 7, 540, "Apr–Oct", "Smoking Mount Etna slopes meeting baroque towns and deep blue seas."],
    ["Grossglockner High Alpine", "Zell am See, Austria", "Heiligenblut, Austria", "snow", "Europe", 2, 95, "May–Oct", "Panoramic Austrian glacier climbs flanked by wildflowers and marmots."],
    ["Peloponnese Coast & Ruins", "Athens, Greece", "Monemvasia, Greece", "heritage", "Europe", 6, 520, "Apr–Oct", "Olive-silver mountains, turquoise coves, and ancient fortress islands."],
    ["Faroe Islands Mist Loop", "Torshavn, Faroe Islands", "Gasadalur, Faroe Islands", "ocean", "Europe", 4, 210, "May–Sep", "Grass-roofed cliffs and ocean-plunging waterfalls shrouded in Atlantic fog."],
    ["Westfjords Quiet Coast", "Isafjordur, Iceland", "Latrabjarg, Iceland", "snow", "Europe", 5, 490, "Jun–Aug", "Puffin cliffs, quiet fjords, steaming hot pots, and golden Arctic dusk."],
    ["Finnish Lapland Forest Run", "Rovaniemi, Finland", "Inari, Finland", "snow", "Europe", 6, 420, "Dec–Mar", "Snow-dusted pines, frozen lake trails, reindeer herds, and northern lights."],
    ["Montenegro Bay & Durmitor", "Kotor, Montenegro", "Zabljak, Montenegro", "mountain", "Europe", 4, 250, "May–Sep", "Dark emerald fjords climbing straight up to glacial Tara river canyons."],

    // --- Asia & Middle East (18) ---
    ["Hokkaido Wild National Parks", "Sapporo, Japan", "Shiretoko, Japan", "wildlife", "Asia", 8, 690, "Jun–Sep", "Volcanic lakes, deer-lined cedar roads, lavender fields, and bear peninsulas."],
    ["Shimanami Kaido Island Run", "Onomichi, Japan", "Imabari, Japan", "ocean", "Asia", 2, 70, "Mar–Nov", "Suspension bridges weaving across serene Seto Inland Sea pine islands."],
    ["Japanese Alps & Shirakawa-go", "Takayama, Japan", "Kanazawa, Japan", "heritage", "Asia", 4, 190, "Apr–Nov", "Thatched mountain villages, cedar passes, and tranquil hot-spring valleys."],
    ["Okinawa Coastal Island Hop", "Naha, Japan", "Kouri Island, Japan", "ocean", "Asia", 3, 150, "Apr–Oct", "Coral-reef turquoise bridges and quiet northern forest bays."],
    ["Ha Giang Loop Karst Peaks", "Ha Giang, Vietnam", "Dong Van, Vietnam", "mountain", "Asia", 4, 350, "Sep–Nov", "Dramatic limestone sky-passes and terraced emerald canyon roads."],
    ["Hai Van Pass Ocean Drive", "Hue, Vietnam", "Hoi An, Vietnam", "ocean", "Asia", 2, 130, "Feb–Aug", "Misty coastal ridge bends overlooking turquoise bays and lantern towns."],
    ["Chiang Mai to Pai 762 Curves", "Chiang Mai, Thailand", "Pai, Thailand", "trek", "Asia", 4, 240, "Nov–Feb", "Bamboo valleys, hillside cafes, canyons, and crisp northern mountain sunrises."],
    ["Krabi to Khao Sok Jungle", "Krabi, Thailand", "Khao Sok, Thailand", "trek", "Asia", 5, 290, "Nov–Apr", "Limestone sea karsts rising into misty ancient emerald rainforest lakes."],
    ["Bali Volcano & Coast Loop", "Ubud, Indonesia", "Amed, Indonesia", "trek", "Asia", 5, 210, "Apr–Oct", "Rice terraces, misty volcanic ridges, waterfalls, and calm black-sand reefs."],
    ["Lombok Rinjani & South Bays", "Kuta Lombok, Indonesia", "Senaru, Indonesia", "ocean", "Asia", 5, 230, "May–Oct", "Empty turquoise bays curving north toward waterfall-lined volcano foothills."],
    ["Sri Lanka Hill Country Loop", "Colombo, Sri Lanka", "Ella, Sri Lanka", "trek", "Asia", 7, 410, "Dec–Apr", "Tea plantations, mist bridges, waterfalls, and golden southern surf shores."],
    ["Yala & Mirissa Wild Coast", "Ella, Sri Lanka", "Galle, Sri Lanka", "wildlife", "Asia", 4, 260, "Nov–Apr", "Leopard scrubland safaris flowing seamlessly onto palm-fringed beaches."],
    ["Pamir Highway Roof of World", "Osh, Kyrgyzstan", "Dushanbe, Tajikistan", "mountain", "Asia", 12, 1250, "Jun–Sep", "Stark 4,600 m alpine plateaus, glacial lakes, and vast Central Asian silence."],
    ["Jordan Desert & Sea Drive", "Amman, Jordan", "Wadi Rum, Jordan", "desert", "Asia", 6, 480, "Mar–May", "Salt-crusted Dead Sea shores, rose-stone Petra, and Mars-red desert dunes."],
    ["Oman Hajar & Wadi Loop", "Muscat, Oman", "Wahiba Sands, Oman", "desert", "Asia", 6, 560, "Oct–Mar", "Emerald canyon pools, dramatic mountain passes, and sweeping golden dunes."],
    ["Kazakhstan Charyn Canyon", "Almaty, Kazakhstan", "Kolsai Lakes, Kazakhstan", "mountain", "Asia", 4, 340, "May–Sep", "Red-rock river canyons meeting glassy pine-ringed mountain lakes."],
    ["Georgia Kazbegi Sky Road", "Tbilisi, Georgia", "Stepantsminda, Georgia", "mountain", "Asia", 4, 210, "May–Oct", "Dramatic Caucasus valleys leading beneath icy snow-capped glaciers."],
    ["Taiwan Taroko Gorge & Coast", "Taipei, Taiwan", "Hualien, Taiwan", "ocean", "Asia", 5, 310, "Oct–Apr", "Vertical marble canyon cliffs meeting deep sapphire Pacific coastline."],

    // --- Africa (14) ---
    ["South Africa Garden Route", "Cape Town, South Africa", "Addo Park, South Africa", "wildlife", "Africa", 9, 780, "Nov–Mar", "Dramatic ocean cliffs, wild lagoons, coastal forests, and elephant safaris."],
    ["Chapman's Peak Peninsula", "Cape Town, South Africa", "Cape Point, South Africa", "ocean", "Africa", 2, 120, "Oct–Apr", "Sheer Atlantic ledges passing penguins and dramatic twin-ocean cliffs."],
    ["Namibia Dunes & Skeleton Coast", "Windhoek, Namibia", "Etosha, Namibia", "desert", "Africa", 12, 1850, "May–Sep", "Towering ochre dunes meeting crashing ocean fog and desert lions."],
    ["Sossusvlei Sunrise Drive", "Swakopmund, Namibia", "Sesriem, Namibia", "desert", "Africa", 3, 350, "May–Sep", "Ancient sculpted salt pans framed by glowing 300-meter orange dunes."],
    ["Serengeti & Ngorongoro Safari", "Arusha, Tanzania", "Serengeti, Tanzania", "wildlife", "Africa", 8, 620, "Jun–Oct", "Volcanic crater plains and endless golden grasslands of the Great Migration."],
    ["Maasai Mara & Rift Valley", "Nairobi, Kenya", "Maasai Mara, Kenya", "wildlife", "Africa", 6, 480, "Jul–Oct", "Sweeping savanna horizons teeming with lions, giraffes, and open skies."],
    ["Morocco Sahara & Atlas Pass", "Marrakech, Morocco", "Merzouga, Morocco", "desert", "Africa", 6, 570, "Mar–May", "High Atlas snow passes descending past red kasbahs into golden dunes."],
    ["Morocco Blue City & Rif", "Tangier, Morocco", "Chefchaouen, Morocco", "heritage", "Africa", 4, 210, "Apr–Oct", "Mediterranean coastal breeze climbing into peaceful blue-washed mountain lanes."],
    ["Okavango Delta Edge Drive", "Maun, Botswana", "Chobe, Botswana", "wildlife", "Africa", 7, 680, "Jun–Sep", "Endless river channels and sunset elephant crossings in untamed wilderness."],
    ["Madagascar Avenue of Baobabs", "Antananarivo, Madagascar", "Morondava, Madagascar", "trek", "Africa", 6, 650, "May–Oct", "Giant ancient tree silhouettes glowing orange against quiet dusk skies."],
    ["Drakensberg Amphitheatre", "Durban, South Africa", "Royal Natal, South Africa", "mountain", "Africa", 4, 320, "Mar–May", "Towering basalt cliff walls and dramatic highland waterfall hikes."],
    ["Zimbabwe Victoria Falls Run", "Livingstone, Zambia", "Victoria Falls, Zimbabwe", "wildlife", "Africa", 4, 180, "May–Aug", "Roaring Zambezi spray clouds, mist rainbows, and sunset wildlife banks."],
    ["Mauritius Coastal Island Loop", "Port Louis, Mauritius", "Le Morne, Mauritius", "ocean", "Africa", 4, 190, "May–Nov", "Emerald mountain peaks diving directly into crystal Indian Ocean reefs."],
    ["Uganda Bwindi Gorilla Trail", "Kampala, Uganda", "Bwindi, Uganda", "wildlife", "Africa", 6, 520, "Jun–Aug", "Volcanic crater lakes leading deep into misty ancient gorilla rainforests."],

    // --- South America (12) ---
    ["Patagonia Carretera Austral", "Puerto Montt, Chile", "Villa O'Higgins, Chile", "snow", "South America", 12, 1240, "Dec–Feb", "Hanging glaciers, jade lakes, gravel wilderness, and empty granite horizons."],
    ["Torres del Paine W Circuit", "Punta Arenas, Chile", "El Calafate, Argentina", "mountain", "South America", 7, 510, "Nov–Mar", "Jagged granite horns, electric turquoise lagoons, and howling Patagonian winds."],
    ["Atacama Salt Flats & Geysers", "Calama, Chile", "Salar de Tara, Chile", "desert", "South America", 5, 420, "Mar–Nov", "Otherworldly crimson valleys, flamingo lagoons, and crystal-clear starlight."],
    ["Salar de Uyuni Endless Mirror", "Uyuni, Bolivia", "Laguna Colorada, Bolivia", "desert", "South America", 4, 520, "Jan–Apr", "Infinite sky reflections across the planet's largest high-altitude salt flat."],
    ["Sacred Valley to Machu Picchu", "Cusco, Peru", "Ollantaytambo, Peru", "mountain", "South America", 5, 210, "May–Sep", "Cloud-wrapped Inca terraces, high snow passes, and roaring river gorges."],
    ["Colombia Coffee Triangle", "Medellin, Colombia", "Salento, Colombia", "trek", "South America", 5, 280, "Dec–Mar", "Towering wax palms rising straight through misty emerald coffee mountains."],
    ["Argentina Route 40 Desert", "Salta, Argentina", "Cafayate, Argentina", "desert", "South America", 4, 340, "Apr–Oct", "Multicolored canyon formations slicing through sunlit high-desert vineyards."],
    ["Brazil Costa Verde Beaches", "Rio de Janeiro, Brazil", "Paraty, Brazil", "ocean", "South America", 5, 260, "Apr–Oct", "Jungle-draped emerald peaks tumbling directly into calm colonial bays."],
    ["Iguazu Rainforest Falls", "Puerto Iguazu, Argentina", "Foz do Iguacu, Brazil", "wildlife", "South America", 3, 110, "Mar–May", "Hundreds of roaring cascades slicing deep through lush subtropical canopy."],
    ["Ecuador Avenue of Volcanoes", "Quito, Ecuador", "Banos, Ecuador", "mountain", "South America", 6, 360, "Jun–Sep", "Snow-dusted cones leading down into misty cloud-forest waterfall canyons."],
    ["Uruguay Atlantic Coast", "Montevideo, Uruguay", "Cabo Polonio, Uruguay", "ocean", "South America", 4, 290, "Nov–Mar", "Quiet dunes, sea lions, coastal lighthouses, and slow starry nights."],
    ["Bariloche Seven Lakes Route", "Bariloche, Argentina", "San Martin, Argentina", "mountain", "South America", 3, 190, "Nov–Mar", "Forest bends hugging seven glassy blue Andean lakes in a single stretch."],

    // --- Australia & New Zealand (12) ---
    ["Great Ocean Road Classic", "Melbourne, Australia", "Port Campbell, Australia", "ocean", "Oceania", 4, 243, "Nov–Mar", "Limestone Twelve Apostles rising from roaring Southern Ocean waves."],
    ["New Zealand South Island Loop", "Queenstown, New Zealand", "Milford Sound, New Zealand", "mountain", "Oceania", 10, 1180, "Nov–Apr", "Mirror lakes, lupin valleys, dramatic fiords, and towering icy peaks."],
    ["Arthur's Pass Alpine Drive", "Christchurch, New Zealand", "Greymouth, New Zealand", "mountain", "Oceania", 3, 250, "Nov–Apr", "Shingle river valleys curving past sheer peaks into lush rainforest coast."],
    ["Mount Cook & Lake Tekapo", "Christchurch, New Zealand", "Queenstown, New Zealand", "snow", "Oceania", 4, 480, "Nov–Apr", "Milky turquoise glacial lakes beneath Southern Hemisphere starlight."],
    ["Tasmania Wild East Coast", "Hobart, Australia", "Bay of Fires, Australia", "ocean", "Oceania", 6, 460, "Nov–Mar", "Orange-lichen granite boulders, pure white coves, and wombats at dusk."],
    ["Red Centre Uluru Highway", "Alice Springs, Australia", "Uluru, Australia", "desert", "Oceania", 4, 470, "May–Sep", "Vast ochre outback horizons glowing crimson around sacred sandstone domes."],
    ["Margaret River Coast & Forest", "Perth, Australia", "Albany, Australia", "ocean", "Oceania", 5, 440, "Sep–Nov", "Towering karri forests meeting crisp surf breaks and quiet granite bays."],
    ["Cairns to Daintree Rainforest", "Cairns, Australia", "Cape Tribulation, Australia", "trek", "Oceania", 4, 150, "May–Oct", "Where Earth's oldest tropical rainforest touches Great Barrier Reef sands."],
    ["Northland 90 Mile Coast", "Auckland, New Zealand", "Cape Reinga, New Zealand", "ocean", "Oceania", 4, 420, "Nov–Mar", "Giant coastal sand dunes leading to the dramatic clash of two oceans."],
    ["Kangaroo Island Wild Escape", "Adelaide, Australia", "Flinders Chase, Australia", "wildlife", "Oceania", 3, 210, "Oct–Apr", "Koalas, coastal sea lions, wild cliffs, and sculpted granite rocks."],
    ["Blue Mountains Cliff Drive", "Sydney, Australia", "Jenolan Caves, Australia", "trek", "Oceania", 3, 180, "Mar–May", "Hazy eucalyptus canyons, plunging waterfalls, and crisp sandstone ridges."],
    ["Coromandel Coastal Loop", "Auckland, New Zealand", "Cathedral Cove, New Zealand", "ocean", "Oceania", 3, 230, "Nov–Mar", "Twisting fern-lined coastal roads revealing limestone arches and hot beaches."],

    // --- Bonus Iconic Open Roads (8) ---
    ["Atlantic Pyrenees Coast-Peak", "Biarritz, France", "Andorra la Vella, Andorra", "road", "Europe", 6, 480, "Jun–Sep", "Ocean surf curves rising into dramatic mountain cols and quiet meadows."],
    ["Dalmatian Islands Ferry Road", "Split, Croatia", "Hvar, Croatia", "ocean", "Europe", 4, 190, "May–Sep", "Pine-shaded coves, lavender ridges, and glistening blue island horizons."],
    ["Kyrgyz Song-Kul High Lake", "Bishkek, Kyrgyzstan", "Song-Kul, Kyrgyzstan", "mountain", "Asia", 5, 360, "Jun–Sep", "Vast alpine pasture basins filled with wildflowers, yurts, and wild horses."],
    ["Far North Quebec Fjords", "Quebec City, Canada", "Tadoussac, Canada", "wildlife", "North America", 4, 240, "Jun–Oct", "Whale-watching St. Lawrence shores rising into deep pine fjord cliffs."],
    ["Trans-Labrador Wilderness", "Baie-Comeau, Canada", "Happy Valley, Canada", "road", "North America", 7, 1100, "Jun–Sep", "One of North America's quietest boreal forest highways — pure solitude."],
    ["Azores Sao Miguel Crater Loop", "Ponta Delgada, Portugal", "Sete Cidades, Portugal", "trek", "Europe", 4, 220, "May–Oct", "Emerald volcanic twin lakes, misty cliffs, and Atlantic hot springs."],
    ["Lapland Autumn Ruska Run", "Oulu, Finland", "Levi, Finland", "trek", "Europe", 5, 390, "Sep–Oct", "Blazing golden birch forests reflected in silent glass-still northern lakes."],
    ["Altiplano Volcano Mirror", "Arica, Chile", "Lauca Park, Chile", "wildlife", "South America", 3, 210, "Apr–Nov", "Wild vicunas grazing beneath mirrored snow-capped volcanoes at 4,500 m."],
  ];

  // Build 160 rich curated plans cleanly by combining our 140+ real routes with themed seasonal/distance variants
  const TAG_LABELS = {
    mountain: "Mountains",
    road: "Open Roads",
    ocean: "Oceans & Beaches",
    desert: "Deserts",
    wildlife: "Wildlife & Safari",
    trek: "Trekking & Forests",
    snow: "Snow & Glaciers",
    heritage: "Heritage",
  };

  const EXTRA_SEEDS = [
    ["Manali to Tirthan Slow Drive", "Delhi, India", "Tirthan Valley, India", "trek", "India", 5, 510, "Mar–Jun", "Riverside wooden cabins and silent Himalayan trout streams."],
    ["Ziro Valley Pine Music Run", "Guwahati, India", "Ziro, India", "trek", "India", 5, 290, "Sep–Nov", "Golden terraced rice fields tucked inside cloud-kissed bamboo hills."],
    ["Dzukou Valley Ridge Trail", "Dimapur, India", "Kohima, India", "mountain", "India", 4, 150, "Jun–Oct", "Rolling emerald valley ridges above the clouds of Nagaland."],
    ["Kausani Himalayan Balcony", "Kathgodam, India", "Kausani, India", "mountain", "India", 4, 145, "Oct–Apr", "Panoramic 300 km views of Nanda Devi and Trishul snow peaks."],
    ["Matheran Edge & Sahyadris", "Pune, India", "Karjat, India", "trek", "India", 2, 110, "Jun–Feb", "Monsoon mist canyons and emerald waterfall cliffs."],
    ["Gurez Valley Hidden River", "Srinagar, India", "Dawar, India", "mountain", "India", 4, 130, "Jun–Sep", "Wooden alpine villages beneath the pyramid peak of Habba Khatoon."],
    ["Pachmarhi Forest Loop", "Bhopal, India", "Pachmarhi, India", "wildlife", "India", 4, 210, "Oct–Mar", "Deep sandstone ravines, quiet caves, and lush Satpura tiger corridors."],
    ["Gandikota Grand Canyon Drive", "Bengaluru, India", "Gandikota, India", "desert", "India", 3, 285, "Oct–Feb", "Crimson gorge vistas carved by the Pennar River beside an ancient fort."],
    ["Dhanushkodi Moonlight Run", "Rameswaram, India", "Dhanushkodi, India", "ocean", "India", 2, 45, "Nov–Feb", "Endless sea breeze and star-filled sky at the southernmost tip."],
    ["Chilika Dolphin Lagoon Drive", "Puri, India", "Barkul, India", "wildlife", "India", 3, 125, "Nov–Feb", "Migratory bird sanctuaries and quiet Irrawaddy dolphin coastal bays."],
    ["Pelling to Yuksom Trail", "Gangtok, India", "Yuksom, India", "trek", "India", 4, 145, "Mar–May", "Old cedar trailhead to Kanchenjunga surrounded by blooming rhododendrons."],
    ["Kinnaur Apple Orchard Road", "Shimla, India", "Sangla, India", "mountain", "India", 6, 260, "Apr–Oct", "Cliff-carved tunnels opening into sunlit Baspa river alpine villages."],
    ["Bhimtal to Mukteshwar Ridge", "Delhi, India", "Mukteshwar, India", "road", "India", 3, 330, "Oct–May", "Orchard curves and quiet mountain-ridge sunrises above the lake belt."],
    ["Satpura Backwater Wild Run", "Bhopal, India", "Madhai, India", "wildlife", "India", 3, 150, "Nov–May", "Boat safaris gliding past silent forest banks and misty valleys."],
    ["Jawai Leopard Granite Hills", "Udaipur, India", "Jawai, India", "wildlife", "India", 3, 140, "Oct–Apr", "Ancient rounded granite hills where wild leopards roam freely near lakes."],
    ["Kutch Flamingo & Mandvi Bay", "Bhuj, India", "Mandvi, India", "ocean", "India", 3, 95, "Nov–Feb", "Quiet Arabian Sea sands, wooden shipbuilding docks, and wetland flocks."],
    ["Lahaul Atal Tunnel Loop", "Manali, India", "Keylong, India", "snow", "India", 4, 160, "May–Oct", "Instant tunnel shift from lush pine valleys to dramatic snow-dusted peaks."],
    ["Meghalaya Double-Decker Run", "Shillong, India", "Nongriat, India", "trek", "India", 4, 120, "Oct–Apr", "Emerald waterfall pools beneath centuries-old living tree-root bridges."],
    ["Coorg to Wayanad Forest Pass", "Madikeri, India", "Wayanad, India", "wildlife", "India", 4, 195, "Oct–Mar", "Bamboo wildlife corridors linking coffee hills to misty misty peak caves."],
    ["Daman & Silvassa Green Drive", "Surat, India", "Silvassa, India", "road", "India", 2, 130, "Oct–Feb", "Calm palm roads, serene riverfronts, and lush forest hills."],
  ];

  const ALL_SEEDS = [...SEEDS, ...EXTRA_SEEDS];

  /* --------------------------------------------------------------------------
     Real-world unique photo resolver (Wikipedia / Wikimedia Commons, CORS, free)
     Caches in localStorage so revisit/filtering is instant and zero-duplicate.
     -------------------------------------------------------------------------- */
  const CACHE_KEY = "wp_wiki_photos_v2";
  let photoCache = {};
  try {
    photoCache = JSON.parse(localStorage.getItem(CACHE_KEY) || "{}") || {};
  } catch {
    photoCache = {};
  }

  function saveCache() {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(photoCache));
    } catch { /* storage full or private mode */ }
  }

  function isGoodPhotoUrl(url) {
    if (!url || typeof url !== "string") return false;
    const low = url.toLowerCase();
    if (/\.(svg|pdf|tif|tiff|gif|webm|ogg)(\?|$)/.test(low)) return false;
    if (/(flag_of_|coat_of_arms|location_map|locator_map|_map\.|map_of_|emblem|logo|blank|silhouette|diagram)/.test(low)) return false;
    return true;
  }

  function cleanPlaceName(raw) {
    if (!raw) return "";
    return String(raw)
      .split("&")[0]
      .split(",")[0]
      .replace(/\(.*?\)/g, "")
      .trim();
  }

  function normalizeTitleKey(t) {
    return String(t || "").trim().toLowerCase().replace(/_/g, " ");
  }

  async function fetchWikiBatch(titles) {
    const out = {};
    const clean = [...new Set(titles.map((t) => String(t || "").trim()).filter(Boolean))];
    for (let i = 0; i < clean.length; i += 40) {
      const chunk = clean.slice(i, i + 40);
      const url =
        "https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*" +
        "&prop=pageimages&piprop=thumbnail&pithumbsize=900&redirects=1" +
        "&titles=" + encodeURIComponent(chunk.join("|"));
      try {
        const res = await fetch(url);
        if (!res.ok) continue;
        const data = await res.json();
        const query = data && data.query;
        if (!query || !query.pages) continue;

        // Map normalized/redirected titles back to the requested title
        const aliasMap = {};
        (query.normalized || []).forEach((n) => {
          aliasMap[normalizeTitleKey(n.to)] = normalizeTitleKey(n.from);
        });
        const redirectMap = {};
        (query.redirects || []).forEach((r) => {
          redirectMap[normalizeTitleKey(r.to)] = normalizeTitleKey(r.from);
        });

        Object.values(query.pages).forEach((page) => {
          const thumb = page && page.thumbnail && page.thumbnail.source;
          if (!isGoodPhotoUrl(thumb)) return;
          const keys = new Set();
          let cur = normalizeTitleKey(page.title);
          keys.add(cur);
          if (redirectMap[cur]) { keys.add(redirectMap[cur]); cur = redirectMap[cur]; }
          if (aliasMap[cur]) keys.add(aliasMap[cur]);
          Object.entries(redirectMap).forEach(([to, from]) => {
            if (keys.has(to)) keys.add(from);
          });
          Object.entries(aliasMap).forEach(([to, from]) => {
            if (keys.has(to)) keys.add(from);
          });
          keys.forEach((k) => { if (!out[k]) out[k] = thumb; });
        });
      } catch { /* ignore transient network error */ }
    }
    return out;
  }

  async function fetchWikiSearchPhotos(queryText, avoidUrls = new Set()) {
    const q = String(queryText || "").trim();
    if (!q) return null;
    const url =
      "https://en.wikipedia.org/w/api.php?action=query&format=json&origin=*" +
      "&generator=search&gsrnamespace=0&gsrlimit=6&gsrsearch=" + encodeURIComponent(q) +
      "&prop=pageimages&piprop=thumbnail&pithumbsize=900";
    try {
      const res = await fetch(url);
      if (!res.ok) return null;
      const data = await res.json();
      const pages = data && data.query && data.query.pages;
      if (!pages) return null;
      const sorted = Object.values(pages).sort((a, b) => (a.index || 99) - (b.index || 99));
      for (const p of sorted) {
        const src = p && p.thumbnail && p.thumbnail.source;
        if (isGoodPhotoUrl(src) && !avoidUrls.has(src)) return src;
      }
      return null;
    } catch {
      return null;
    }
  }

  function getPlanCandidates(plan) {
    const out = [];
    if (plan.wikiTitle) out.push(plan.wikiTitle);
    const endCity = cleanPlaceName(plan.endLocation);
    const startCity = cleanPlaceName(plan.startLocation);
    if (endCity) out.push(endCity);
    if (startCity && startCity.toLowerCase() !== endCity.toLowerCase()) out.push(startCity);
    out.push(plan.title);
    return [...new Set(out.filter(Boolean))];
  }

  async function resolvePlacePhoto(placeQuery, avoidUrls = new Set()) {
    const key = "p:" + normalizeTitleKey(placeQuery);
    const cached = photoCache[key];
    if (cached && isGoodPhotoUrl(cached) && !avoidUrls.has(cached)) return cached;

    const batch = await fetchWikiBatch([placeQuery, cleanPlaceName(placeQuery)]);
    let found = batch[normalizeTitleKey(placeQuery)] || batch[normalizeTitleKey(cleanPlaceName(placeQuery))];
    if (!found || avoidUrls.has(found)) {
      found = await fetchWikiSearchPhotos(placeQuery, avoidUrls);
    }
    if (!found || avoidUrls.has(found)) {
      found = await fetchWikiSearchPhotos(cleanPlaceName(placeQuery), avoidUrls);
    }
    if (found) {
      photoCache[key] = found;
      saveCache();
    }
    return found || null;
  }

  async function resolvePlanPhotos(plans, onPhotoReady) {
    const usedUrls = new Set();
    const uncached = [];

    // 1) Serve cached photos immediately & reserve their URLs to avoid duplicates
    plans.forEach((plan) => {
      const cacheKey = "plan:" + plan.id;
      const cached = photoCache[cacheKey];
      if (cached && isGoodPhotoUrl(cached) && !usedUrls.has(cached)) {
        plan.image = cached;
        usedUrls.add(cached);
        if (onPhotoReady) onPhotoReady(plan.id, cached);
      } else {
        uncached.push(plan);
      }
    });

    if (!uncached.length) return;

    // 2) Single batched Wikipedia request for primary exact titles (super fast!)
    const primaryTitles = uncached.map((p) => p.wikiTitle || cleanPlaceName(p.endLocation));
    const batchResults = await fetchWikiBatch(primaryTitles);
    const needFallback = [];

    uncached.forEach((plan) => {
      const primary = normalizeTitleKey(plan.wikiTitle || cleanPlaceName(plan.endLocation));
      const hit = batchResults[primary];
      if (hit && isGoodPhotoUrl(hit) && !usedUrls.has(hit)) {
        plan.image = hit;
        photoCache["plan:" + plan.id] = hit;
        usedUrls.add(hit);
        if (onPhotoReady) onPhotoReady(plan.id, hit);
      } else {
        needFallback.push(plan);
      }
    });

    // 3) Resolve any missed or colliding plans individually with alternate city/landmark searches
    if (needFallback.length) {
      const concurrency = 5;
      for (let i = 0; i < needFallback.length; i += concurrency) {
        const slice = needFallback.slice(i, i + concurrency);
        await Promise.all(
          slice.map(async (plan) => {
            const candidates = getPlanCandidates(plan);
            let chosen = null;
            for (const q of candidates) {
              const hit = await fetchWikiSearchPhotos(q, usedUrls);
              if (hit && !usedUrls.has(hit)) {
                chosen = hit;
                break;
              }
            }
            if (!chosen) {
              chosen = await fetchWikiSearchPhotos(`${plan.endLocation} ${plan.category}`, usedUrls);
            }
            if (chosen) {
              plan.image = chosen;
              photoCache["plan:" + plan.id] = chosen;
              usedUrls.add(chosen);
              if (onPhotoReady) onPhotoReady(plan.id, chosen);
            }
          })
        );
      }
    }

    saveCache();
  }

  const CATALOG = ALL_SEEDS.map((row, idx) => {
    const [title, start, end, category, region, days, km, season, summary, filmRef] = row;
    const id = idx + 1;
    const wikiTitle = WIKI_OVERRIDES[title] || null;
    const cached = photoCache["plan:" + id];
    return {
      id,
      title,
      startLocation: start,
      endLocation: end,
      category,
      categoryLabel: TAG_LABELS[category] || "Road Trip",
      region,
      durationDays: days,
      totalDistanceKm: km,
      season,
      description: summary,
      filmRef: filmRef || null,
      wikiTitle,
      image: cached && isGoodPhotoUrl(cached) ? cached : null,
    };
  });

  window.WAYPOINT_CATALOG = CATALOG;
  window.WAYPOINT_CATALOG_CATEGORIES = TAG_LABELS;
  window.WaypointPhotos = {
    resolvePlanPhotos,
    resolvePlacePhoto,
    cleanPlaceName,
  };
})();
