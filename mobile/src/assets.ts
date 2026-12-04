// Sample photos. People: randomuser.me. Places and things: Unsplash.
// require() of a bundled image gives a number, which every Image accepts.
export const faces: Record<string, number> = {
  ada: require('../assets/people/ada.jpg'),
  bola: require('../assets/people/bola.jpg'),
  chen: require('../assets/people/chen.jpg'),
  dami: require('../assets/people/dami.jpg'),
  esi: require('../assets/people/esi.jpg'),
  femi: require('../assets/people/femi.jpg'),
  grace: require('../assets/people/grace.jpg'),
  hana: require('../assets/people/hana.jpg'),
  ife: require('../assets/people/ife.jpg'),
  jude: require('../assets/people/jude.jpg'),
  kofi: require('../assets/people/kofi.jpg'),
  lola: require('../assets/people/lola.jpg'),
  maya: require('../assets/people/maya.jpg'),
  nia: require('../assets/people/nia.jpg'),
  priya: require('../assets/people/priya.jpg'),
  rae: require('../assets/people/rae.jpg'),
  ola: require('../assets/people/ola.jpg'),
  sol: require('../assets/people/sol.jpg'),
  kemi: require('../assets/people/kemi.jpg'),
  tunde: require('../assets/people/tunde.jpg'),
  edem: require('../assets/people/edem.jpg'),
};

export const photos: Record<string, number> = {
  barber1: require('../assets/photos/barber1.jpg'),
  barber2: require('../assets/photos/barber2.jpg'),
  barber3: require('../assets/photos/barber3.jpg'),
  barber4: require('../assets/photos/barber4.jpg'),
  veg2: require('../assets/photos/veg2.jpg'),
  veg3: require('../assets/photos/veg3.jpg'),
  yoga2: require('../assets/photos/yoga2.jpg'),
  bread1: require('../assets/photos/bread1.jpg'),
  coffee2: require('../assets/photos/coffee2.jpg'),
  bike1: require('../assets/photos/bike1.jpg'),
  foot2: require('../assets/photos/foot2.jpg'),
  dog2: require('../assets/photos/dog2.jpg'),
  solar1: require('../assets/photos/solar1.jpg'),
  study1: require('../assets/photos/study1.jpg'),
  skip1: require('../assets/photos/skip1.jpg'),
  hero_barber: require('../assets/photos/hero_barber.jpg'),
  hero_veg: require('../assets/photos/hero_veg.jpg'),
  // crews (copied from the mockup's out/ folder; Unsplash)
  c_garage: require('../assets/photos/c_garage.jpg'),
  c_garage2: require('../assets/photos/c_garage2.jpg'),
  c_hall: require('../assets/photos/c_hall.jpg'),
  c_hands: require('../assets/photos/c_hands.jpg'),
  c_load: require('../assets/photos/c_load.jpg'),
  c_toys: require('../assets/photos/c_toys.jpg'),
  c_toys2: require('../assets/photos/c_toys2.jpg'),
  c_van: require('../assets/photos/c_van.jpg'),
  c_vols: require('../assets/photos/c_vols.jpg'),
};

/** Face for a sample neighbour's name, if we have one. */
export const faceFor = (name?: string) => (name ? faces[name.toLowerCase()] : undefined);
