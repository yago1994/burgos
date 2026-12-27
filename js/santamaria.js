import { spanishStop } from './es.js';
// Alternate reading of stop 2. Image coordinates and source links stay in stops.js.
const es = {
  t: 'Una puerta para un emperador',
  at: 'Arco de Santa María, lado del río',
  s: [
    'Has llegado por el puente, como hacían los viajeros que venían del sur. Frente a ti hay una torre del siglo XIV. Formaba parte de la muralla que rodeaba Burgos. Durante siglos, el concejo se reunió en la sala que hay sobre el arco.',
    'Ahora fíjate en la fachada. Es posterior y tiene una intención. En 1520, Castilla se levantó contra su nuevo rey, Carlos, en la revuelta de los Comuneros. Burgos se sumó y después cambió de bando. La revuelta fracasó. En 1536, el concejo encargó una nueva fachada para la puerta. Tendría forma de arco de triunfo y Carlos ocuparía el lugar de honor.',
    'Francisco de Colonia empezó la obra y Juan de Vallejo la terminó en 1553. Alrededor del emperador colocaron a los personajes de los que Burgos se sentía orgullosa. Su fundador, dos jueces, un conde y el Cid. En una misma pared, la ciudad pide perdón y presume de su historia.'
  ],
  look: [
    'Busca las seis estatuas en dos filas. En la foto de 1863 puedes identificar a cada personaje.',
    'Al emperador le falta la mano derecha.',
    'Cruza el arco. Por el otro lado vuelve a verse la sencillez de la construcción medieval.'
  ],
  sure: 'Las fechas, los arquitectos y los personajes están documentados. La idea de que la ciudad quiso hacer las paces con el rey es una interpretación habitual entre los historiadores.'
};

const pictures = {
  'old/puente1979.jpg': {
    dots: [
      ['La farola','Cuenta los brazos de la farola. ¿Ves alguna igual hoy?'],
      ['La furgoneta','Sigue la furgoneta blanca hasta el paso de peatones frente al puente. ¿Por dónde circulan hoy los coches?'],
      ['Por encima de los árboles','Usa la figura central de la fila superior para alinear las tres fotos.']
    ]
  },
  'old/arco.jpg': {
    credit: 'Fotografía de Juan Laurent, 6 de enero de 1863. National Gallery of Art Library, dominio público.',
    dots: [
      ['Carlos V', 'El emperador ocupa el centro de la fila superior. La fachada le rinde homenaje tras la revuelta de los Comuneros.'],
      ['Fernán González', 'El conde que en el siglo X hizo de Castilla una potencia por derecho propio.'],
      ['El Cid', 'Rodrigo Díaz, al otro lado del emperador.'],
      ['Diego Porcelos', 'El conde que fundó Burgos en el año 884. Está en el centro de la fila inferior.'],
      ['Nuño Rasura', 'Uno de los dos jueces legendarios de Castilla.'],
      ['Laín Calvo', 'El otro juez. Según la leyenda, los castellanos los eligieron para no tener que ir hasta León a pedir justicia.'],
      ['La Virgen', 'Santa María, en el pequeño templete que corona el arco. La puerta lleva su nombre.'],
      ['Saeteras', 'Las torres son anteriores a la fachada. Esta puerta defendía la muralla del siglo XIV.'],
      ['Carteles', 'Alguien ha pegado anuncios en la torre. Una semana cualquiera de 1863.']
    ]
  },
  'old/gate1900.jpg': {
    credit: 'Fotografía de Joaquim Morelló, entre 1880 y 1926. Archivo del AFCEC, dominio público. La fecha es aproximada.',
    dots: [
      ['Una aguja al fondo', 'Una de las agujas de la Catedral se alinea con la puerta. Busca en el puente el punto desde el que coinciden.'],
      ['El ángel', 'El guardián de la ciudad, en el gran arco que hay sobre las estatuas.'],
      ['Carlos V', 'En el centro de la fila superior, entre Fernán González y el Cid.'],
      ['Diego Porcelos', 'El fundador, entre los dos jueces.'],
      ['A la entrada', 'Una mujer y un hombre se paran a hablar junto al arco.'],
      ['De paseo', 'Una mujer con un vestido largo y oscuro pasa por la acera.'],
      ['El puente', 'La barandilla del puente de Santa María se prolonga hasta la puerta.']
    ]
  }
};

export function reading(stop, lang) {
  if (lang !== 'es') return stop;
  if (stop.id !== 'santamaria') return spanishStop(stop);
  const pics = stop.pics.map(p => {
    const copy = pictures[p.url];
    return { ...p, credit: copy.credit || p.credit, dots: p.dots.map(([x, y], i) => [x, y, ...copy.dots[i]]) };
  });
  return { ...stop, ...es, pics, src: stop.src.map(([name, url], i) => [
    [name, 'Burgos renacentista, Terranostrum', 'Burgos amurallado, Terranostrum'][i], url
  ]) };
}
