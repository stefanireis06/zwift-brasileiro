import { IBIRAPUERA } from './ibirapuera.js';
import { IBIRA } from './tracados.js';
import { CENTRO } from './centro.js';
import { SALVADOR } from './salvador.js';
import { IPANEMA } from './ipanema.js';
import { PAINEIRAS } from './paineiras.js';
import { LAGOA } from './lagoa.js';
import { ATERRO } from './aterro.js';
import { GRACIOSA } from './graciosa.js';
import { PINHEIROS } from './pinheiros.js';
import { RASTRO } from './rastro.js';
import { NITEROI } from './niteroi.js';

// Catálogo: 5 cenários de corrida e 6 de bike.
export const SCENES = [
  { ...IBIRAPUERA, goalKm: 5, shape: IBIRA, short: 'voltas no parque' },
  CENTRO,
  IPANEMA,
  PAINEIRAS,
  SALVADOR,
  LAGOA,
  ATERRO,
  PINHEIROS,
  GRACIOSA,
  RASTRO,
  NITEROI,
];
