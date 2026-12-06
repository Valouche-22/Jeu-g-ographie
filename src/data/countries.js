// ============================================================================
// TERRA BREAKER 3D — 190 Sovereign Countries & Key Territories Database
// Every ISO-3 numeric ID matches Natural Earth 50m TopoJSON.
// Every ISO-2 code loads crisp HD flags via FlagCDN (zero Windows emoji bugs!).
// ============================================================================
(function (global) {
  'use strict';

  // Format: [id, iso2, name, capital, capLat, capLon, region, diff, mainBox?]
  const RAW_COUNTRIES = [
    // --- EUROPE ---
    ['250', 'fr', 'France', 'Paris', 48.8566, 2.3522, 'Europe', 1, [-5.5, 41.2, 9.8, 51.3]],
    ['276', 'de', 'Allemagne', 'Berlin', 52.52, 13.405, 'Europe', 1],
    ['380', 'it', 'Italie', 'Rome', 41.9028, 12.4964, 'Europe', 1],
    ['724', 'es', 'Espagne', 'Madrid', 40.4168, -3.7038, 'Europe', 1, [-9.5, 35.8, 4.5, 43.9]],
    ['620', 'pt', 'Portugal', 'Lisbonne', 38.7223, -9.1393, 'Europe', 1, [-9.6, 36.8, -6.1, 42.3]],
    ['826', 'gb', 'Royaume-Uni', 'Londres', 51.5074, -0.1278, 'Europe', 1, [-8.5, 49.8, 2.0, 61.0]],
    ['372', 'ie', 'Irlande', 'Dublin', 53.3498, -6.2603, 'Europe', 1],
    ['056', 'be', 'Belgique', 'Bruxelles', 50.8503, 4.3517, 'Europe', 1],
    ['528', 'nl', 'Pays-Bas', 'Amsterdam', 52.3676, 4.9041, 'Europe', 1, [3.2, 50.7, 7.3, 53.7]],
    ['442', 'lu', 'Luxembourg', 'Luxembourg', 49.6116, 6.1319, 'Europe', 2],
    ['756', 'ch', 'Suisse', 'Berne', 46.948, 7.4474, 'Europe', 1],
    ['040', 'at', 'Autriche', 'Vienne', 48.2082, 16.3738, 'Europe', 2],
    ['616', 'pl', 'Pologne', 'Varsovie', 52.2297, 21.0122, 'Europe', 1],
    ['203', 'cz', 'Tchéquie', 'Prague', 50.0755, 14.4378, 'Europe', 2],
    ['703', 'sk', 'Slovaquie', 'Bratislava', 48.1486, 17.1077, 'Europe', 2],
    ['348', 'hu', 'Hongrie', 'Budapest', 47.4979, 19.0402, 'Europe', 2],
    ['642', 'ro', 'Roumanie', 'Bucarest', 44.4268, 26.1025, 'Europe', 2],
    ['100', 'bg', 'Bulgarie', 'Sofia', 42.6977, 23.3219, 'Europe', 2],
    ['300', 'gr', 'Grèce', 'Athènes', 37.9838, 23.7275, 'Europe', 1],
    ['208', 'dk', 'Danemark', 'Copenhague', 55.6761, 12.5683, 'Europe', 2, [7.9, 54.5, 15.3, 57.8]],
    ['578', 'no', 'Norvège', 'Oslo', 59.9139, 10.7522, 'Europe', 1, [4.2, 57.8, 31.5, 71.5]],
    ['752', 'se', 'Suède', 'Stockholm', 59.3293, 18.0686, 'Europe', 1],
    ['246', 'fi', 'Finlande', 'Helsinki', 60.1699, 24.9384, 'Europe', 1],
    ['352', 'is', 'Islande', 'Reykjavik', 64.1466, -21.9426, 'Europe', 1],
    ['804', 'ua', 'Ukraine', 'Kiev', 50.4501, 30.5234, 'Europe', 1],
    ['112', 'by', 'Biélorussie', 'Minsk', 53.9006, 27.559, 'Europe', 2],
    ['233', 'ee', 'Estonie', 'Tallinn', 59.437, 24.7536, 'Europe', 2],
    ['428', 'lv', 'Lettonie', 'Riga', 56.9496, 24.1052, 'Europe', 2],
    ['440', 'lt', 'Lituanie', 'Vilnius', 54.6872, 25.2797, 'Europe', 2],
    ['498', 'md', 'Moldavie', 'Chișinău', 47.0105, 28.8638, 'Europe', 3],
    ['191', 'hr', 'Croatie', 'Zagreb', 45.815, 15.9819, 'Europe', 2],
    ['705', 'si', 'Slovénie', 'Ljubljana', 46.0569, 14.5058, 'Europe', 3],
    ['070', 'ba', 'Bosnie-Herzégovine', 'Sarajevo', 43.8563, 18.4131, 'Europe', 3],
    ['688', 'rs', 'Serbie', 'Belgrade', 44.7866, 20.4489, 'Europe', 2],
    ['499', 'me', 'Monténégro', 'Podgorica', 42.4304, 19.2594, 'Europe', 3],
    ['008', 'al', 'Albanie', 'Tirana', 41.3275, 19.8187, 'Europe', 3],
    ['807', 'mk', 'Macédoine du Nord', 'Skopje', 41.9981, 21.4254, 'Europe', 3],
    ['196', 'cy', 'Chypre', 'Nicosie', 35.1856, 33.3823, 'Europe', 2],
    ['470', 'mt', 'Malte', 'La Valette', 35.8989, 14.5146, 'Europe', 3],
    ['020', 'ad', 'Andorre', 'Andorre-la-Vieille', 42.5063, 1.5218, 'Europe', 3],
    ['492', 'mc', 'Monaco', 'Monaco', 43.7384, 7.4246, 'Europe', 3],
    ['438', 'li', 'Liechtenstein', 'Vaduz', 47.141, 9.5209, 'Europe', 4],
    ['674', 'sm', 'Saint-Marin', 'Saint-Marin', 43.9424, 12.4578, 'Europe', 4],
    ['336', 'va', 'Vatican', 'Cité du Vatican', 41.9029, 12.4534, 'Europe', 3],
    ['643', 'ru', 'Russie', 'Moscou', 55.7558, 37.6173, 'Europe', 1],

    // --- AMÉRIQUE DU NORD & CARAÏBES ---
    ['840', 'us', 'États-Unis', 'Washington D.C.', 38.9072, -77.0369, 'Amérique du Nord', 1, [-125, 24.5, -66.5, 49.5]],
    ['124', 'ca', 'Canada', 'Ottawa', 45.4215, -75.6972, 'Amérique du Nord', 1],
    ['484', 'mx', 'Mexique', 'Mexico', 19.4326, -99.1332, 'Amérique du Nord', 1],
    ['304', 'gl', 'Groenland', 'Nuuk', 64.1835, -51.7216, 'Amérique du Nord', 1],
    ['192', 'cu', 'Cuba', 'La Havane', 23.1136, -82.3666, 'Amérique du Nord', 1],
    ['388', 'jm', 'Jamaïque', 'Kingston', 17.9714, -76.7931, 'Amérique du Nord', 2],
    ['332', 'ht', 'Haïti', 'Port-au-Prince', 18.5944, -72.3074, 'Amérique du Nord', 2],
    ['214', 'do', 'République Dominicaine', 'Saint-Domingue', 18.4861, -69.9312, 'Amérique du Nord', 2],
    ['044', 'bs', 'Bahamas', 'Nassau', 25.0443, -77.3504, 'Amérique du Nord', 2],
    ['320', 'gt', 'Guatemala', 'Guatemala', 14.6349, -90.5069, 'Amérique du Nord', 2],
    ['084', 'bz', 'Belize', 'Belmopan', 17.251, -88.759, 'Amérique du Nord', 3],
    ['340', 'hn', 'Honduras', 'Tegucigalpa', 14.0723, -87.1921, 'Amérique du Nord', 3],
    ['222', 'sv', 'Salvador', 'San Salvador', 13.6929, -89.2182, 'Amérique du Nord', 3],
    ['558', 'ni', 'Nicaragua', 'Managua', 12.115, -86.2362, 'Amérique du Nord', 3],
    ['188', 'cr', 'Costa Rica', 'San José', 9.9281, -84.0907, 'Amérique du Nord', 2],
    ['591', 'pa', 'Panama', 'Panama', 8.9824, -79.5199, 'Amérique du Nord', 2],
    ['780', 'tt', 'Trinité-et-Tobago', 'Port-d\'Espagne', 10.6549, -61.5019, 'Amérique du Nord', 3],
    ['052', 'bb', 'Barbade', 'Bridgetown', 13.1132, -59.5988, 'Amérique du Nord', 4],
    ['662', 'lc', 'Sainte-Lucie', 'Castries', 14.0101, -60.9875, 'Amérique du Nord', 4],
    ['308', 'gd', 'Grenade', 'Saint-Georges', 12.0561, -61.7488, 'Amérique du Nord', 4],
    ['212', 'dm', 'Dominique', 'Roseau', 15.3092, -61.3794, 'Amérique du Nord', 4],
    ['028', 'ag', 'Antigua-et-Barbuda', 'Saint John\'s', 17.1274, -61.8468, 'Amérique du Nord', 4],
    ['659', 'kn', 'Saint-Christophe-et-Niévès', 'Basseterre', 17.3026, -62.7177, 'Amérique du Nord', 4],
    ['670', 'vc', 'Saint-Vincent-et-les-Grenadines', 'Kingstown', 13.1587, -61.2248, 'Amérique du Nord', 4],

    // --- AMÉRIQUE DU SUD ---
    ['076', 'br', 'Brésil', 'Brasilia', -15.7975, -47.8919, 'Amérique du Sud', 1],
    ['032', 'ar', 'Argentine', 'Buenos Aires', -34.6037, -58.3816, 'Amérique du Sud', 1],
    ['152', 'cl', 'Chili', 'Santiago', -33.4489, -70.6693, 'Amérique du Sud', 1, [-76, -56, -66, -17]],
    ['604', 'pe', 'Pérou', 'Lima', -12.0464, -77.0428, 'Amérique du Sud', 1],
    ['170', 'co', 'Colombie', 'Bogota', 4.711, -74.0721, 'Amérique du Sud', 1],
    ['862', 've', 'Venezuela', 'Caracas', 10.4806, -66.9036, 'Amérique du Sud', 2],
    ['218', 'ec', 'Équateur', 'Quito', -0.1807, -78.4678, 'Amérique du Sud', 2, [-81.2, -5.2, -75.0, 1.8]],
    ['068', 'bo', 'Bolivie', 'La Paz / Sucre', -16.4897, -68.1193, 'Amérique du Sud', 2],
    ['600', 'py', 'Paraguay', 'Asuncion', -25.2637, -57.5759, 'Amérique du Sud', 2],
    ['858', 'uy', 'Uruguay', 'Montevideo', -34.9011, -56.1645, 'Amérique du Sud', 2],
    ['328', 'gy', 'Guyana', 'Georgetown', 6.8013, -58.1551, 'Amérique du Sud', 3],
    ['740', 'sr', 'Suriname', 'Paramaribo', 5.852, -55.2038, 'Amérique du Sud', 3],

    // --- ASIE ---
    ['156', 'cn', 'Chine', 'Pékin', 39.9042, 116.4074, 'Asie', 1],
    ['392', 'jp', 'Japon', 'Tokyo', 35.6762, 139.6503, 'Asie', 1],
    ['356', 'in', 'Inde', 'New Delhi', 28.6139, 77.209, 'Asie', 1],
    ['410', 'kr', 'Corée du Sud', 'Séoul', 37.5665, 126.978, 'Asie', 1],
    ['408', 'kp', 'Corée du Nord', 'Pyongyang', 39.0392, 125.7625, 'Asie', 2],
    ['158', 'tw', 'Taïwan', 'Taipei', 25.033, 121.5654, 'Asie', 2],
    ['496', 'mn', 'Mongolie', 'Oulan-Bator', 47.8864, 106.9057, 'Asie', 2],
    ['764', 'th', 'Thaïlande', 'Bangkok', 13.7563, 100.5018, 'Asie', 1],
    ['704', 'vn', 'Viêt Nam', 'Hanoï', 21.0285, 105.8542, 'Asie', 2],
    ['360', 'id', 'Indonésie', 'Jakarta', -6.2088, 106.8456, 'Asie', 1],
    ['608', 'ph', 'Philippines', 'Manille', 14.5995, 120.9842, 'Asie', 2],
    ['458', 'my', 'Malaisie', 'Kuala Lumpur', 3.139, 101.6869, 'Asie', 2],
    ['702', 'sg', 'Singapour', 'Singapour', 1.3521, 103.8198, 'Asie', 2],
    ['116', 'kh', 'Cambodge', 'Phnom Penh', 11.5564, 104.9282, 'Asie', 2],
    ['418', 'la', 'Laos', 'Vientiane', 17.9757, 102.6331, 'Asie', 3],
    ['104', 'mm', 'Birmanie (Myanmar)', 'Naypyidaw', 19.7633, 96.0785, 'Asie', 2],
    ['096', 'bn', 'Brunei', 'Bandar Seri Begawan', 4.9031, 114.9398, 'Asie', 4],
    ['626', 'tl', 'Timor oriental', 'Dili', -8.5569, 125.5603, 'Asie', 4],
    ['586', 'pk', 'Pakistan', 'Islamabad', 33.6844, 73.0479, 'Asie', 2],
    ['050', 'bd', 'Bangladesh', 'Dacca', 23.8103, 90.4125, 'Asie', 2],
    ['144', 'lk', 'Sri Lanka', 'Colombo / Sri Jayawardenepura', 6.9271, 79.8612, 'Asie', 2],
    ['524', 'np', 'Népal', 'Katmandou', 27.7172, 85.324, 'Asie', 2],
    ['064', 'bt', 'Bhoutan', 'Thimphou', 27.4728, 89.639, 'Asie', 3],
    ['462', 'mv', 'Maldives', 'Malé', 4.1755, 73.5093, 'Asie', 3],
    ['004', 'af', 'Afghanistan', 'Kaboul', 34.5553, 69.2075, 'Asie', 2],
    ['398', 'kz', 'Kazakhstan', 'Astana', 51.1694, 71.4491, 'Asie', 2],
    ['860', 'uz', 'Ouzbékistan', 'Tachkent', 41.2995, 69.2401, 'Asie', 3],
    ['795', 'tm', 'Turkménistan', 'Achgabat', 37.9601, 58.3261, 'Asie', 3],
    ['417', 'kg', 'Kirghizistan', 'Bichkek', 42.8746, 74.5698, 'Asie', 4],
    ['762', 'tj', 'Tadjikistan', 'Douchanbé', 38.5598, 68.787, 'Asie', 4],

    // --- MOYEN-ORIENT & CAUCASE ---
    ['792', 'tr', 'Turquie', 'Ankara', 39.9334, 32.8597, 'Moyen-Orient', 1],
    ['364', 'ir', 'Iran', 'Téhéran', 35.6892, 51.389, 'Moyen-Orient', 1],
    ['368', 'iq', 'Irak', 'Bagdad', 33.3152, 44.3661, 'Moyen-Orient', 2],
    ['682', 'sa', 'Arabie saoudite', 'Riyad', 24.7136, 46.6753, 'Moyen-Orient', 1],
    ['784', 'ae', 'Émirats arabes unis', 'Abou Dabi', 24.4539, 54.3773, 'Moyen-Orient', 2],
    ['634', 'qa', 'Qatar', 'Doha', 25.2854, 51.531, 'Moyen-Orient', 2],
    ['414', 'kw', 'Koweït', 'Koweït', 29.3759, 47.9774, 'Moyen-Orient', 3],
    ['048', 'bh', 'Bahreïn', 'Manama', 26.2285, 50.586, 'Moyen-Orient', 4],
    ['512', 'om', 'Oman', 'Mascate', 23.588, 58.3829, 'Moyen-Orient', 3],
    ['887', 'ye', 'Yémen', 'Sanaa', 15.3694, 44.191, 'Moyen-Orient', 2],
    ['400', 'jo', 'Jordanie', 'Amman', 31.9454, 35.9284, 'Moyen-Orient', 2],
    ['760', 'sy', 'Syrie', 'Damas', 33.5138, 36.2765, 'Moyen-Orient', 2],
    ['422', 'lb', 'Liban', 'Beyrouth', 33.8938, 35.5018, 'Moyen-Orient', 2],
    ['376', 'il', 'Israël', 'Jérusalem / Tel-Aviv', 31.7683, 35.2137, 'Moyen-Orient', 2],
    ['275', 'ps', 'Palestine', 'Ramallah / Jérusalem-Est', 31.9038, 35.2034, 'Moyen-Orient', 3],
    ['268', 'ge', 'Géorgie', 'Tbilissi', 41.7151, 44.8271, 'Moyen-Orient', 3],
    ['051', 'am', 'Arménie', 'Erevan', 40.1792, 44.4991, 'Moyen-Orient', 3],
    ['031', 'az', 'Azerbaïdjan', 'Bakou', 40.4093, 49.8671, 'Moyen-Orient', 3],

    // --- AFRIQUE ---
    ['818', 'eg', 'Égypte', 'Le Caire', 30.0444, 31.2357, 'Afrique', 1],
    ['504', 'ma', 'Maroc', 'Rabat', 34.0209, -6.8416, 'Afrique', 1],
    ['012', 'dz', 'Algérie', 'Alger', 36.7538, 3.0588, 'Afrique', 1],
    ['788', 'tn', 'Tunisie', 'Tunis', 36.8065, 10.1815, 'Afrique', 1],
    ['434', 'ly', 'Libye', 'Tripoli', 32.8872, 13.1913, 'Afrique', 2],
    ['710', 'za', 'Afrique du Sud', 'Pretoria / Le Cap', -25.7479, 28.2293, 'Afrique', 1],
    ['450', 'mg', 'Madagascar', 'Antananarivo', -18.8792, 47.5079, 'Afrique', 1],
    ['566', 'ng', 'Nigeria', 'Abuja', 9.0765, 7.3986, 'Afrique', 2],
    ['404', 'ke', 'Kenya', 'Nairobi', -1.2921, 36.8219, 'Afrique', 2],
    ['231', 'et', 'Éthiopie', 'Addis-Abeba', 9.03, 38.74, 'Afrique', 2],
    ['834', 'tz', 'Tanzanie', 'Dodoma', -6.163, 35.7516, 'Afrique', 2],
    ['686', 'sn', 'Sénégal', 'Dakar', 14.7167, -17.4677, 'Afrique', 2],
    ['384', 'ci', 'Côte d\'Ivoire', 'Yamoussoukro', 6.8276, -5.2893, 'Afrique', 2],
    ['288', 'gh', 'Ghana', 'Accra', 5.6037, -0.187, 'Afrique', 2],
    ['120', 'cm', 'Cameroun', 'Yaoundé', 3.848, 11.5021, 'Afrique', 2],
    ['180', 'cd', 'Rép. dém. du Congo', 'Kinshasa', -4.4419, 15.2663, 'Afrique', 2],
    ['178', 'cg', 'République du Congo', 'Brazzaville', -4.2634, 15.2429, 'Afrique', 3],
    ['024', 'ao', 'Angola', 'Luanda', -8.839, 13.2894, 'Afrique', 2],
    ['516', 'na', 'Namibie', 'Windhoek', -22.5609, 17.0658, 'Afrique', 2],
    ['072', 'bw', 'Botswana', 'Gaborone', -24.6282, 25.9231, 'Afrique', 3],
    ['716', 'zw', 'Zimbabwe', 'Harare', -17.8252, 31.0335, 'Afrique', 3],
    ['508', 'mz', 'Mozambique', 'Maputo', -25.9692, 32.5732, 'Afrique', 2],
    ['894', 'zm', 'Zambie', 'Lusaka', -15.3875, 28.3228, 'Afrique', 3],
    ['454', 'mw', 'Malawi', 'Lilongwe', -13.9626, 33.7741, 'Afrique', 3],
    ['800', 'ug', 'Ouganda', 'Kampala', 0.3476, 32.5825, 'Afrique', 3],
    ['646', 'rw', 'Rwanda', 'Kigali', -1.9441, 30.0619, 'Afrique', 3],
    ['108', 'bi', 'Burundi', 'Gitega', -3.4271, 29.9246, 'Afrique', 4],
    ['706', 'so', 'Somalie', 'Mogadiscio', 2.0469, 45.3182, 'Afrique', 2],
    ['262', 'dj', 'Djibouti', 'Djibouti', 11.5886, 43.1456, 'Afrique', 3],
    ['232', 'er', 'Érythrée', 'Asmara', 15.3229, 38.9251, 'Afrique', 3],
    ['729', 'sd', 'Soudan', 'Khartoum', 15.5007, 32.5599, 'Afrique', 2],
    ['728', 'ss', 'Soudan du Sud', 'Djouba', 4.8594, 31.5713, 'Afrique', 3],
    ['148', 'td', 'Tchad', 'N\'Djaména', 12.1348, 15.0557, 'Afrique', 3],
    ['562', 'ne', 'Niger', 'Niamey', 13.5116, 2.1254, 'Afrique', 3],
    ['466', 'ml', 'Mali', 'Bamako', 12.6392, -8.0029, 'Afrique', 2],
    ['478', 'mr', 'Mauritanie', 'Nouakchott', 18.0735, -15.9582, 'Afrique', 3],
    ['854', 'bf', 'Burkina Faso', 'Ouagadougou', 12.3714, -1.5197, 'Afrique', 3],
    ['204', 'bj', 'Bénin', 'Porto-Novo', 6.4969, 2.6289, 'Afrique', 3],
    ['768', 'tg', 'Togo', 'Lomé', 6.1256, 1.2254, 'Afrique', 3],
    ['324', 'gn', 'Guinée', 'Conakry', 9.6412, -13.5784, 'Afrique', 3],
    ['624', 'gw', 'Guinée-Bissau', 'Bissau', 11.8636, -15.5977, 'Afrique', 4],
    ['270', 'gm', 'Gambie', 'Banjul', 13.4549, -16.579, 'Afrique', 4],
    ['694', 'sl', 'Sierra Leone', 'Freetown', 8.4657, -13.2317, 'Afrique', 3],
    ['430', 'lr', 'Liberia', 'Monrovia', 6.3156, -10.8074, 'Afrique', 3],
    ['140', 'cf', 'Centrafrique', 'Bangui', 4.3947, 18.5582, 'Afrique', 3],
    ['266', 'ga', 'Gabon', 'Libreville', 0.4162, 9.4673, 'Afrique', 3],
    ['226', 'gq', 'Guinée équatoriale', 'Malabo', 3.7504, 8.7371, 'Afrique', 4],
    ['678', 'st', 'Sao Tomé-et-Principe', 'São Tomé', 0.3365, 6.7273, 'Afrique', 4],
    ['132', 'cv', 'Cap-Vert', 'Praia', 14.933, -23.5133, 'Afrique', 3],
    ['426', 'ls', 'Lesotho', 'Maseru', -29.3151, 27.4869, 'Afrique', 4],
    ['748', 'sz', 'Eswatini', 'Mbabane', -26.3054, 31.1367, 'Afrique', 4],
    ['480', 'mu', 'Maurice', 'Port-Louis', -20.1609, 57.5012, 'Afrique', 3],
    ['690', 'sc', 'Seychelles', 'Victoria', -4.6191, 55.4513, 'Afrique', 4],
    ['174', 'km', 'Comores', 'Moroni', -11.7172, 43.2473, 'Afrique', 4],

    // --- OCÉANIE ---
    ['036', 'au', 'Australie', 'Canberra', -35.2809, 149.13, 'Océanie', 1],
    ['554', 'nz', 'Nouvelle-Zélande', 'Wellington', -41.2865, 174.7762, 'Océanie', 1],
    ['598', 'pg', 'Papouasie-Nouvelle-Guinée', 'Port Moresby', -9.4438, 147.1803, 'Océanie', 2],
    ['242', 'fj', 'Fidji', 'Suva', -18.1416, 178.4419, 'Océanie', 3],
    ['090', 'sb', 'Îles Salomon', 'Honiara', -9.4456, 159.9729, 'Océanie', 4],
    ['548', 'vu', 'Vanuatu', 'Port-Vila', -17.7333, 168.3273, 'Océanie', 4],
    ['882', 'ws', 'Samoa', 'Apia', -13.8333, -171.7667, 'Océanie', 4],
    ['776', 'to', 'Tonga', 'Nuku\'alofa', -21.1393, -175.2049, 'Océanie', 4],
    ['585', 'pw', 'Palaos', 'Ngerulmud', 7.5006, 134.6242, 'Océanie', 4],
    ['583', 'fm', 'Micronésie', 'Palikir', 6.9248, 158.1611, 'Océanie', 4],
    ['584', 'mh', 'Îles Marshall', 'Majuro', 7.0897, 171.3803, 'Océanie', 4],
    ['296', 'ki', 'Kiribati', 'Tarawa-Sud', 1.329, 172.979, 'Océanie', 4],
    ['520', 'nr', 'Nauru', 'Yaren', -0.5477, 166.9209, 'Océanie', 4],
    ['540', 'nc', 'Nouvelle-Calédonie', 'Nouméa', -22.2758, 166.458, 'Océanie', 3]
  ];

  const COUNTRIES = RAW_COUNTRIES.map((c) => ({
    id: c[0],
    iso2: c[1],
    name: c[2],
    capital: c[3],
    capLat: c[4],
    capLon: c[5],
    region: c[6],
    diff: c[7],
    mainBox: c[8] || null
  }));

  const COUNTRIES_BY_ID = new Map();
  for (const c of COUNTRIES) {
    COUNTRIES_BY_ID.set(c.id, c);
  }

  function getFlagUrl(iso2, width = 320) {
    const code = String(iso2 || '').trim().toLowerCase();
    return `https://flagcdn.com/w${width}/${code}.png`;
  }

  function getFlagFallbackUrl(iso2) {
    const code = String(iso2 || '').trim().toLowerCase();
    return `https://cdn.jsdelivr.net/gh/lipis/flag-icons@7.2.3/flags/4x3/${code}.svg`;
  }

  function getFlagEmoji(iso2) {
    const code = String(iso2 || '').trim().toUpperCase();
    if (!/^[A-Z]{2}$/.test(code)) return '🏳️';
    return String.fromCodePoint(0x1f1e6 + code.charCodeAt(0) - 65, 0x1f1e6 + code.charCodeAt(1) - 65);
  }

  function isMobileFlagEnv() {
    if (global.TBNetwork && global.TBNetwork.isMobileDevice && global.TBNetwork.isMobileDevice()) return true;
    return typeof document !== 'undefined' && Boolean(document.body && document.body.classList.contains('tb-mobile'));
  }

  function renderFlagHtml(iso2, opts = {}) {
    const code = String(iso2 || '').trim().toLowerCase();
    const width = opts.width || 80;
    const cls = opts.className || 'tb-flag-img';
    const alt = opts.alt || '';
    if (opts.preferEmojiOnMobile && isMobileFlagEnv()) {
      return `<span class="tb-flag-emoji ${cls}-emoji" aria-hidden="true">${getFlagEmoji(code)}</span>`;
    }
    const primary = getFlagUrl(code, width);
    const fallback = getFlagFallbackUrl(code);
    return `<img class="${cls}" src="${primary}" alt="${alt}" loading="lazy" referrerpolicy="no-referrer" onerror="if(!this.dataset.fb){this.dataset.fb='1';this.src='${fallback}';}else{this.style.display='none';}" />`;
  }

  global.TBCountries = {
    LIST: COUNTRIES,
    BY_ID: COUNTRIES_BY_ID,
    getFlagUrl,
    getFlagFallbackUrl,
    getFlagEmoji,
    renderFlagHtml
  };
})(typeof window !== 'undefined' ? window : globalThis);
