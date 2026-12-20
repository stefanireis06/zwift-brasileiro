import { IBIRAPUERA, IBIRAPUERA_CONTROL } from './ibirapuera.js';
import { CENTRO } from './centro.js';
import { PONTE } from './ponte.js';
import { IPANEMA } from './ipanema.js';
import { PAINEIRAS } from './paineiras.js';
import { LAGOA } from './lagoa.js';
import { JARDIM } from './jardim.js';
import { GRACIOSA } from './graciosa.js';

// Catálogo: 5 cenários de corrida e 3 de bike (lista escolhida pela Stefani).
export const SCENES = [
  { ...IBIRAPUERA, goalKm: 5, shape: IBIRAPUERA_CONTROL, short: 'voltas no parque' },
  CENTRO,
  PONTE,
  IPANEMA,
  PAINEIRAS,
  LAGOA,
  JARDIM,
  GRACIOSA,
];
