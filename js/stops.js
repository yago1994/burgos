// The walk, in order. Facts first: "sure" says how solid each story is, "src" where it comes from.
import { LEGS } from './legs.js';
const S = {
  walls: ['Burgos walls route, Terranostrum', 'https://www.terranostrum.es/turismo/ruta-de-burgos-amurallado'], ren: ['Renaissance Burgos route, Terranostrum', 'https://www.terranostrum.es/turismo/ruta-burgos-renacentista'],
  high: ['The upper town, City of Burgos', 'https://movilidad.aytoburgos.es/en/andando/-/asset_publisher/Hk5zoDFIxwhy/content/la-ciudad-de-los-barrios-altos/47717'], flat: ['The flat city, City of Burgos', 'https://movilidad.aytoburgos.es/en/andando/-/asset_publisher/Hk5zoDFIxwhy/content/the-flat-city/47717'],
  mkt: ['Market squares, City of Burgos', 'https://movilidad.aytoburgos.es/andando/-/asset_publisher/Hk5zoDFIxwhy/content/market-and-celebration-spaces/47717'], bour: ['The Enlightenment city, City of Burgos', 'https://turismo.aytoburgos.es/en/gestor/-/asset_publisher/l8bTZYfQgLHB/content/la-ciudad-ilustrada-y-la-ciudad-burguesa'],
  arco: ['I. González de Santiago, El Arco de Santa María', 'https://dialnet.unirioja.es/descarga/articulo/2689456.pdf'], gates: ['Alonso-Fernández and others, gates of San Juan and San Martín (2024)', 'https://revistaselectronicas.ujaen.es/index.php/ATM/article/view/8638/8639'],
  cvc: ['Camino de Santiago: Burgos, Centro Virtual Cervantes', 'https://cvc.cervantes.es/artes/camino_santiago/quinta_etapa/burgos.htm'], solar: ['Solar del Cid, City of Burgos', 'https://turismo.aytoburgos.es/en/cultura-y-patrimonio1/-/asset_publisher/PMC541iCzJ73/content/solar-del-cid'],
  franco: ['M. Pino Abad, on the ceremony of 1 October 1936', 'https://revistas.uned.es/index.php/EEII/article/download/18379/pdf_35/34880'], parte: ['RT, on the last war bulletin', 'https://actualidad.rt.com/actualidad/310425-claves-80-aniversario-guerra-civil-espana'],
  castle: ['Castle of Burgos route, Terranostrum', 'https://www.terranostrum.es/turismo/ruta-paseo-por-el-castillo-de-burgos'], siege: ['Siege of Burgos, Wikipedia', 'https://en.wikipedia.org/wiki/Siege_of_Burgos'], miranda: ['Casa Miranda, Castilla y León tourism', 'https://www.turismocastillayleon.com/es/patrimonio-cultura/palacios/casa-miranda-casa-inigo-angulo'],
  lesmes: ['San Lesmes, Universidad Isabel I', 'https://www.ui1.es/blog-ui1/efemeride-30-de-enero-san-lesmes-patron-de-la-ciudad-de-burgos'], gil: ['San Gil Abad, Castilla y León tourism', 'https://www.turismocastillayleon.com/es/patrimonio-cultura/iglesias-ermitas/iglesia-san-gil-abad'], cat: ['Burgos Cathedral, Structurae', 'https://structurae.net/en/structures/burgos-cathedral'],
  plaque: ['Plaque on the spot, transcribed in OpenStreetMap', 'https://www.openstreetmap.org/#map=17/42.3410/-3.7030'], survey: ['Plano de Burgos, 1877, Bibliothèque nationale de France', 'https://commons.wikimedia.org/wiki/Category:Old_maps_of_Burgos'],
};
const LAURENT = 'Photograph by Juan Laurent';
const P = {
  arco: { url: 'old/arco.jpg', w: 1000, h: 1340, year: 1863, credit: `${LAURENT}, 6 January 1863. National Gallery of Art Library, public domain.`, dots: [[0.405, 0.525, 'Charles V', 'The emperor stands in the middle of the upper row. The front was made to honour him after the revolt of the Comuneros.'], [0.32, 0.57, 'Fernán González', 'The 10th-century count who made Castile a power of its own.'], [0.482, 0.545, 'The Cid', 'Rodrigo Díaz, on the other side of the emperor.'], [0.39, 0.675, 'Diego Porcelos', 'The count who founded Burgos in 884. He has the centre of the lower row.'], [0.32, 0.68, 'Nuño Rasura', 'One of the two legendary Judges of Castile.'], [0.482, 0.65, 'Laín Calvo', 'The other judge. Legend says Castilians chose these two so they no longer had to travel to León for justice.'], [0.386, 0.17, 'The Virgin', 'Santa María herself, in the small temple at the very top. The gate carries her name.'], [0.77, 0.52, 'Arrow slits', 'The towers are older than the show front. This was a working gate in the 14th-century wall.'], [0.15, 0.875, 'Posters', 'Somebody has been sticking bills on the tower. This is an ordinary week in 1863.']] },
  cordon: { url: 'old/cordon.jpg', w: 1266, h: 840, year: 1880, credit: 'The Casa del Cordón as palace of the Captain General, about 1880. Cornell University Library, no known restrictions.', dots: [[0.45, 0.2, 'The tower', 'One of two towers that close the main front. Look for the row of small stone pinnacles along the roof.'], [0.487, 0.44, 'Coat of arms', 'Carved high on the corner so it could be read from two streets.'], [0.435, 0.48, 'Glazed balconies', 'Added long after the 15th century. They are typical of northern Spanish towns.'], [0.27, 0.65, 'The crowd', 'A solid mass of people stands before the main door. We do not know why they are here.'], [0.105, 0.66, 'Waiting carriage', 'A covered carriage at the kerb, sharp because it kept still while people blurred.']] },
  plaza: { url: 'old/plaza.jpg', w: 1806, h: 1304, year: 1870, horizon: 0.5, fold: 13, credit: `${LAURENT}, about 1870. Rijksmuseum, public domain.`, dots: [[0.415, 0.23, 'The two spires', 'Finished in 1458 and the first thing anyone sees.'], [0.515, 0.22, 'Lantern tower', 'The 16th-century replacement for the tower that fell in 1539.'], [0.64, 0.24, "Constable's Chapel", 'The third group of pinnacles, at the east end.'], [0.375, 0.58, 'Charles III', 'The bronze king on his pedestal, up since 1784. Use him to line up the picture.'], [0.945, 0.24, 'San Esteban', 'The upper town church, on the side of the castle hill.'], [0.03, 0.34, 'Town hall clock', 'The edge of the town hall, built on top of an old city gate.'], [0.47, 0.89, 'Mules', 'A string of animals waits while the market trades.'], [0.19, 0.88, 'A blurred woman', 'Exposures were long. Whoever moved became a ghost.']] },
  hill: { url: 'old/hill.jpg', pos: '88% 50%', w: 1228, h: 730, year: 1870, credit: `Detail from a photograph by Juan Laurent, about 1870. Rijksmuseum, public domain.`, dots: [[0.85, 0.43, 'San Esteban', 'The church stands above the rooftops of the lower town.'], [0.93, 0.3, 'The castle hill', 'What was left on the summit almost sixty years after the explosion.'], [0.03, 0.6, "Constable's Chapel", 'Its pinnacles are part of the Cathedral, at the far end from the spires.']] },
  fgonzalez: { url: 'old/fgonzalez.jpg', w: 936, h: 1286, year: 1865, credit: `${LAURENT}, about 1865. Cornell University Library, no known restrictions.`, dots: [[0.445, 0.4, 'Royal arms', 'The arms of the king who ruled when it was built, held up in the centre.'], [0.45, 0.47, 'The inscription', 'It says that on the site of his house this monument was raised to the count, in lasting memory of his name and of the city. The words are attributed to the poet Fray Luis de León.'], [0.565, 0.45, 'Arms of Burgos', 'The crowned head belongs to the arms of the city.'], [0.46, 0.31, 'The empty frame', 'An open window with only sky behind it.'], [0.68, 0.72, 'Tuscan columns', 'Plain and heavy, in the classical fashion of the 1580s.'], [0.55, 0.71, 'Nothing beyond', 'The arch never led to a palace. By the 1580s this end of the street was emptying.']] },
  sarmental: { url: 'old/sarmental.jpg', w: 954, h: 1036, year: 1865, credit: 'Half of a stereo card sold in France, between 1850 and 1880. Rijksmuseum, public domain.', dots: [[0.42, 0.52, 'South rose window', 'The round window above the Sarmental door.'], [0.42, 0.17, 'Pinnacles', 'The tops of the south arm of the church.'], [0.41, 0.83, 'A gate in the way', 'An arch once closed the approach to the steps.'], [0.12, 0.5, 'Gone', 'The big building on the left no longer stands. The old palace of the archbishop was cleared from beside the Cathedral in the early 20th century, and a new one, dated 1916, was built further along.'], [0.64, 0.84, 'Novedades', 'A shop sign for the latest fashions, on the corner.']] },
  river: { url: 'old/river.jpg', w: 838, h: 626, year: 1900, credit: 'Unknown photographer, between 1895 and 1903. AFCEC archive, public domain.', dots: [[0.31, 0.2, 'The spires', 'The Cathedral over the trees of the promenade.'], [0.52, 0.2, 'Lantern tower', 'Seen from the south bank.'], [0.255, 0.46, 'A stone king', 'One of the royal statues of the Espolón, on its pedestal by the wall.'], [0.68, 0.79, 'Washing', 'Laundry spread to dry on the river bank. This was still a working river.']] },
  coaches: { url: 'old/coaches.jpg', w: 1264, h: 496, year: 1900, credit: 'Coaches in the Plaza de Prim. From the archive of the photographer Isidro Gil Gavilondo, public domain. The date is approximate.', dots: [[0.06, 0.4, 'City guard', 'White hat and dark uniform, caught in mid-step.'], [0.61, 0.25, 'The driver', 'He stands above the box, ready to go.'], [0.24, 0.45, 'Covered coach', 'This was how you left Burgos before the car.']] },
};
Object.assign(P, {
 "city1572": {
  "url": "old/city1572.jpg",
  "w": 2043,
  "h": 614,
  "year": 1572,
  "credit": "From the city atlas of Georg Braun and Frans Hogenberg, 1572. Rijksmuseum, public domain.",
  "dots": [
   [
    0.306,
    0.18,
    "The castle",
    "Whole and roofed, more than two centuries before it was blown up."
   ],
   [
    0.441,
    0.329,
    "The spires",
    "Finished for just over a century when this was engraved."
   ],
   [
    0.484,
    0.329,
    "Lantern tower",
    "Almost new. It was completed only a few years earlier."
   ],
   [
    0.343,
    0.704,
    "Outside the walls",
    "A church and its yard among the fields on the south bank. Convents and hospitals stood on this side."
   ],
   [
    0.038,
    0.853,
    "Sheep",
    "The artist put the wool trade in the front row. This is what paid for the city behind."
   ],
   [
    0.625,
    0.808,
    "A couple out walking",
    "Prints like this one showed how people dressed, as well as where they lived."
   ],
   [
    0.884,
    0.868,
    "The road",
    "A loaded animal and its driver on the way to or from town."
   ]
  ]
 },
 "gate1900": {
  "url": "old/gate1900.jpg",
  "w": 1243,
  "h": 949,
  "year": 1900,
  "credit": "Photograph by Joaquim Morelló, between 1880 and 1926. AFCEC archive, public domain. The date is approximate.",
  "dots": [
   [
    0.422,
    0.103,
    "A spire behind",
    "One of the Cathedral spires lines up with the gate. Find the place on the bridge where this happens."
   ],
   [
    0.411,
    0.328,
    "The angel",
    "The guardian of the city, in the large arch above the statues."
   ],
   [
    0.411,
    0.446,
    "Charles V",
    "In the middle of the upper row, with Fernán González and the Cid beside him."
   ],
   [
    0.411,
    0.533,
    "Diego Porcelos",
    "The founder, between the two judges."
   ],
   [
    0.324,
    0.692,
    "People at the arch",
    "A woman and a man stop to talk by the way in."
   ],
   [
    0.876,
    0.728,
    "Out walking",
    "A woman in a long dark dress passes on the pavement."
   ],
   [
    0.168,
    0.81,
    "The bridge",
    "You are looking along the railing of the Santa María bridge."
   ]
  ]
 },
 "apse1900": {
  "url": "old/apse1900.jpg",
  "w": 1295,
  "h": 896,
  "year": 1900,
  "credit": "Photograph by Joaquim Morelló, between 1880 and 1926. AFCEC archive, public domain. The date is approximate. Taken from the Calle Fernán González, just above the Llana.",
  "dots": [
   [
    0.528,
    0.261,
    "Lantern tower",
    "The great eight-sided tower, crowded with pinnacles and statues."
   ],
   [
    0.803,
    0.315,
    "A spire",
    "One of the two west spires. The other rises behind, to the left."
   ],
   [
    0.361,
    0.478,
    "Round the altar",
    "The curved roofs and chapels that wrap around the east end."
   ],
   [
    0.133,
    0.13,
    "Constable's Chapel",
    "Its pinnacles rise at the left edge of the picture."
   ],
   [
    0.611,
    0.772,
    "The street wall",
    "The high street runs along this wall, level with the upper windows."
   ]
  ]
 },
 "pellejeria": {
  "url": "old/pellejeria.jpg",
  "w": 799,
  "h": 1006,
  "year": 1900,
  "credit": "Photograph by Joaquim Morelló, between 1880 and 1926. AFCEC archive, public domain. The date is approximate.",
  "dots": [
   [
    0.521,
    0.395,
    "Like an altarpiece",
    "Francisco de Colonia covered this doorway in 1516 with Renaissance ornament. It was a new fashion for Burgos."
   ],
   [
    0.521,
    0.169,
    "The arch at the top",
    "A scene with the Virgin under a rounded arch."
   ],
   [
    0.553,
    0.709,
    "The door",
    "It gives onto a sunken yard, because the street here is higher than the church."
   ],
   [
    0.372,
    0.744,
    "People resting",
    "A few people sit against the wall beside the door."
   ]
  ]
 },
 "esteban1900": {
  "url": "old/esteban1900.jpg",
  "w": 816,
  "h": 1025,
  "year": 1900,
  "credit": "Photograph by Joaquim Morelló, between 1880 and 1926. AFCEC archive, public domain. The date is approximate. This is the inside of San Esteban, which you may not be able to enter.",
  "dots": [
   [
    0.719,
    0.598,
    "The pulpit",
    "Carved stone, reached by its own small stair."
   ],
   [
    0.104,
    0.621,
    "A tomb in the wall",
    "Set under a carved arch, for a family of the parish."
   ],
   [
    0.396,
    0.241,
    "One shaft of light",
    "Sun from a high window, caught in a long exposure."
   ]
  ]
 }
});
// LBM1948, October 1979. Wikimedia Commons, CC BY-SA 4.0.
P.teatro1979 = {
  url: 'old/teatro1979.jpg', w:665, h:984, year:1979,
  credit:'Teatro Principal · LBM1948 · 10/1979 · Wikimedia Commons · CC BY-SA 4.0',
  source:'https://commons.wikimedia.org/wiki/File:Burgos_1979_04.jpg',
  dots:[
    [.49,.31,'Salón de Recreo','Find the lettering above the wooden doors. Compare it with the façade you see today.'],
    [.08,.5,'Bullring ticket office','Look left for the white sign and two posters below it.'],
    [.34,.215,'Balconies','In 1979 plants grew between the balconies and the sign. What survives today?']
  ]
};
P.puente1979 = {
  url:'old/puente1979.jpg', w:1000, h:387, year:1979,
  credit:'Puente y Arco de Santa María · LBM1948 · 10/1979 · Wikimedia Commons · CC BY-SA 4.0',
  source:'https://commons.wikimedia.org/wiki/File:Burgos_1979_05.jpg',
  dots:[
    [.15,.45,'The lamp','Count the arms on this lamp. Can you find one like it today?'],
    [.49,.8,'The van','Follow the white van to the crossing in front of the bridge. Where do cars go today?'],
    [.81,.42,'Above the trees','Use the figure in the centre of the upper row to line up all three photographs.']
  ]
};
const T = [
  { id: 'miranda', p: [42.33862, -3.70018], r: 30, y: 1545, t: 'A canon with good taste', at: 'Casa de Miranda and Casa de Angulo, Calle Miranda',
    s: ['The south bank was the edge of town: convents, gardens and hospitals. In 1545 a wealthy churchman built his palace here. Francisco de Miranda was a canon of the Cathedral, and his house is attributed to Juan de Vallejo, the same man who was then finishing the Arco de Santa María, your next stop.', 'From the street it gives little away except for its doorways. Inside is a courtyard on slender columns, one of the finest Renaissance patios in the city. The house next door, the Casa de Angulo, belongs to the same moment and the same circle of builders.', 'The palace has been home to the Museum of Burgos since 1955. Behind these walls are finds from all over the province, from Atapuerca to Roman Clunia.'],
    look: ['On the Calera side, the door is built like a Roman triumphal arch, with a pair of columns on each side.', 'Look between the columns for carved beasts and medallions with heads.', 'Compare the two neighbouring façades. Which owner wanted to be noticed more?'], sure: 'The owner and use are documented. The architect is an attribution. Some guides give the mid-1500s rather than 1545.', src: ['ren', 'miranda'] },
  { id: 'santamaria', p: [42.3395, -3.7036], r: 28, y: 1536, t: 'A gate for an emperor', at: 'Arco de Santa María, river side', img: ['arco', 'gate1900', 'puente1979'],
    s: ['You have come up from the bridge, as every traveller from the south did. In front of you is a tower from the 14th century, part of the wall that ringed the city. For hundreds of years the city council met in the room above the arch.', 'Now look at the front. It is younger, and it has a purpose. In 1520 Castile rose against its new king, Charles, in the revolt of the Comuneros, and Burgos joined it before changing sides. The revolt failed. In 1536 the council ordered a new face for its gate, in the shape of a triumphal arch, with Charles in the place of honour.', 'Francisco de Colonia began it and Juan de Vallejo finished it in 1553. Around the emperor they placed the people Burgos was proud of: its founder, two judges, a count and the Cid. It is an apology and a boast on the same wall.'],
    look: ['Find the six statues in two rows. The old photograph names each one.', 'The emperor has lost his right hand.', 'Walk through the arch. On the far side the building is plain and medieval again.'], sure: 'The dates, architects and figures are documented. That the city meant it as a peace offering is how historians usually read it.', src: ['arco', 'ren', 'walls'] },
  { id: 'cid', p: [42.34058, -3.6995], r: 28, y: 1081, t: 'Exile', at: 'Puente de San Pablo and the statue of the Cid', img: ['coaches', 'teatro1979'],
    s: ['Eight stone figures stand along the Puente de San Pablo beside you. They come from the poem of the Cid: his wife Jimena, his son Diego, his captain Álvar Fáñez, the bishop Jerónimo and his Muslim friend Ben Galbón among them. At the end, the man himself rides out of the city.', 'Rodrigo Díaz was a real soldier of the 11th century, born near Burgos and exiled by King Alfonso VI in 1081. The poem, written about a century after his death, tells how he rode into Burgos and found every door shut. The king had forbidden anyone to help him. A girl of nine came out to explain, and he turned and camped on the gravel by this river.', 'There was a gate here too, the Gate of San Pablo, put up under Sancho IV at the end of the 13th century and pulled down in the middle of the 19th. Later this square was where the stagecoaches stopped. The bronze Cid arrived in 1955 and is the work of Juan Cristóbal.'],
    look: ['Read the names on the bridge statues. One of them is a Muslim ally.', 'The words on the pedestal call him one of the great miracles of God. They were written by an Arab historian who was not on his side.', 'Follow the line of the beard, the cloak and the sword. The whole statue leans forward.'], sure: 'The exile is history. The closed doors and the girl come from the poem, which is literature.', src: ['mkt', 'plaque', 'bour'] },
  { id: 'cordon', p: [42.34178, -3.6994], r: 28, y: 1497, t: 'The house of the rope', at: 'Casa del Cordón, Plaza de la Libertad', img: 'cordon',
    s: ['It is 23 April 1497. Christopher Columbus is back from his second voyage and his reputation is in trouble. In this house Isabella and Ferdinand receive him, confirm the privileges they had granted him in 1492 at Santa Fe, near Granada, and prepare the way for a third voyage. That one would reach the mainland of South America.', 'The house belonged to the Constable of Castile, Pedro Fernández de Velasco, and his wife Mencía de Mendoza. It was the grandest in Burgos, so kings stayed in it. In September 1506 Philip the Handsome, king for only a few months, fell ill and died here at 28. His widow Joanna travelled with his coffin across Castile.', 'In 1515 it was in Burgos that the Cortes added the kingdom of Navarre to the crown of Castile. Few houses in Spain have seen so much signed and so much lost.'],
    look: ['Above the door, a thick stone rope frames the coats of arms. It is the belt of the Franciscan friars.', 'Find the plaque with the date 23 April 1497.', 'Look up at the pinnacles along the roof and compare them with the old photograph.'], sure: 'The meeting, its date and the deaths are documented. The original contract with Columbus was signed at Santa Fe in 1492, not here.', src: ['mkt', 'plaque', 'survey'] },
  { id: 'sanjuan', p: [42.34292, -3.69655], r: 28, y: 1091, t: 'Where the pilgrims came in', at: 'Arco de San Juan, San Lesmes and the old monastery',
    s: ['You are now outside the wall, on the road from France. If you had walked for weeks towards Santiago, this is where Burgos began. You would cross the little river Vena, and before the gate you would find a bed.', 'In 1091 King Alfonso VI gave the chapel and hospital here to a French monk called Adelelm, whom the city still calls Lesmes. He sheltered the poor, nursed the sick, fed the pilgrims and is said to have drained the marshes. He died in 1097. He is the patron saint of Burgos, and his tomb is in the church in front of you.', 'The square kept its purpose for centuries, with a monastery on one side and a hospital on the other. Then its luck changed. On the 1877 map the monastery is marked with one word, Presidio: a prison.'],
    look: ['The gate was rebuilt in 1563. Four stone lions guard the bridge.', 'The public library hides behind the old hospital front. Only the façade is original.', 'Look through the monastery ruins to the open sky where the church roof used to be.'], sure: 'The gift of 1091 is well documented. The stories of miracles belong to his legend.', src: ['cvc', 'lesmes', 'walls', 'survey'] },
  { id: 'haro', p: [42.34338, -3.69633], r: 22, y: 1519, t: 'The man who paid for the world', at: 'Plaque to Cristóbal de Haro, beside San Lesmes',
    s: ['Find the plaque. Most people pass it. It remembers Cristóbal de Haro, a merchant of this city.', 'In 1519 five ships left Spain under Ferdinand Magellan to look for a western way to the spice islands. Three years later one of them came home with eighteen men on board, under Juan Sebastián Elcano. It was the first voyage around the world. It had to be paid for, and about a fifth of the money came from Haro.', 'He had traded in spices in Lisbon until he fell out with the Portuguese king and moved his business to Castile. He went on to back four more expeditions. From an inland city with no harbour, a wool-trading merchant class was investing in oceans. You will meet them again before this walk ends.'],
    look: ['Read the dates at the bottom of the plaque: 1522 to 2022, five hundred years since the ship returned.', 'Stand back and look at the church tower and porch while you are here.'], sure: 'The plaque itself gives his share as one fifth and counts four more expeditions.', src: ['plaque'] },
  { id: 'capitania', p: [42.34366, -3.70025], r: 28, y: 1936, t: 'The balcony', at: 'Palacio de Capitanía, Plaza de Alonso Martínez',
    s: ['This part of the walk is within living memory for some families, so we tell it plainly.', 'In July 1936 part of the army rose against the government of the Republic. In Burgos the garrison took the city almost at once. On 24 July the rebel generals formed a National Defence Junta here, and its first decree claimed all the powers of the state. On 1 October, in this building, General Francisco Franco was invested as head of state. He would hold the position until his death in 1975.', 'For nearly three years Burgos was the capital of one half of a divided country. Its hotels filled with officers and diplomats. Its prison filled too. You will hear about one of the people who were killed when we reach the Calle de la Paloma.'],
    look: ['The palace was built at the start of the 20th century in a medieval style. It is much younger than it looks.', 'Find the plaques that tell the history of the building.', 'It now holds the military history museum.'], sure: 'The junta, its decree and the ceremony of 1 October are recorded in the official bulletins of the time.', src: ['franco', 'walls', 'plaque'] },
  { id: 'sangil', p: [42.34358, -3.70258], r: 26, y: 1300, t: 'The church above the gate', at: 'Arco de San Gil',
    s: ['The street seems to end in a staircase and a wall. Go closer. This is one of the twelve gates of medieval Burgos, tucked under the houses, and the steps climb to a church most visitors never find.', 'San Gil was built between the end of the 13th century and the start of the 14th. From outside it is severe, almost a fortress, because it stood hard against the city wall. Inside it is one of the richest Gothic churches in the city after the Cathedral. Merchant families paid for its chapels and wanted the best sculptors for them. One altarpiece holds a Virgin by Gil de Siloé, the great carver of late Gothic Castile.', 'If the door is open, step in quietly. If it is not, the climb still explains the city: Burgos was built on a slope, and the wall followed it.'],
    look: ['Walk through the arch and look back. You can see how the wall was swallowed by later houses.', 'Notice how few windows the church has on this side.'], sure: 'The building dates are given in broad terms by every source. We use the regional heritage record.', src: ['gil', 'walls'] },
  { id: 'flora', p: [42.34236, -3.70258], r: 28, y: 1050, t: "The king's garden", at: 'Plaza Huerto del Rey, called La Flora',
    s: ['The name means the garden of the king. In the 11th century King Fernando I had a residence here among trees and vegetables, below the town, which in those days still clung to the castle hill.', 'Late in that century the ground was cleared and water was brought in. The town came down the hill. By the 16th and 17th centuries some of the most important families of Burgos lived around this square.', 'The fountain came in the 18th century. It shows Flora, the Roman goddess of flowers, and the sculptor was a local man, Manuel Romero. Everyone now calls the square by her name, and the king has been forgotten.'],
    look: ['Flora sits on a dolphin and carries a basket of flowers.', 'Look above the bars for the coats of arms and stone doorways of the old houses.'], sure: 'The royal garden is the traditional explanation of the name, repeated by the city. The fountain and sculptor are documented.', src: ['flat', 'mkt'] },
  { id: 'tenebregosa', p: [42.3423, -3.70392], r: 26, y: 1200, t: 'The dark street', at: 'Calle Fernán González and the Casa del Cubo',
    s: ['For most of the Middle Ages this was the main street of Burgos. It was called Tenebregosa, the shadowy one. It was narrow, the houses leaned in, and it carried the whole of the road to Santiago through the town.', 'Craftsmen and merchants worked along it by trade. Foreigners settled here too, above all people from beyond the Pyrenees, who came as pilgrims and stayed to do business. The town of the 10th and 11th centuries hardly reached below this line. Everything lower down, the Cathedral included, came later.', 'The Casa del Cubo beside you was a gentleman\'s house. It has gone back to the oldest trade on the street, and is now the hostel for pilgrims. In the morning you can watch them leave as they have for a thousand years.'],
    look: ['Look for shells and yellow arrows. They mark the way west.', 'Some doorways still have the wide stone arches of old shops and stores.'], sure: 'The old name and the route are documented. The exact look of the medieval street is reconstruction.', src: ['gates', 'high'] },
  { id: 'esteban', p: [42.34342, -3.7045], r: 26, y: 1372, t: 'Horseshoes', at: 'Arco de San Esteban',
    s: ['Stop on the inside of the gate and look at the shape of the arch. It curves back in at the bottom like a horseshoe. That form belongs to the architecture of al-Andalus, and here it is in the wall of the city that called itself the head of Castile.', 'There was a gate here by the middle of the 13th century. The one you see was built in the 14th, and the city dates it to 1372. Its builders were Mudéjares: Muslims who lived under Christian kings, kept their faith and their craft, and were hired for exactly this kind of work. They mixed brick with stone because brick was what they knew best.', 'Behind you is the oldest part of Burgos. In front is open country. For centuries this door was closed every night.'],
    look: ['There are two horseshoe arches, one behind the other.', 'Between the two square towers runs a small gallery of six arches.', 'Brick courses are used like drawn lines around the corners and the arch.'], sure: 'The style and period are certain. The year 1372 is the one the city gives.', src: ['high', 'walls'] },
  { id: 'retablo', p: [42.3419, -3.70478], r: 26, y: 1290, t: 'The first neighbourhood', at: 'Church of San Esteban', img: ['hill', 'esteban1900'],
    s: ['This hillside is where Burgos started. Below the castle small settlements grew around their churches, each with its own name: San Esteban, San Román, San Martín. San Esteban is the one that survives best.', 'The church is Gothic and replaced an older Romanesque one. It was finished in the same generations that raised the Cathedral, and it shows: the doorway and the rose window speak the same language, on a smaller scale. People who lived up here did not need to go down the hill for beauty.', 'As trade moved to the flat ground, the upper town grew poor and quiet. The parish faded. Today the church keeps altarpieces rescued from villages all over the province.'],
    look: ['Find the rose window above the door.', 'Look down the side street to the Cathedral. You are level with parts of it that people below can only see from far away.', 'In the photograph of about 1870 this church stands almost alone on the slope.'], sure: 'Sources place the building between the 12th and 14th centuries. We use a date in the middle.', src: ['high', 'castle'] },
  { id: 'mirador', p: [42.34155, -3.70668], r: 32, y: 1813, t: 'The hill where it began and ended', at: 'Mirador del Castillo', img: ['city1572', 'hill'],
    s: ['In 884 Count Diego Porcelos was ordered by King Alfonso III to hold this hill. He built a fort above the river Arlanzón, and a town gathered under it. Everything you can see from here grew from that decision.', 'The fort became a royal castle, and sometimes a prison for kings. In 1812 the French held it against the Duke of Wellington, who had just won at Salamanca. He attacked for over a month, from 19 September to 21 October, and failed. It was one of the few sieges he lost.', 'The next summer the French had to leave. On 13 June 1813 they blew the castle up. The charge was far too strong. Stone and shells fell across the city, people and French soldiers were killed, and the Cathedral lost most of its medieval stained glass in a single morning.', 'Now find the spires, the lantern tower and the river, and trace the walk you have made so far.'],
    look: ['In the engraving of 1572 the castle is still whole. Compare it with what is above you.', 'The castle well is about 62 metres deep, with a spiral stair around it.', 'The ruins above you can be visited on some days.', 'Up here stood one tower of the optical telegraph line to the French border.'], sure: 'The siege dates are certain. The explosion is usually dated 13 June 1813, though one record says the 15th.', src: ['siege', 'castle', 'walls'] },
  { id: 'sanmartin', p: [42.3415, -3.71098], r: 28, y: 1390, t: 'The rabbi who became a bishop', at: 'Arco de San Martín and the Jewish quarter',
    s: ['Kings entered Burgos through this gate, and pilgrims left through it. On the slope beside it, inside the wall, lived the Jews of Burgos. In the 13th century theirs was one of the most important communities in Castile. A small gate of their own opened in the wall lower down, by the tower called Doña Lambra.', 'In the late 14th century life here became dangerous. About 1390 the chief rabbi, Solomon ha-Levi, was baptised with his children, a year or so before mobs attacked Jewish quarters across Castile. He took the name Pablo de Santa María, studied in Paris, and in 1415 he came back as Bishop of Burgos.', 'His son Alonso de Cartagena followed him as bishop. It was Alonso who gave the order for the two spires of the Cathedral. So the outline that stands for Christian Burgos was commissioned by a man born into the family of its rabbi.', 'The Jews who had not converted were expelled from Spain in 1492.'],
    look: ['The arch is a horseshoe again, brick with stone, like San Esteban.', 'Beside the gate is the Vara de Burgos, the standard yard. Merchants could check their measures against it.', 'Follow the wall down the hill with your eyes. It is the longest stretch left.'], sure: 'The careers of Pablo and Alonso are documented. Sources differ on whether the baptism was in 1390 or 1391.', src: ['walls', 'high', 'gates', 'plaque'] },
  { id: 'solar', p: [42.3414, -3.71058], r: 20, y: 1784, t: 'An address with no house', at: 'Solar del Cid',
    s: ['Three stone markers stand on a bare plot. The city says this was the house of the Cid.', 'It may be true. The land did belong for a long time to the monastery of San Pedro de Cardeña, where he was first buried. But no document from his lifetime proves that he lived here. What we do know is how much Burgos wanted it. In 1593 the council planned a monument and never built it. By the 18th century the old house was falling down and was cleared. In 1784 the architect José Cortés set up what you see, using stones from it.', 'So this is a monument to a memory. As a historian, that is worth writing down too.'],
    look: ['Find the arms of Burgos, of San Pedro de Cardeña and of the Cid.', 'Read the inscription in the middle and notice how sure of itself it is.'], sure: 'The monument is documented. The house is tradition, and there is no direct evidence for it.', src: ['solar', 'high'] },
  { id: 'empecinado', p: [42.3407, -3.70896], r: 26, y: 1825, t: 'The stubborn one', at: 'Monument to El Empecinado',
    s: ['Juan Martín Díez was a farmer from the Duero valley. When Napoleon\'s army came, he gathered a few men and began to attack couriers and convoys. By the end he commanded thousands. Everyone called him El Empecinado, a nickname for people from his village. Spanish made a verb out of it: empecinarse, to refuse to give up.', 'He had fought for the king\'s return and for the liberal constitution of Cádiz. The king came back and tore up the constitution. El Empecinado would not change sides. He was arrested, shown to the public in a cage, and hanged at Roa, south of here, in August 1825.', 'A generation later the city gave him this tomb. On the 1877 map it stands alone by the road, with a cemetery just behind.'],
    look: ['Look for his name and rank on the stone.', 'You are on the old road out of town. Look back along it towards the Cathedral.'], sure: 'His life and death are well documented. The city dates the monument to 1844.', src: ['high', 'survey'] },
  { id: 'fgonzalez', p: [42.34032, -3.70712], r: 26, y: 1586, t: 'The arch to nowhere', at: 'Arco de Fernán González', img: 'fgonzalez',
    s: ['It looks like the entrance to something. It never was. This arch was built between 1584 and 1587 to mark a spot: by tradition, the place where Count Fernán González had his house.', 'He lived six centuries earlier. In the 10th century he held the county of Castile together and passed it on to his own children, something the kings of León had not intended. Later generations made him the father of Castilian independence, and wrote a poem about him to match.', 'By the 1580s Burgos was in decline. The wool trade with Flanders was collapsing because of war, and families were moving away. A city that was losing its future spent money on its past. The architect was Juan Ortega de Castañeda, and the inscription is attributed to Fray Luis de León.'],
    look: ['Hold up the photograph from about 1865 and see what has changed around it.', 'Look at the open frame at the top, with only sky behind it.', 'Compare the bases of the columns. They have weathered differently.'], sure: 'The builder and dates are documented. The house is tradition.', src: ['high', 'gates'] },
  { id: 'celestina', p: [42.34058, -3.70535], r: 24, y: 1499, t: 'A printer on the slope', at: 'Plaza de Santa María, by San Nicolás',
    s: ['Look for a small plaque on the slope that climbs beside the square. It marks the workshop of Fadrique de Basilea, a printer whose name tells you he came from Basel.', 'Printing had been in Spain for less than thirty years. He set up here, across from the Cathedral, because the clergy bought books. Around 1499 he printed something very different: a story told almost entirely in dialogue about two young lovers, their servants, and Celestina, the old woman who brings them together for money. It ends badly for nearly everyone.', 'We know the book today as La Celestina, and it is one of the great works of Spanish literature. Only one copy of this Burgos edition, one of the earliest to survive, is known.', 'Above you is the church of San Nicolás. Behind its plain front is a huge altarpiece carved in stone, made by the Colonia family a few years after the book.'],
    look: ['Find the plaque and read the two printers\' names on it.', 'Notice how the ground rises. The square, the church and the high street are on three different levels.'], sure: 'The printer and the workshop are documented. The year 1499 is printed on a replaced last leaf, so scholars still discuss it.', src: ['plaque', 'flat'] },
  { id: 'coroneria', p: [42.34108, -3.70478], r: 26, y: 1250, t: 'The door that is too high', at: 'Puerta de la Coronería and Palacio de Castilfalé',
    s: ['You are looking at the north door of the Cathedral. It was carved around 1250 and shows the Last Judgement, with the twelve apostles standing in a row below. It opens straight onto the high street.', 'The trouble is on the other side. The church was built into the slope, so the floor inside is about eight metres lower than this doorstep. For centuries people came in here, went down a stair and walked out at the bottom, using the Cathedral as a short cut. In 1519 the bishop had Diego de Siloé build a new stair in the narrow space he had. The Golden Staircase made him famous.', 'Opposite is the Palacio de Castilfalé, begun by Juan de Vallejo in the 16th century. Napoleon is said to have stayed there. Now it holds the city archive, with papers that go back to the 10th century.'],
    look: ['Look for the souls being weighed in the scene above the door.', 'The door is kept shut. Measure with your eyes how far down the roofs on the other side begin.', 'Find the coat of arms of the Maluenda family on the palace.'], sure: 'The door and stair are documented. The figure of eight metres is approximate.', src: ['ren', 'flat'] },
  { id: 'llana', p: [42.34155, -3.70375], r: 26, y: 1482, t: 'Coming down to the flat', at: 'Llana de Afuera, behind the Cathedral', img: ['apse1900', 'pellejeria'],
    s: ['Llana means flat. After the hill, you can see why anyone would give the name to a square. When the town came down from the castle, this was the first level ground it reached, and it filled with markets.', 'Turn to the Cathedral. From here you see its far end, and one chapel that rises above the rest like a building of its own. It was begun in 1482 for the Constable of Castile and Mencía de Mendoza, the couple from the Casa del Cordón. The architect was Simón de Colonia, whose father had made the spires.', 'Three generations of that family worked here: Juan from Cologne, his son Simón and his grandson Francisco, who began the façade of the river gate you saw at the second stop. In a single walk you can pass the work of all three.'],
    look: ['Look for the Puerta de la Pellejería, the door in the sunken corner by the street. Francisco de Colonia carved it in 1516.', 'Find the large coats of arms on the outside of the chapel.', 'Count the pinnacles around its roof.', 'There is an inner square too, Llana de Adentro. Step in and see how the noise drops.'], sure: 'The patrons and architects are documented.', src: ['mkt', 'flat', 'cat'] },
  { id: 'paloma', p: [42.34094, -3.70295], r: 24, y: 1936, t: 'A composer on the Calle de la Paloma', at: 'Calle de la Paloma',
    s: ['This was the street of the locksmiths, and further along, beside the cloister, of the swordsmiths. An open channel of water ran down the middle.', 'Look for a plaque to Antonio José Martínez Palacios. He was born in Burgos in 1902. He learned his music here as a boy, collected the folk songs of the villages, directed the city choir and wrote music that people compared with Ravel. His guitar sonata of 1933 is played all over the world today.', 'He was arrested in the first weeks of the war, in August 1936. In October he was taken out of the city and shot, with others, at Estépar. He was 33. His opera was unfinished. For many years his name was hardly spoken here, and it was 1980 before the city put up this plaque.'],
    look: ['Find the plaque and check its date.', 'Look for the small Virgin of the Paloma high on a wall. She gave the street its name.', 'When you get home, listen to his Sonata para guitarra.'], sure: 'His arrest and death are documented. The exact day in October differs between accounts.', src: ['plaque'] },
  { id: 'sarmental', p: [42.3402, -3.70385], r: 28, y: 1808, t: 'Two weeks before Madrid', at: 'Plaza del Rey San Fernando', img: 'sarmental',
    s: ['Spain remembers 2 May 1808, when Madrid rose against the French. Burgos had already done it.', 'On 18 April a crowd gathered in this square after the soldiers detained a Spanish courier. The troops fired. Manuel de la Torre, Nicolás Gutiérrez and Tomás Gredilla were killed. A plaque on the inner side of the gate gives their names, and says this city rose before any other in Spain.', 'Now climb the steps with your eyes to the south door of the Cathedral, the Sarmental. It was carved around 1230 to 1240. Christ sits in the centre with the four creatures of the evangelists, and then come the evangelists again, as four scribes bent over their desks. Whoever carved them had watched people write.'],
    look: ['Hold up the old picture. The whole left side of the street has gone.', 'Find the three names on the plaque by the arch.', 'Look at the four writers above the door. Each has a different posture.', 'A bronze pilgrim rests on the bench. He has walked a long way too.'], sure: 'The names and date are on the plaque. The claim to be first in Spain is the city\'s own.', src: ['plaque', 'flat'] },
  { id: 'catedral', p: [42.34032, -3.7053], r: 30, y: 1221, t: 'Three hundred and forty-six years', at: 'Plaza de Santa María, west front of the Cathedral', church: true,
    s: ['On 20 July 1221 King Fernando III and Bishop Mauricio laid the first stone. The bishop had travelled through France and Germany to bring the king his bride, and had seen the new churches going up there. He wanted one.', 'The work went fast at first. Then it slowed, and it never quite stopped. The towers stood without tops for two centuries. The spires were finished in 1458. The Constable\'s Chapel followed. In 1539 the tower over the crossing came down, and it took until about 1567 to replace it.', 'From the first stone to that skyline is 346 years, about fourteen generations. No one who began it saw the end, and most of those who worked on it knew they would not. Quarrymen, carters, lime burners, carpenters, glaziers and sculptors spent whole lives on one stretch of wall.', 'Open the model and watch them do it. You can turn it, move across it and stop at each part.'],
    look: ['Between the towers, find the letters that form the stone railing: Pulchra es et decora, you are beautiful and graceful.', 'The rose window holds a six-pointed star.', 'Find the row of eight kings above it.'], sure: 'The main dates are documented. Some books give 1568 for the end of the lantern tower.', src: ['cat', 'flat'] },
  { id: 'gadea', p: [42.33975, -3.7065], r: 24, y: 1072, t: 'The oath', at: 'Church of Santa Águeda, once Santa Gadea',
    s: ['King Sancho II of Castile was murdered outside Zamora in 1072. His brother Alfonso gained the throne. The story says that in this church the Cid made Alfonso swear, in front of everyone, that he had no part in the killing. The king swore. He never forgave the man who had asked.', 'It is the most famous scene in the history of Burgos. There is no sign that it happened. No writer of the time mentions it. It appears generations later, when people were looking for a reason why a loyal knight was sent into exile.', 'The church you see is from the 15th century, so even the walls are not the ones in the legend. But think about why the story lasted: a subject asks a king for the truth, and the king has to answer.'],
    look: ['Find the plaque about the oath, put up in 1933.', 'Look for the iron bolt fixed high by the door, linked to the old legend.', 'It is a small, plain church. The legend is much bigger than the building.'], sure: 'Sancho\'s death and Alfonso\'s accession are history. The oath is legend.', src: ['flat', 'plaque'] },
  { id: 'isla', p: [42.33878, -3.70955], r: 34, y: 1939, t: 'The last bulletin', at: 'Palacio de la Isla, Paseo de la Isla',
    s: ['This small neo-Gothic palace was built in 1883 for the banker Juan de Muguiro. In the Civil War it became the home and headquarters of General Franco.', 'On the evening of 1 April 1939 a short text was written here. It said that the enemy army was captive and disarmed, that the national troops had reached their last objectives, and that the war was over. He corrected it by hand and signed it himself, the only one of the war\'s daily bulletins he did. It was taken to the radio nearby and read out at half past ten at night.', 'The fighting ended. For the people who had lost, prison, exile and executions went on for years. Not far from here there is now a memorial to the victims of the dictatorship.', 'The palace belongs to the city and the province today, and houses an institute for the Spanish language.'],
    look: ['In the gardens are pieces of old Burgos moved here to save them, including Renaissance arches from the house of Castilfalé.', 'The name Isla recalls the islands the river once had here.'], sure: 'The building and the text are documented. The account of the corrections comes from press histories.', src: ['parte', 'bour'] },
  { id: 'consulado', p: [42.34015, -3.70272], r: 26, y: 1494, t: 'A harbour with no sea', at: 'Consulado del Mar, Paseo del Espolón', img: 'river',
    s: ['The sea is more than a hundred kilometres away, over the mountains. But look at the front of this building and you will find an anchor.', 'In 1494 Isabella and Ferdinand gave the merchants of Burgos a Consulate of the Sea, with its own court for trade. They ran the wool business of Castile from here. The fleeces of merino sheep were bought in the uplands, washed, packed and carted to the Cantabrian ports. Burgos merchants hired the ships, insured them and had their own colony in Bruges. The Cathedral, the palaces and the chapels you have seen were paid for with wool.', 'War in Flanders broke that trade in the 16th century. This building came much later, in the 1790s, when the Consulate had been revived and was teaching drawing to young craftsmen. The anchor is a memory of its great days.', 'The promenade runs along the line of the old wall. The stone kings were carved for the Royal Palace in Madrid and were a gift from Charles III.'],
    look: ['Find the anchor.', 'Read the names of the kings along the promenade.', 'The old photograph is taken from the other bank, with washing laid out to dry.'], sure: 'The foundation and the building are documented. The architect recorded is Manuel de Eraso.', src: ['walls', 'bour', 'plaque'] },
  { id: 'mayor', p: [42.34092, -3.70195], r: 34, y: 1874, t: 'The day the river came in', at: 'Plaza Mayor', img: 'plaza',
    s: ['You have come in through the arches of the town hall, and that is the first secret. The building sits on top of a city gate, the gate of the carts. It was built at the end of the 18th century, and the way through was kept.', 'Now search the arches under the town hall. Two marks show how deep the water stood here in the floods of 11 June 1874 and 5 June 1930. The river you have been walking beside filled this square.', 'For most of its life this was the Lesser Market. Merchants, wineskin makers and butchers worked around it. The bronze in the middle is Charles III, put up in 1784. In about 1870 Juan Laurent set up his camera above the square on a market day and made the photograph you can hold up now. Four years later the flood came.', 'This is the end of the survey. You have walked from 884 to 1939 and back. Sit down, order something, and compare notes.'],
    look: ['Find both flood lines and stand next to them.', 'Hold up the photograph and line up the king with the spires.', 'The square is not a square at all. Count its sides.'], sure: 'The flood dates are on the marks themselves. The date of the photograph is approximate.', src: ['bour', 'mkt', 'plaque'] },
];
export const PICS = P;
export const STOPS = T.map((x, i) => ({ ...x, n: i + 1, lat: x.p[0], lng: x.p[1], pics: [x.img || []].flat().map((k) => P[k]), src: x.src.map((k) => S[k]), leg: LEGS[i] }));
export const PREAMBLE = ['The year is 2226. Travel into the past has been possible for some time, and the first thing we learned is that it is no use for changing anything. It is only good for looking.', 'So the people who go are historians. We work in small groups. We arrive on foot, stay out of the way and write down what we see. The great events have been covered many times. What is missing is everything around them: who built the wall, who paid for the ship, whose name was left off.', 'You have been sent to Burgos. The city is eleven centuries old and most of it can be read from the street, if you know where to stand. You will carry a map drawn by army surveyors in 1877, because it shows the old streets better than anything made since.', 'Start beside Jesuitas. Find the fields on the map and the rows of trees along the Paseo de la Quinta by the river. Your first stop is the Casa de Miranda. Follow the map from one point to the next. At each one you will arrive in a different year. Look first, then listen.'];
