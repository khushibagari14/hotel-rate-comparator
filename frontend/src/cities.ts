import delhi from './assets/delhi.svg';
import goa from './assets/goa.svg';
import mumbai from './assets/mumbai.svg';

export interface City {
  name: string;
  image: string;
}

/** The cities the mock suppliers have hotels in. */
export const cities: readonly City[] = [
  { name: 'Delhi', image: delhi },
  { name: 'Mumbai', image: mumbai },
  { name: 'Goa', image: goa },
];

export function findCity(name: string): City | undefined {
  const wanted = name.trim().toLowerCase();
  return cities.find((city) => city.name.toLowerCase() === wanted);
}
