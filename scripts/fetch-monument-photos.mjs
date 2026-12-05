// Build-time helper: fetches verified Wikimedia Commons thumbnail URLs via Wikipedia REST API
// and generates src/data/monuments.js with 0 broken image links.
import https from 'node:https';
import fs from 'node:fs';

const MONUMENT_SPECS = [
  // [id, title, wikiEnOrFr, lang, countryId, lat, lon, diff, kind, clue, mysteryCaption]
  // kind: 'MONUMENT' | 'MERVEILLE' | 'PHOTO_MYSTERE'
  ['tour-eiffel', 'Tour Eiffel', 'Tour_Eiffel', 'fr', '250', 48.8584, 2.2945, 1, 'MONUMENT', 'Symbole en fer puddlé construit pour l\'Exposition universelle de 1889.', 'Une dame de fer surplombant un fleuve européen.'],
  ['mont-saint-michel', 'Mont-Saint-Michel', 'Mont-Saint-Michel', 'fr', '250', 48.6361, -1.5115, 1, 'MONUMENT', 'Abbaye médiévale posée sur un îlot rocheux soumis aux plus grandes marées d\'Europe.', 'Une citadelle abbatiale isolée par la marée.'],
  ['colisee', 'Le Colisée', 'Colisée', 'fr', '380', 41.8902, 12.4922, 1, 'MONUMENT', 'Plus grand amphithéâtre jamais construit sous l\'Empire romain.', 'Des arènes antiques aux arches de travertin.'],
  ['tour-pise', 'Tour de Pise', 'Tour_de_Pise', 'fr', '380', 43.723, 10.3966, 1, 'MONUMENT', 'Campanile en marbre blanc célèbre dans le monde entier pour son inclinaison.', 'Un clocher penché au cœur de la Toscane.'],
  ['sagrada-familia', 'Sagrada Família', 'Sagrada_Família', 'fr', '724', 41.4036, 2.1744, 1, 'MONUMENT', 'Basilique monumentale conçue par Antoni Gaudí, toujours en construction.', 'Des tours organiques sculptées vers le ciel méditerranéen.'],
  ['alhambra', 'L\'Alhambra de Grenade', 'Alhambra_(Grenade)', 'fr', '724', 37.1761, -3.5881, 2, 'MONUMENT', 'Palais-forteresse nasride, joyau de l\'architecture islamique en Andalousie.', 'Des palais rouges adossés aux sommets enneigés de la Sierra.'],
  ['acropole', 'Acropole d\'Athènes', 'Parthénon', 'fr', '300', 37.9715, 23.7257, 1, 'MONUMENT', 'Temple dorique dédié à Athéna dominant la capitale grecque.', 'Des colonnes antiques perchées sur un rocher sacré.'],
  ['santorin', 'Falaises de Santorin (Oia)', 'Oia,_Greece', 'en', '300', 36.4618, 25.3753, 1, 'PHOTO_MYSTERE', 'Maisons blanches et dômes bleus accrochés à une caldeira volcanique de la mer Égée.', 'Coupoles bleu cobalt et chaux blanche face à une caldeira.'],
  ['meteores', 'Monastères des Météores', 'Météores', 'fr', '300', 39.7217, 21.6306, 3, 'MONUMENT', 'Monastères orthodoxes perchés au sommet d\'impressionnants pitons rocheux en Thessalie.', 'Des sanctuaires suspendus au sommet de colonnes de grès.'],
  ['neuschwanstein', 'Château de Neuschwanstein', 'Château_de_Neuschwanstein', 'fr', '276', 47.5576, 10.7498, 2, 'MONUMENT', 'Château féerique bavarois bâti par Louis II au XIXe siècle, inspirateur de Disney.', 'Un château de conte de fées niché dans les Alpes bavaroises.'],
  ['brandebourg', 'Porte de Brandebourg', 'Porte_de_Brandebourg', 'fr', '276', 52.5163, 13.3777, 1, 'MONUMENT', 'Arc de triomphe néoclassique surmonté d\'un quadrige, symbole de réunification.', 'Un quadrige de bronze couronnant douze colonnes doriques.'],
  ['big-ben', 'Big Ben & Palais de Westminster', 'Big_Ben', 'fr', '826', 51.5007, -0.1246, 1, 'MONUMENT', 'Tour horloge néogothique dominant la Tamise.', 'Une horloge géante et des flèches gothiques au bord d\'un fleuve.'],
  ['stonehenge', 'Stonehenge', 'Stonehenge', 'fr', '826', 51.1789, -1.8262, 1, 'MONUMENT', 'Cercle mégalithique préhistorique aligné sur les solstices.', 'Des monolithes néolithiques dressés dans la plaine.'],
  ['giants-causeway', 'Chaussée des Géants', 'Chaussée_des_Géants', 'fr', '826', 55.2408, -6.5116, 2, 'MERVEILLE', 'Formation volcanique de 40 000 colonnes hexagonales de basalte sur la côte d\'Irlande du Nord.', 'Un pavage naturel d\'orgues basaltiques plongeant dans l\'Atlantique.'],
  ['cliffs-moher', 'Falaises de Moher', 'Falaises_de_Moher', 'fr', '372', 52.9715, -9.4309, 2, 'MERVEILLE', 'Parois vertigineuses de 214 m surplombant l\'océan Atlantique à l\'ouest de l\'Irlande.', 'Une muraille de schiste noir battue par les vagues atlantiques.'],
  ['atomium', 'L\'Atomium', 'Atomium', 'fr', '056', 50.8949, 4.3415, 2, 'MONUMENT', 'Structure futuriste de 9 sphères représentant un cristal de fer agrandi 165 milliards de fois.', 'Neuf sphères d\'acier inoxydable héritées de l\'Expo 58.'],
  ['kinderdijk', 'Moulins de Kinderdijk', 'Kinderdijk', 'fr', '528', 51.883, 4.633, 2, 'PHOTO_MYSTERE', 'Réseau historique de 19 moulins à vent drainant les polders sous le niveau de la mer.', 'Une rangée de moulins traditionnels bordant un canal de polder.'],
  ['cervin', 'Le Cervin (Matterhorn)', 'Cervin', 'fr', '756', 45.9763, 7.6586, 2, 'MERVEILLE', 'Sommet pyramidal emblématique culminant à 4 478 m entre la Suisse et l\'Italie.', 'Une pyramide de roche et de glace reconnaissable entre mille.'],
  ['hallstatt', 'Village de Hallstatt', 'Hallstatt', 'fr', '040', 47.5622, 13.6493, 2, 'PHOTO_MYSTERE', 'Village alpin autrichien adossé à un lac glaciaire et aux plus anciennes mines de sel.', 'Un clocher effilé reflété dans un lac encaissé entre deux montagnes.'],
  ['pont-charles', 'Pont Charles de Prague', 'Pont_Charles', 'fr', '203', 50.0865, 14.4114, 2, 'MONUMENT', 'Pont gothique médiéval bordé de 30 statues baroques franchissant la Vltava.', 'Un pont de pierre gardé par une tour gothique et des statues sombres.'],
  ['parlement-budapest', 'Parlement de Budapest', 'Parlement_hongrois', 'fr', '348', 47.5071, 19.0457, 2, 'MONUMENT', 'Chef-d\'œuvre néogothique monumental reflété dans les eaux du Danube.', 'Une façade symétrique couronnée d\'un dôme rouge au bord du Danube.'],
  ['dubrovnik', 'Remparts de Dubrovnik', 'Dubrovnik', 'fr', '191', 42.6412, 18.108, 2, 'PHOTO_MYSTERE', 'Cité fortifiée aux toits de terre cuite baignée par la mer Adriatique.', 'Des murailles calcaires et des toits ocre surplombant l\'Adriatique.'],
  ['plitvice', 'Lacs de Plitvice', 'Parc_national_des_lacs_de_Plitvice', 'fr', '191', 44.8654, 15.582, 3, 'MERVEILLE', 'Seize lacs turquoise reliés par une centaine de cascades au cœur des Balkans.', 'Des cascades étagées plongeant dans une eau émeraude translucide.'],
  ['trolltunga', 'Trolltunga (Langue du Troll)', 'Trolltunga', 'fr', '578', 60.1242, 6.74, 2, 'MERVEILLE', 'Éperon rocheux suspendu à 700 m au-dessus d\'un lac glaciaire norvégien.', 'Une langue de granite jaillissant au-dessus d\'un fjord vertigineux.'],
  ['blue-lagoon', 'Lagon Bleu (Islande)', 'Lagon_bleu_(Islande)', 'fr', '352', 63.8804, -22.4495, 2, 'MERVEILLE', 'Station géothermale aux eaux laiteuses bleu glacier entourées de lave noire.', 'Des vapeurs géothermales s\'élevant d\'une eau bleu laiteux sur champ de lave.'],
  ['saint-basile', 'Cathédrale Saint-Basile', 'Cathédrale_Saint-Basile-le-Bienheureux_de_Moscou', 'fr', '643', 55.7525, 37.6231, 1, 'MONUMENT', 'Cathédrale aux coupoles bulbeuses multicolores érigée sur la Place Rouge.', 'Des bulbes torsadés multicolores dignes d\'un conte slave.'],
  ['hagia-sophia', 'Sainte-Sophie (Hagia Sophia)', 'Sainte-Sophie_(Constantinople)', 'fr', '792', 41.0086, 28.9802, 1, 'MONUMENT', 'Basilique byzantine du VIe siècle devenue mosquée, entourée de quatre minarets sur le Bosphore.', 'Une immense coupole ocre flanquée de quatre minarets élancés.'],
  ['cappadoce', 'Cheminées de fées de Cappadoce', 'Cappadoce', 'fr', '792', 38.6431, 34.8289, 2, 'PHOTO_MYSTERE', 'Vallées de tuf volcanique sculptées par l\'érosion et survolées par des centaines de montgolfières.', 'Des dizaines de montgolfières dérivant sur un paysage lunaire ocre.'],
  ['pamukkale', 'Terrasses de Pamukkale', 'Pamukkale', 'fr', '792', 37.9204, 29.1208, 3, 'MERVEILLE', '« Château de coton » composé de bassins de travertin blanc alimentés par des sources chaudes.', 'Des vasques d\'eau turquoise sculptées dans une falaise blanche calcaire.'],
  ['chateau-bran', 'Château de Bran', 'Château_de_Bran', 'fr', '642', 45.5149, 25.3672, 2, 'MONUMENT', 'Forteresse médiévale des Carpates associée à la légende du comte Dracula.', 'Un château crénelé perché sur un piton rocheux en Transylvanie.'],

  // --- AFRIQUE & MOYEN-ORIENT ---
  ['pyramides-gizeh', 'Pyramides de Gizeh', 'Pyramides_de_Gizeh', 'fr', '818', 29.9792, 31.1342, 1, 'MONUMENT', 'Dernière des Sept Merveilles du monde antique encore debout aux portes du désert.', 'Trois géants de pierre dorée émergeant des sables du Nil.'],
  ['abou-simbel', 'Temples d\'Abou Simbel', 'Abou_Simbel', 'fr', '818', 22.3372, 31.6258, 2, 'MONUMENT', 'Temples creusés dans la falaise pour Ramsès II, déplacés bloc par bloc au bord du lac Nasser.', 'Quatre colosses assis taillés directement dans la montagne nubienne.'],
  ['petra', 'Pétra (Al-Khazneh)', 'Pétra', 'fr', '400', 30.3285, 35.4444, 1, 'MONUMENT', 'Cité nabatéenne entièrement sculptée dans le grès rose au fond d\'un canyon.', 'Une façade monumentale gravée dans une paroi de grès rose.'],
  ['wadi-rum', 'Désert du Wadi Rum', 'Wadi_Rum', 'fr', '400', 29.5765, 35.4194, 3, 'MERVEILLE', '« Vallée de la Lune » aux arches de grès rouge ayant servi de décor à Dune et Seul sur Mars.', 'Des pitons de grès rouge s\'élevant d\'un désert martien.'],
  ['burj-khalifa', 'Burj Khalifa', 'Burj_Khalifa', 'fr', '784', 25.1972, 55.2744, 1, 'MONUMENT', 'Plus haute structure humaine jamais construite, culminant à 828 mètres.', 'Une aiguille de verre et d\'acier perçant les nuages du désert.'],
  ['mosquee-cheikh-zayed', 'Grande Mosquée Cheikh Zayed', 'Mosquée_Cheikh_Zayed', 'fr', '784', 24.4128, 54.475, 2, 'MONUMENT', 'Immense mosquée de marbre blanc ornée de 82 dômes dans la capitale émiratie.', 'Des dômes de marbre immaculé se reflétant dans des bassins géométriques.'],
  ['chefchaouen', 'Chefchaouen (La Perle Bleue)', 'Chefchaouen', 'fr', '504', 35.1688, -5.2636, 2, 'PHOTO_MYSTERE', 'Médina nichée dans les montagnes du Rif dont toutes les ruelles sont peintes en bleu.', 'Des escaliers et façades intégralement peints de nuances d\'azur.'],
  ['mosquee-hassan-ii', 'Mosquée Hassan II', 'Mosquée_Hassan-II', 'fr', '504', 33.6085, -7.6327, 2, 'MONUMENT', 'Chef-d\'œuvre architectural bâti en partie sur l\'océan Atlantique avec un minaret de 210 m.', 'Un minaret géant dressé directement face aux vagues atlantiques.'],
  ['lalibela', 'Églises rupestres de Lalibela', 'Lalibela', 'fr', '231', 12.0319, 39.0476, 3, 'MONUMENT', 'Onze églises médiévales taillées d\'un seul bloc dans la roche volcanique rouge.', 'Une église en forme de croix excavée sous le niveau du sol.'],
  ['kilimandjaro', 'Mont Kilimandjaro', 'Kilimandjaro', 'fr', '834', -3.0674, 37.3556, 1, 'MERVEILLE', 'Plus haut sommet d\'Afrique (5 895 m), volcan isolé coiffé de neiges éternelles près de l\'équateur.', 'Un dôme volcanique enneigé dominant les acacias de la savane.'],
  ['chutes-victoria', 'Chutes Victoria (Mosi-oa-Tunya)', 'Chutes_Victoria', 'fr', '716', -17.9243, 25.8572, 2, 'MERVEILLE', '« La fumée qui gronde », rideau d\'eau de 1,7 km de large sur le fleuve Zambèze.', 'Un gouffre tropical engloutissant un fleuve entier dans un nuage d\'écume.'],
  ['table-mountain', 'Montagne de la Table', 'Montagne_de_la_Table', 'fr', '710', -33.9628, 18.4098, 2, 'MERVEILLE', 'Plateau rocheux emblématique dominant la baie du Cap et deux océans.', 'Une muraille plate nappée de nuages dominant une métropole côtière.'],
  ['deadvlei', 'Dunes de Sossusvlei & Deadvlei', 'Deadvlei', 'fr', '516', -24.7595, 15.2923, 3, 'PHOTO_MYSTERE', 'Cuvette d\'argile blanche peuplée d\'arbres pétrifiés noirs devant d\'immenses dunes orange.', 'Des arbres squelettiques figés devant un mur de sable rouge vif.'],
  ['baobabs-madagascar', 'Allée des Baobabs', 'Avenue_of_the_Baobabs', 'en', '450', -20.2508, 44.4184, 2, 'PHOTO_MYSTERE', 'Route de terre rouge bordée d\'arbres géants millénaires endémiques d\'une grande île de l\'océan Indien.', 'Des silhouettes d\'arbres géants millénaires au coucher du soleil.'],
  ['djenne', 'Grande Mosquée de Djenné', 'Grande_mosquée_de_Djenné', 'fr', '466', 13.9052, -4.5555, 3, 'MONUMENT', 'Plus grand édifice au monde en terre crue (banco), reconstruit chaque année lors du crépissage.', 'Une forteresse sacrée en terre ocre hérissée de poutres de bois.'],
  ['socotra', 'Île de Socotra (Dragonniers)', 'Socotra', 'fr', '887', 12.4634, 53.8237, 4, 'MERVEILLE', 'Archipel isolé surnommé les « Galápagos de l\'océan Indien » pour ses arbres en forme de parapluie.', 'Des arbres préhistoriques en parasol sur un plateau aride hors du temps.'],
  ['persepolis', 'Ruines de Persépolis', 'Persépolis', 'fr', '364', 29.9352, 52.8916, 3, 'MONUMENT', 'Capitale cérémonielle monumentale de l\'Empire perse achéménide fondée par Darius Ier.', 'Des colonnes et portes ailées témoins de l\'Empire achéménide.'],

  // --- ASIE ---
  ['taj-mahal', 'Taj Mahal', 'Taj_Mahal', 'fr', '356', 27.1751, 78.0421, 1, 'MONUMENT', 'Mausolée de marbre blanc incrusté de pierres précieuses bâti par amour à Agra.', 'Un dôme de marbre blanc parfaitement symétrique au bout d\'un miroir d\'eau.'],
  ['hawa-mahal', 'Hawa Mahal (Palais des Vents)', 'Hawa_Mahal', 'fr', '356', 26.9239, 75.8267, 2, 'MONUMENT', 'Façade de grès rose percée de 953 fenêtres à Jaipur, la « ville rose ».', 'Une dentelle architecturale de grès rose aux centaines d\'alcôves.'],
  ['grande-muraille', 'Grande Muraille de Chine', 'Grande_Muraille', 'fr', '156', 40.4319, 116.5704, 1, 'MONUMENT', 'Fortification millénaire serpentant sur des milliers de kilomètres de crêtes montagneuses.', 'Un dragon de pierre escaladant des crêtes montagneuses à perte de vue.'],
  ['cite-interdite', 'Cité Interdite', 'Cité_interdite', 'fr', '156', 39.9163, 116.3972, 1, 'MONUMENT', 'Immense complexe palatial impérial aux toits de tuiles vernissées jaunes.', 'Des pavillons pourpres et dorés alignés sur un axe impérial.'],
  ['zhangjiajie', 'Pics de Zhangjiajie', 'Parc_forestier_national_de_Zhangjiajie', 'fr', '156', 29.3249, 110.4343, 3, 'MERVEILLE', 'Forêt de piliers vertigineux de grès quartzique ayant inspiré les montagnes flottantes d\'Avatar.', 'Des aiguilles rocheuses couronnées de pins émergeant de la brume.'],
  ['mont-fuji', 'Mont Fuji', 'Mont_Fuji', 'fr', '392', 35.3606, 138.7274, 1, 'MERVEILLE', 'Stratovolcan sacré au cône presque parfait culminant à 3 776 m sur l\'île de Honshū.', 'Un cône volcanique enneigé surplombant une pagode rouge.'],
  ['fushimi-inari', 'Sanctuaire Fushimi Inari', 'Fushimi_Inari-taisha', 'fr', '392', 34.9671, 135.7727, 1, 'PHOTO_MYSTERE', 'Milliers de portiques vermillon formant des tunnels sacrés sur une colline de Kyoto.', 'Un corridor infini de portiques vermillon gravissant une forêt.'],
  ['itsukushima', 'Torii flottant de Miyajima', 'Itsukushima-jinja', 'fr', '392', 34.296, 132.3198, 2, 'MONUMENT', 'Grand portique shinto rouge semblant flotter sur la mer intérieure à marée haute.', 'Un portique sacré les pieds dans l\'eau face à des montagnes boisées.'],
  ['angkor-wat', 'Temples d\'Angkor Vat', 'Angkor_Vat', 'fr', '116', 13.4125, 103.867, 1, 'MONUMENT', 'Plus vaste complexe religieux du monde, joyau de l\'Empire khmer.', 'Cinq tours en forme de fleurs de lotus se reflétant dans un bassin.'],
  ['baie-halong', 'Baie d\'Hạ Long', 'Baie_d%27Hạ_Long', 'fr', '704', 20.9101, 107.1839, 1, 'MERVEILLE', 'Près de 2 000 pains de sucre karstiques recouverts de jungle surgissant d\'une eau émeraude.', 'Des pitons calcaires verdoyants posés sur une mer calme.'],
  ['pont-dor-danang', 'Pont d\'Or (Bà Nà Hills)', 'Golden_Bridge_(Vietnam)', 'en', '704', 15.995, 107.9963, 2, 'PHOTO_MYSTERE', 'Passerelle piétonne dorée soutenue par deux gigantesques mains de pierre dans les nuages.', 'Un ruban doré porté dans les airs par deux mains de pierre géantes.'],
  ['bagan', 'Plaine des Temples de Bagan', 'Bagan', 'fr', '104', 21.1717, 94.8585, 3, 'MONUMENT', 'Plus de 2 200 pagodes et stupas de brique rouge disséminés dans une plaine brumeuse.', 'Une mer de stupas anciens émergeant de la brume dorée du matin.'],
  ['borobudur', 'Temple de Borobudur', 'Borobudur', 'fr', '360', -7.6079, 110.2038, 2, 'MONUMENT', 'Plus grand monument bouddhiste du monde, pyramide à gradins ornée de cloches de pierre sur Java.', 'Des stupas ajourés entourant des volcans tropicaux dans la brume.'],
  ['marina-bay-sands', 'Marina Bay Sands', 'Marina_Bay_Sands', 'fr', '702', 1.2834, 103.8607, 1, 'MONUMENT', 'Trois gratte-ciel reliés à 200 m de hauteur par un navire-terrasse et une piscine à débordement.', 'Un paquebot futuriste posé en équilibre au sommet de trois tours.'],
  ['tours-petronas', 'Tours Petronas', 'Petronas_Towers', 'en', '458', 3.1579, 101.7116, 1, 'MONUMENT', 'Tours jumelles de 452 m reliées par une passerelle aérienne, icône de l\'Asie du Sud-Est.', 'Deux flèches d\'acier jumelles reliées par un pont suspendu.'],
  ['taipei-101', 'Tour Taipei 101', 'Taipei_101', 'fr', '158', 25.0339, 121.5645, 2, 'MONUMENT', 'Gratte-ciel inspiré d\'une tige de bambou muni d\'un gigantesque pendule antisismique.', 'Une tour empilée en segments de bambou dominant une métropole insulaire.'],
  ['gyeongbokgung', 'Palais Gyeongbokgung', 'Gyeongbokgung', 'fr', '410', 37.5796, 126.977, 2, 'MONUMENT', 'Principal palais royal de la dynastie Joseon adossé aux montagnes au cœur de Séoul.', 'Un palais aux toits courbes et motifs polychromes devant un pic rocheux.'],
  ['sigiriya', 'Rocher du Lion (Sigiriya)', 'Sigirîya', 'fr', '144', 7.957, 80.7603, 3, 'MONUMENT', 'Ancienne forteresse royale bâtie au sommet d\'un monolithe volcanique de 200 m au milieu de la jungle.', 'Un bloc de magma solitaire couronné de ruines au-dessus de la canopée.'],
  ['tigers-nest', 'Monastère de Taktsang (Nid du Tigre)', 'Taktshang', 'fr', '064', 27.4919, 89.3635, 3, 'MONUMENT', 'Monastère bouddhiste agrippé à une falaise verticale à 3 120 m dans l\'Himalaya.', 'Un sanctuaire blanc et or suspendu à flanc de falaise himalayenne.'],
  ['everest', 'Mont Everest (Sagarmatha)', 'Everest', 'fr', '524', 27.9881, 86.925, 1, 'MERVEILLE', 'Toit du monde culminant à 8 849 mètres dans la chaîne de l\'Himalaya.', 'Une pyramide noire balayée par un panache de neige au sommet du monde.'],
  ['registan', 'Place du Régistan (Samarcande)', 'Registan', 'en', '860', 39.6548, 66.9757, 3, 'MONUMENT', 'Cœur légendaire de la Route de la Soie encadré de trois médersas aux mosaïques turquoise.', 'Trois portails monumentaux tapissés de céramiques bleu turquoise.'],
  ['darvaza', 'Cratère de Darvaza (Porte de l\'Enfer)', 'Darvaza', 'fr', '795', 40.2526, 58.4397, 3, 'MERVEILLE', 'Cratère de gaz naturel en flammes ininterrompues depuis 1971 au cœur du désert du Karakoum.', 'Un gouffre incandescent brûlant sans fin au milieu du désert.'],
  ['wat-rong-khun', 'Wat Rong Khun (Temple Blanc)', 'Wat_Rong_Khun', 'fr', '764', 19.8242, 99.7634, 2, 'MONUMENT', 'Temple contemporain intégralement blanc et recouvert de fragments de miroirs à Chiang Rai.', 'Un temple d\'albâtre étincelant aux flèches acérées reflété dans un étang.'],

  // --- AMÉRIQUE DU NORD ---
  ['statue-liberte', 'Statue de la Liberté', 'Statue_de_la_Liberté', 'fr', '840', 40.6892, -74.0445, 1, 'MONUMENT', 'Colosse de cuivre offert par la France en 1886 accueillant les navires dans la baie de New York.', 'Une torche levée vers le ciel au bout d\'une île portuaire.'],
  ['golden-gate', 'Pont du Golden Gate', 'Pont_du_Golden_Gate', 'fr', '840', 37.8199, -122.4783, 1, 'MONUMENT', 'Pont suspendu Art déco peint en « orange international » enjambant le détroit de Californie.', 'Des pylônes rouge orangé émergeant du brouillard du Pacifique.'],
  ['grand-canyon', 'Grand Canyon', 'Grand_Canyon', 'fr', '840', 36.1069, -112.1129, 1, 'MERVEILLE', 'Gorge colossale creusée par le fleuve Colorado révélant deux milliards d\'années de géologie.', 'Des strates de roche ocre entaillées sur plus d\'un kilomètre de profondeur.'],
  ['monument-valley', 'Monument Valley', 'Monument_Valley', 'fr', '840', 36.998, -110.0985, 1, 'PHOTO_MYSTERE', 'Buttes de grès rouge emblématiques des westerns, en territoire Navajo.', 'Des buttes monumentales rouge brique posées sur un désert plat.'],
  ['mont-rushmore', 'Mont Rushmore', 'Mont_Rushmore', 'fr', '840', 43.8791, -103.4591, 2, 'MONUMENT', 'Quatre présidents américains sculptés à la dynamite dans le granite des Black Hills.', 'Quatre visages géants gravés dans une paroi de granite.'],
  ['chutes-niagara', 'Chutes du Niagara', 'Chutes_du_Niagara', 'fr', '124', 43.0896, -79.0849, 1, 'MERVEILLE', 'Puissantes cascades en fer à cheval à la frontière entre l\'Ontario et l\'État de New York.', 'Un mur d\'eau rugissant courbé en fer à cheval entre deux pays.'],
  ['lac-moraine', 'Lac Moraine (Rocheuses)', 'Lac_Moraine', 'fr', '124', 51.3217, -116.186, 2, 'MERVEILLE', 'Lac glaciaire d\'un bleu électrique encadré par la vallée des Dix Pics dans le parc de Banff.', 'Une eau turquoise irréelle sertie de sapins et de dix cimes enneigées.'],
  ['chichen-itza', 'Pyramide de Chichén Itzá', 'Chichén_Itzá', 'fr', '484', 20.6843, -88.5678, 1, 'MONUMENT', 'Temple maya de Kukulcán dans le Yucatán où l\'ombre dessine un serpent aux équinoxes.', 'Une pyramide à degrés symétrique surgissant de la forêt du Yucatán.'],
  ['teotihuacan', 'Pyramides de Teotihuacán', 'Teotihuacan', 'fr', '484', 19.6925, -98.8438, 2, 'MONUMENT', 'Cité précolombienne abritant les gigantesques pyramides du Soleil et de la Lune.', 'Une immense allée des Morts flanquée de pyramides précolombiennes.'],
  ['canal-panama', 'Écluses du Canal de Panama', 'Canal_de_Panama', 'fr', '591', 9.08, -79.68, 2, 'MONUMENT', 'Voie navigable artificielle de 80 km reliant l\'océan Atlantique à l\'océan Pacifique.', 'Des porte-conteneurs géants franchissant des écluses au milieu de la jungle.'],
  ['tikal', 'Ruines Mayas de Tikal', 'Tikal', 'fr', '320', 17.222, -89.6237, 3, 'MONUMENT', 'Ancienne métropole maya dont les temples effilés percent la canopée de la forêt du Petén.', 'Des pyramides vertigineuses surgissant au-dessus de la jungle tropicale.'],

  // --- AMÉRIQUE DU SUD ---
  ['machu-picchu', 'Machu Picchu', 'Machu_Picchu', 'fr', '604', -13.1631, -72.545, 1, 'MONUMENT', 'Citadelle inca oubliée accrochée à une crête des Andes à 2 430 m d\'altitude.', 'Des terrasses de pierre taillée suspendues au milieu des pics andins.'],
  ['christ-redempteur', 'Christ Rédempteur (Rio)', 'Christ_the_Redeemer_(statue)', 'en', '076', -22.9519, -43.2105, 1, 'MONUMENT', 'Statue Art déco de 38 m ouvrant les bras au sommet du mont Corcovado.', 'Une silhouette monumentale aux bras ouverts dominant une baie tropicale.'],
  ['chutes-iguazu', 'Chutes d\'Iguazú', 'Chutes_d%27Iguazú', 'fr', '032', -25.6953, -54.4367, 1, 'MERVEILLE', 'Ensemble de 275 cascades tonitruantes au cœur de la forêt subtropicale entre Argentine et Brésil.', 'Des centaines de cataractes rugissant au fond d\'une jungle luxuriante.'],
  ['salar-uyuni', 'Salar d\'Uyuni', 'Salar_d%27Uyuni', 'fr', '068', -20.1338, -67.4891, 2, 'MERVEILLE', 'Plus grand désert de sel du monde, miroir géant du ciel sur l\'Altiplano à 3 656 m.', 'Un miroir infini où le ciel et une croûte de sel se confondent.'],
  ['perito-moreno', 'Glacier Perito Moreno', 'Glacier_Perito_Moreno', 'fr', '032', -50.4957, -73.1376, 2, 'MERVEILLE', 'Muraille de glace bleue de 60 m de haut avançant dans le lac Argentino en Patagonie.', 'Une falaise de glace bleu électrique se fracassant dans un lac austral.'],
  ['torres-del-paine', 'Torres del Paine', 'Parc_national_Torres_del_Paine', 'fr', '152', -50.9423, -73.4068, 2, 'MERVEILLE', 'Trois tours de granite monumentales dressées au bout du monde en Patagonie chilienne.', 'Des cornes de granite déchiquetées surplombant la steppe patagonienne.'],
  ['moai-paques', 'Moaï de l\'Île de Pâques', 'Moaï', 'fr', '152', -27.1259, -109.277, 2, 'MONUMENT', 'Statues monolithiques volcaniques de Rapa Nui isolées au cœur du Pacifique Sud.', 'Des têtes géantes de tuf volcanique alignées face à l\'océan infini.'],
  ['salto-angel', 'Salto Ángel (Chute de l\'Ange)', 'Salto_Ángel', 'fr', '862', 5.9701, -62.5362, 2, 'MERVEILLE', 'Plus haute chute d\'eau ininterrompue du monde (979 m) tombant d\'un tepuy tabulaire.', 'Un fil d\'eau chutant sur près d\'un kilomètre depuis une montagne plate.'],
  ['galapagos', 'Îles Galápagos', 'Îles_Galápagos', 'fr', '218', -0.9538, -90.9656, 2, 'MERVEILLE', 'Archipel volcanique équatorial où Darwin observa iguanes marins et tortues géantes.', 'Un sanctuaire volcanique équatorial peuplé d\'espèces uniques au monde.'],

  // --- OCÉANIE ---
  ['opera-sydney', 'Opéra de Sydney', 'Opéra_de_Sydney', 'fr', '036', -33.8568, 151.2153, 1, 'MONUMENT', 'Chef-d\'œuvre architectural aux coquilles blanches évoquant des voiles gonflées dans la baie.', 'Des voiles de béton blanc posées sur une péninsule portuaire.'],
  ['uluru', 'Uluru (Ayers Rock)', 'Uluru', 'fr', '036', -25.3444, 131.0369, 1, 'MERVEILLE', 'Inselberg sacré de grès rouge s\'embrasant au coucher du soleil au cœur de l\'Outback.', 'Un monolithe rouge incandescent isolé au milieu d\'une plaine aride.'],
  ['grande-barriere', 'Grande Barrière de Corail', 'Grande_Barrière_de_corail', 'fr', '036', -18.2871, 147.6992, 1, 'MERVEILLE', 'Plus grand système corallien de la planète, visible depuis l\'espace au large du Queensland.', 'Des atolls turquoise et récifs en forme de cœur vus du ciel.'],
  ['milford-sound', 'Fjord de Milford Sound', 'Milford_Sound', 'fr', '554', -44.6414, 167.8974, 2, 'MERVEILLE', 'Fjord spectaculaire dominé par le Mitre Peak sur l\'île du Sud.', 'Un pic pyramidal plongeant à pic dans les eaux sombres d\'un fjord austral.'],
  ['hobbiton', 'Collines de Matamata (Hobbiton)', 'Hobbiton_Movie_Set', 'en', '554', -37.8721, 175.683, 2, 'PHOTO_MYSTERE', 'Collines verdoyantes de l\'île du Nord abritant les célèbres portes rondes de la Comté.', 'Des maisonnettes aux portes rondes creusées dans des collines émeraude.'],
  ['bora-bora', 'Lagon de Bora-Bora', 'Bora-Bora', 'fr', '250', -16.5004, -151.7415, 2, 'MERVEILLE', 'Perle du Pacifique célèbre pour son mont Otemanu et son lagon translucide entouré de motus.', 'Un pic volcanique vert entouré d\'un collier d\'eau turquoise et de bungalows.']
];

function fetchJson(url) {
  return new Promise((resolve, reject) => {
    https
      .get(
        url,
        {
          headers: {
            'User-Agent': 'TerraBreaker3D/2.0 (Educational Geography Game; contact@example.com)'
          }
        },
        (res) => {
          if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
            return fetchJson(res.headers.location).then(resolve).catch(reject);
          }
          let data = '';
          res.on('data', (c) => (data += c));
          res.on('end', () => {
            if (res.statusCode !== 200) return resolve(null);
            try {
              resolve(JSON.parse(data));
            } catch {
              resolve(null);
            }
          });
        }
      )
      .on('error', () => resolve(null));
  });
}

async function run() {
  const results = [];
  let okCount = 0;
  const batchSize = 4;
  for (let i = 0; i < MONUMENT_SPECS.length; i += batchSize) {
    const batch = MONUMENT_SPECS.slice(i, i + batchSize);
    const settled = await Promise.all(
      batch.map(async (spec) => {
        const [id, title, wikiSlug, lang, countryId, lat, lon, diff, kind, clue, mysteryCaption] = spec;
        const url = `https://${lang}.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(wikiSlug).replace(/%25/g, '%')}`;
        let summary = await fetchJson(url);
        if (!summary || !summary.thumbnail) {
          await new Promise((r) => setTimeout(r, 350));
          summary = await fetchJson(url);
        }
        let photo = null;
        if (summary && summary.thumbnail && summary.thumbnail.source) {
          photo = summary.thumbnail.source;
        } else if (summary && summary.originalimage && summary.originalimage.source) {
          photo = summary.originalimage.source;
        }
        if (photo && !photo.toLowerCase().includes('.svg')) okCount++;
        else photo = null;
        return {
          id,
          title,
          countryId,
          lat,
          lon,
          diff,
          kind,
          clue,
          mysteryCaption,
          photo
        };
      })
    );
    results.push(...settled);
    await new Promise((r) => setTimeout(r, 150));
  }

  const missing = results.filter((r) => !r.photo).map((r) => r.id);
  console.log(`Fetched ${okCount}/${results.length} verified photos! Missing:`, missing);

  const verified = results.filter((r) => Boolean(r.photo));
  const out = `// ============================================================================
// TERRA BREAKER 3D — ${verified.length} Verified Real-Photo Monuments, Wonders & Mystery Places
// Every image URL verified via Wikimedia Commons / Wikipedia REST API.
// ============================================================================
(function (global) {
  'use strict';
  global.TBMonuments = ${JSON.stringify(verified, null, 2)};
})(typeof window !== 'undefined' ? window : globalThis);
`;
  fs.writeFileSync('src/data/monuments.js', out, 'utf8');
  console.log('Wrote src/data/monuments.js with', verified.length, 'entries.');
}

run();
