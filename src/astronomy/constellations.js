/**
 * Real-Time Astronomical Sky & Constellation Engine
 *
 * Computes accurate Julian Date (JD), Greenwich Mean Sidereal Time (GMST),
 * Local Sidereal Time (LST), and converts real J2000 Equatorial coordinates
 * (Right Ascension in hours, Declination in degrees) to local Horizontal
 * coordinates (Altitude, Azimuth) and Three.js sky-dome Cartesian positions.
 */

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;

export const OBSERVER_PRESETS = [
  { id: 'nyc', label: 'New York', lat: 40.7128, lon: -74.006 },
  { id: 'tokyo', label: 'Neo-Tokyo', lat: 35.6762, lon: 139.6503 },
  { id: 'atlanta', label: 'Atlanta', lat: 33.749, lon: -84.388 },
  { id: 'kingston', label: 'Kingston', lat: 17.9714, lon: -76.7936 },
  { id: 'lagos', label: 'Lagos', lat: 6.5244, lon: 3.3792 },
  { id: 'london', label: 'London', lat: 51.5074, lon: -0.1278 },
  { id: 'sydney', label: 'Sydney (South)', lat: -33.8688, lon: 151.2093 }
];

/**
 * Real J2000 catalog of major constellation stars & bright navigational stars.
 * Format: [id, name, raHours, decDeg, magnitude, colorHex]
 */
export const STAR_CATALOG = [
  // --- ORION ---
  ['ori_bet', 'Betelgeuse', 5.9195, 7.4071, 0.42, 0xffaa77],
  ['ori_rig', 'Rigel', 5.2423, -8.2016, 0.13, 0xb8d8ff],
  ['ori_bel', 'Bellatrix', 5.4189, 6.3497, 1.64, 0xc8e0ff],
  ['ori_sai', 'Saiph', 5.7959, -9.6696, 2.09, 0xc8e0ff],
  ['ori_min', 'Mintaka', 5.5334, -0.2991, 2.23, 0xcce4ff],
  ['ori_aln', 'Alnilam', 5.6036, -1.2019, 1.69, 0xcce4ff],
  ['ori_alt', 'Alnitak', 5.6793, -1.9426, 1.77, 0xcce4ff],
  ['ori_mei', 'Meissa', 5.5856, 9.9342, 3.39, 0xcce4ff],

  // --- URSA MAJOR (Big Dipper) ---
  ['uma_dub', 'Dubhe', 11.0621, 61.7510, 1.79, 0xffd2a1],
  ['uma_mer', 'Merak', 11.0307, 56.3824, 2.37, 0xe8f0ff],
  ['uma_phe', 'Phecda', 11.8972, 53.6948, 2.44, 0xe8f0ff],
  ['uma_meg', 'Megrez', 12.2570, 57.0326, 3.31, 0xedf4ff],
  ['uma_ali', 'Alioth', 12.9005, 55.9598, 1.77, 0xe8f0ff],
  ['uma_miz', 'Mizar', 13.3988, 54.9254, 2.04, 0xe8f0ff],
  ['uma_alk', 'Alkaid', 13.7923, 49.3133, 1.86, 0xc8e0ff],

  // --- URSA MINOR (Little Dipper / Polaris) ---
  ['umi_pol', 'Polaris', 2.5303, 89.2641, 1.98, 0xfff4d6],
  ['umi_yil', 'Yildun', 17.5369, 86.5864, 4.35, 0xe8f0ff],
  ['umi_eps', 'Epsilon UMi', 16.7662, 82.0373, 4.21, 0xffe4b8],
  ['umi_zet', 'Zeta UMi', 15.7344, 77.7945, 4.29, 0xe8f0ff],
  ['umi_eta', 'Eta UMi', 16.2918, 75.7553, 4.95, 0xfff0d8],
  ['umi_koc', 'Kochab', 14.8451, 74.1555, 2.08, 0xffc68a],
  ['umi_phk', 'Pherkad', 15.3455, 71.8340, 3.05, 0xe8f0ff],

  // --- CASSIOPEIA ---
  ['cas_cap', 'Caph', 0.1529, 59.1498, 2.27, 0xfff2d6],
  ['cas_sch', 'Schedar', 0.6751, 56.5373, 2.23, 0xffcc94],
  ['cas_gam', 'Gamma Cas', 0.9451, 60.7167, 2.47, 0xc6deff],
  ['cas_ruc', 'Ruchbah', 1.4303, 60.2353, 2.68, 0xe8f0ff],
  ['cas_seg', 'Segin', 1.9066, 63.6701, 3.37, 0xc8e0ff],

  // --- CYGNUS (Northern Cross) ---
  ['cyg_den', 'Deneb', 20.6905, 45.2803, 1.25, 0xe4f0ff],
  ['cyg_sad', 'Sadr', 20.3705, 40.2567, 2.20, 0xfff1d0],
  ['cyg_alb', 'Albireo', 19.5120, 27.9597, 3.08, 0xffd096],
  ['cyg_gie', 'Gienah Cyg', 20.7702, 33.9703, 2.46, 0xffd2a0],
  ['cyg_del', 'Fawaris', 19.7496, 45.1308, 2.87, 0xdceaff],

  // --- LYRA ---
  ['lyr_veg', 'Vega', 18.6156, 38.7837, 0.03, 0xd6eaff],
  ['lyr_eps', 'Epsilon Lyr', 18.7393, 39.6699, 4.67, 0xe8f0ff],
  ['lyr_zet', 'Zeta Lyr', 18.7462, 37.6051, 4.34, 0xf2f4ff],
  ['lyr_bet', 'Sheliak', 18.8347, 33.3627, 3.52, 0xcce2ff],
  ['lyr_gam', 'Sulafat', 18.9824, 32.6896, 3.24, 0xd8e8ff],
  ['lyr_del', 'Delta Lyr', 18.9083, 36.8986, 4.22, 0xffb88c],

  // --- AQUILA ---
  ['aql_alt', 'Altair', 19.8464, 8.8683, 0.77, 0xf0f6ff],
  ['aql_tar', 'Tarazed', 19.7710, 10.6133, 2.72, 0xffc688],
  ['aql_als', 'Alshain', 19.9219, 6.4068, 3.71, 0xffe4b8],
  ['aql_zet', 'Okab', 19.0902, 13.8635, 2.99, 0xe6f0ff],
  ['aql_del', 'Delta Aql', 19.4249, 3.1148, 3.36, 0xf6f6ff],
  ['aql_lam', 'Al Thalimain', 19.1041, -4.8826, 3.43, 0xd4e6ff],
  ['aql_the', 'Theta Aql', 20.1883, -0.8215, 3.24, 0xdceaff],

  // --- CANIS MAJOR ---
  ['cma_sir', 'Sirius', 6.7525, -16.7161, -1.46, 0xdcf0ff],
  ['cma_mir', 'Mirzam', 6.3783, -17.9559, 1.98, 0xc2dcff],
  ['cma_mul', 'Muliphein', 7.0630, -15.6333, 4.11, 0xcce2ff],
  ['cma_wez', 'Wezen', 7.1399, -26.3932, 1.84, 0xfff0d0],
  ['cma_adh', 'Adhara', 6.9771, -28.9721, 1.50, 0xc2dcff],
  ['cma_alu', 'Aludra', 7.4016, -29.3031, 2.45, 0xc6deff],

  // --- TAURUS ---
  ['tau_ald', 'Aldebaran', 4.5987, 16.5093, 0.85, 0xffae74],
  ['tau_eln', 'Elnath', 5.4382, 28.6075, 1.65, 0xd2e6ff],
  ['tau_zet', 'Tianguan', 5.6274, 21.1425, 3.00, 0xc8e0ff],
  ['tau_eps', 'Ain', 4.4769, 19.1804, 3.53, 0xffd6a4],
  ['tau_gam', 'Prima Hyadum', 4.3299, 15.6276, 3.65, 0xffd8a8],
  ['tau_lam', 'Lambda Tau', 4.0112, 12.4903, 3.47, 0xcce2ff],
  ['tau_alc', 'Alcyone (Pleiades)', 3.7914, 24.1051, 2.87, 0xc2e2ff],

  // --- GEMINI ---
  ['gem_cas', 'Castor', 7.5767, 31.8883, 1.58, 0xe8f2ff],
  ['gem_pol', 'Pollux', 7.7553, 28.0262, 1.14, 0xffcc92],
  ['gem_alh', 'Alhena', 6.6285, 16.3993, 1.93, 0xe8f2ff],
  ['gem_was', 'Wasat', 7.3355, 21.9823, 3.53, 0xf8f6ea],
  ['gem_meb', 'Mebsuta', 6.7322, 25.1311, 2.98, 0xffd8a4],
  ['gem_tej', 'Tejat', 6.3827, 22.5136, 2.88, 0xffaa74],
  ['gem_xi', 'Alzirr', 6.7547, 12.8956, 3.35, 0xfff4df],

  // --- LEO ---
  ['leo_reg', 'Regulus', 10.1395, 11.9672, 1.35, 0xd0e4ff],
  ['leo_eta', 'Eta Leo', 10.1223, 16.7627, 3.52, 0xe8f2ff],
  ['leo_alg', 'Algieba', 10.3329, 19.8415, 2.01, 0xffcf94],
  ['leo_adh', 'Adhafera', 10.2782, 23.4173, 3.44, 0xfff4df],
  ['leo_ras', 'Rasalas', 9.8794, 26.0070, 3.88, 0xffca90],
  ['leo_eps', 'Algenubi', 9.7642, 23.7743, 2.98, 0xffd6a2],
  ['leo_zos', 'Zosma', 11.2351, 20.5237, 2.56, 0xedf4ff],
  ['leo_cho', 'Chertan', 11.2373, 15.4296, 3.33, 0xedf4ff],
  ['leo_den', 'Denebola', 11.8177, 14.5721, 2.14, 0xedf4ff],

  // --- SCORPIUS ---
  ['sco_ant', 'Antares', 16.4901, -26.4320, 0.96, 0xff8a5c],
  ['sco_gra', 'Acrab', 16.0906, -19.8055, 2.62, 0xc4deff],
  ['sco_dsc', 'Dschubba', 16.0056, -22.6217, 2.32, 0xc4deff],
  ['sco_pi', 'Pi Sco', 15.9809, -26.1141, 2.89, 0xc4deff],
  ['sco_tau', 'Paikauhale', 16.5981, -28.2160, 2.82, 0xc4deff],
  ['sco_eps', 'Larawag', 16.8361, -34.2932, 2.29, 0xffc688],
  ['sco_zet', 'Zeta Sco', 16.9098, -42.3621, 3.62, 0xffb878],
  ['sco_eta', 'Eta Sco', 17.2026, -43.2391, 3.33, 0xfff0d4],
  ['sco_sar', 'Sargas', 17.6219, -42.9978, 1.87, 0xfff0d0],
  ['sco_kap', 'Girtab', 17.7082, -39.0300, 2.41, 0xc6deff],
  ['sco_sha', 'Shaula', 17.5601, -37.1038, 1.63, 0xc4deff],

  // --- PEGASUS ---
  ['peg_mar', 'Markab', 23.0793, 15.2053, 2.49, 0xdcecff],
  ['peg_sch', 'Scheat', 23.0629, 28.0828, 2.42, 0xffa672],
  ['peg_alg', 'Algenib', 0.2206, 15.1836, 2.83, 0xc6deff],
  ['and_alp', 'Alpheratz', 0.1398, 29.0904, 2.06, 0xd4e6ff],
  ['peg_eni', 'Enif', 21.7364, 9.8750, 2.39, 0xffc482],
  ['peg_hom', 'Homam', 22.6909, 10.8314, 3.40, 0xd4e6ff],

  // --- CRUX (Southern Cross) ---
  ['cru_acr', 'Acrux', 12.4433, -63.0991, 0.76, 0xbcd8ff],
  ['cru_mim', 'Mimosa', 12.7953, -59.6888, 1.25, 0xbcd8ff],
  ['cru_gac', 'Gacrux', 12.5194, -57.1132, 1.63, 0xff9c68],
  ['cru_ima', 'Imai', 12.2525, -58.7489, 2.80, 0xc4deff],

  // --- Extra Bright Lone Navigational Stars ---
  ['boo_arc', 'Arcturus', 14.2610, 19.1824, -0.05, 0xffbc78],
  ['aur_cap', 'Capella', 5.2782, 45.9980, 0.08, 0xfff0c6],
  ['cmi_pro', 'Procyon', 7.6550, 5.2250, 0.34, 0xfff6e4],
  ['vir_spi', 'Spica', 13.4199, -11.1613, 0.97, 0xc2dcff],
  ['psa_fom', 'Fomalhaut', 22.9608, -29.6222, 1.16, 0xe8f2ff],
  ['car_can', 'Canopus', 6.3992, -52.6957, -0.74, 0xfff8ea],
  ['cen_rig', 'Alpha Centauri', 14.6601, -60.8340, -0.27, 0xfff2d2]
];

export const STAR_MAP = new Map(
  STAR_CATALOG.map(([id, name, ra, dec, mag, color]) => [id, { id, name, ra, dec, mag, color }])
);

export const CONSTELLATIONS = [
  {
    id: 'orion',
    name: 'Orion',
    subtitle: 'The Celestial Hunter',
    brightest: 'Rigel & Betelgeuse',
    lore: 'Twin giant beacons — crimson Betelgeuse and blue-white Rigel — anchor the winter wok-fire sky.',
    lines: [
      ['ori_bet', 'ori_mei'], ['ori_mei', 'ori_bel'], ['ori_bet', 'ori_bel'],
      ['ori_bet', 'ori_alt'], ['ori_bel', 'ori_min'],
      ['ori_min', 'ori_aln'], ['ori_aln', 'ori_alt'],
      ['ori_min', 'ori_rig'], ['ori_alt', 'ori_sai'], ['ori_rig', 'ori_sai']
    ]
  },
  {
    id: 'ursa-major',
    name: 'Ursa Major',
    subtitle: 'The Cosmic Wok Ladle',
    brightest: 'Alioth & Dubhe',
    lore: 'The Big Dipper — seven bright stars forming a giant sky ladle whose lip points straight to Polaris.',
    lines: [
      ['uma_dub', 'uma_mer'], ['uma_mer', 'uma_phe'], ['uma_phe', 'uma_meg'],
      ['uma_meg', 'uma_dub'], ['uma_meg', 'uma_ali'], ['uma_ali', 'uma_miz'],
      ['uma_miz', 'uma_alk']
    ]
  },
  {
    id: 'ursa-minor',
    name: 'Ursa Minor',
    subtitle: 'The North Star Anchor',
    brightest: 'Polaris',
    lore: 'Pinned to the northern celestial pole by Polaris — the entire night sky pivots around its handle tip.',
    lines: [
      ['umi_pol', 'umi_yil'], ['umi_yil', 'umi_eps'], ['umi_eps', 'umi_zet'],
      ['umi_zet', 'umi_koc'], ['umi_koc', 'umi_phk'], ['umi_phk', 'umi_eta'],
      ['umi_eta', 'umi_zet']
    ]
  },
  {
    id: 'cassiopeia',
    name: 'Cassiopeia',
    subtitle: 'The Neon Crown (W)',
    brightest: 'Schedar',
    lore: 'An unmistakable electric W blazing through the northern Milky Way across from the Big Dipper.',
    lines: [
      ['cas_cap', 'cas_sch'], ['cas_sch', 'cas_gam'],
      ['cas_gam', 'cas_ruc'], ['cas_ruc', 'cas_seg']
    ]
  },
  {
    id: 'cygnus',
    name: 'Cygnus',
    subtitle: 'The Northern Cross',
    brightest: 'Deneb',
    lore: 'A supergiant swan soaring down the Milky Way river, anchored by ultra-luminous Deneb.',
    lines: [
      ['cyg_den', 'cyg_sad'], ['cyg_sad', 'cyg_alb'],
      ['cyg_gie', 'cyg_sad'], ['cyg_sad', 'cyg_del']
    ]
  },
  {
    id: 'lyra',
    name: 'Lyra',
    subtitle: 'The Midnight Synth Harp',
    brightest: 'Vega',
    lore: 'Crowned by dazzling blue-white Vega — one corner of the Summer Triangle above rooftop alleys.',
    lines: [
      ['lyr_veg', 'lyr_eps'], ['lyr_veg', 'lyr_zet'], ['lyr_zet', 'lyr_bet'],
      ['lyr_bet', 'lyr_gam'], ['lyr_gam', 'lyr_del'], ['lyr_del', 'lyr_zet']
    ]
  },
  {
    id: 'aquila',
    name: 'Aquila',
    subtitle: 'The Cyber Eagle',
    brightest: 'Altair',
    lore: 'Fast-spinning Altair leads Aquila across the celestial equator, completing the Summer Triangle.',
    lines: [
      ['aql_tar', 'aql_alt'], ['aql_alt', 'aql_als'], ['aql_alt', 'aql_del'],
      ['aql_del', 'aql_zet'], ['aql_del', 'aql_lam'], ['aql_als', 'aql_the']
    ]
  },
  {
    id: 'canis-major',
    name: 'Canis Major',
    subtitle: 'Home of Sirius',
    brightest: 'Sirius (-1.46 mag)',
    lore: 'Follow Orion’s Belt downward to ignite Sirius — the brightest star in Earth’s entire night sky.',
    lines: [
      ['cma_mir', 'cma_sir'], ['cma_sir', 'cma_mul'], ['cma_sir', 'cma_wez'],
      ['cma_wez', 'cma_adh'], ['cma_wez', 'cma_alu']
    ]
  },
  {
    id: 'taurus',
    name: 'Taurus',
    subtitle: 'The Ember Bull & Pleiades',
    brightest: 'Aldebaran',
    lore: 'Fiery orange Aldebaran glares out of the Hyades V-cluster beneath the glittering Seven Sisters.',
    lines: [
      ['tau_eln', 'tau_eps'], ['tau_eps', 'tau_gam'], ['tau_gam', 'tau_ald'],
      ['tau_ald', 'tau_zet'], ['tau_gam', 'tau_lam'], ['tau_eps', 'tau_alc']
    ]
  },
  {
    id: 'gemini',
    name: 'Gemini',
    subtitle: 'The Twin Stars',
    brightest: 'Pollux & Castor',
    lore: 'Warm golden Pollux and crisp white Castor stand shoulder to shoulder above Orion’s raised hand.',
    lines: [
      ['gem_cas', 'gem_pol'], ['gem_cas', 'gem_meb'], ['gem_meb', 'gem_tej'],
      ['gem_pol', 'gem_was'], ['gem_was', 'gem_alh'], ['gem_was', 'gem_xi']
    ]
  },
  {
    id: 'leo',
    name: 'Leo',
    subtitle: 'The Sickle Lion',
    brightest: 'Regulus',
    lore: 'A regal backwards question-mark sickle leaping across the spring sky toward bright Denebola.',
    lines: [
      ['leo_reg', 'leo_eta'], ['leo_eta', 'leo_alg'], ['leo_alg', 'leo_adh'],
      ['leo_adh', 'leo_ras'], ['leo_ras', 'leo_eps'],
      ['leo_alg', 'leo_zos'], ['leo_zos', 'leo_den'], ['leo_den', 'leo_cho'],
      ['leo_cho', 'leo_reg']
    ]
  },
  {
    id: 'scorpius',
    name: 'Scorpius',
    subtitle: 'Heart of Antares',
    brightest: 'Antares',
    lore: 'A sweeping fishhook of stars centered on red supergiant Antares — rival to Mars in color and flame.',
    lines: [
      ['sco_gra', 'sco_dsc'], ['sco_dsc', 'sco_pi'], ['sco_dsc', 'sco_ant'],
      ['sco_ant', 'sco_tau'], ['sco_tau', 'sco_eps'], ['sco_eps', 'sco_zet'],
      ['sco_zet', 'sco_eta'], ['sco_eta', 'sco_sar'], ['sco_sar', 'sco_kap'],
      ['sco_kap', 'sco_sha']
    ]
  },
  {
    id: 'pegasus',
    name: 'Pegasus',
    subtitle: 'The Great Autumn Square',
    brightest: 'Enif & Alpheratz',
    lore: 'Four landmark stars framing a massive diamond high in the autumn sky.',
    lines: [
      ['peg_mar', 'peg_sch'], ['peg_sch', 'and_alp'], ['and_alp', 'peg_alg'],
      ['peg_alg', 'peg_mar'], ['peg_mar', 'peg_hom'], ['peg_hom', 'peg_eni']
    ]
  },
  {
    id: 'crux',
    name: 'Crux',
    subtitle: 'The Southern Cross',
    brightest: 'Acrux',
    lore: 'Iconic beacon of the Southern Hemisphere sky — select Sydney or a southern latitude to spot it.',
    lines: [
      ['cru_acr', 'cru_gac'], ['cru_mim', 'cru_ima']
    ]
  }
];

/**
 * Compute Julian Date from a JS Date object (UTC).
 */
export function getJulianDate(date) {
  return date.getTime() / 86400000 + 2440587.5;
}

/**
 * Compute Local Sidereal Time in degrees [0, 360).
 */
export function getLocalSiderealTimeDeg(date, lonDeg) {
  const jd = getJulianDate(date);
  const d = jd - 2451545.0; // Days since J2000.0
  // GMST in degrees (USNO approximation, accurate to ~0.001 deg)
  let gmst = 280.46061837 + 360.98564736629 * d;
  gmst = ((gmst % 360) + 360) % 360;
  return (((gmst + lonDeg) % 360) + 360) % 360;
}

/**
 * Convert Equatorial (RA hours, Dec deg) -> Horizontal (Alt deg, Az deg)
 * Azimuth: 0 = North, 90 = East, 180 = South, 270 = West.
 */
export function equatorialToHorizontal(raHours, decDeg, latDeg, lstDeg) {
  const raDeg = raHours * 15.0;
  let haDeg = lstDeg - raDeg;
  haDeg = ((haDeg % 360) + 360) % 360;

  const ha = haDeg * DEG2RAD;
  const dec = decDeg * DEG2RAD;
  const lat = latDeg * DEG2RAD;

  const sinAlt = Math.sin(dec) * Math.sin(lat) + Math.cos(dec) * Math.cos(lat) * Math.cos(ha);
  const alt = Math.asin(Math.max(-1, Math.min(1, sinAlt)));

  const cosAlt = Math.cos(alt);
  let az = 0;
  if (Math.abs(cosAlt) > 1e-6) {
    const sinAz = (-Math.cos(dec) * Math.sin(ha)) / cosAlt;
    const cosAz = (Math.sin(dec) - Math.sin(alt) * Math.sin(lat)) / (cosAlt * Math.cos(lat));
    az = Math.atan2(sinAz, cosAz);
    if (az < 0) az += Math.PI * 2;
  }

  return {
    altDeg: alt * RAD2DEG,
    azDeg: az * RAD2DEG,
    altRad: alt,
    azRad: az
  };
}

/**
 * Convert Horizontal (altRad, azRad) to Three.js world position on a sky dome of `radius`.
 * Convention: -Z = North, +X = East, +Z = South, -X = West, +Y = Zenith.
 */
export function horizontalToCartesian(altRad, azRad, radius = 140) {
  const cosAlt = Math.cos(altRad);
  const x = radius * cosAlt * Math.sin(azRad);
  const y = radius * Math.sin(altRad);
  const z = -radius * cosAlt * Math.cos(azRad);
  return { x, y, z };
}

/**
 * Format LST degrees as HHh MMm string for the astronomical HUD.
 */
export function formatLST(lstDeg) {
  const totalHours = lstDeg / 15;
  const hrs = Math.floor(totalHours);
  const mins = Math.floor((totalHours - hrs) * 60);
  return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`;
}

/**
 * Compass direction string from azimuth degrees.
 */
export function azimuthToCompass(azDeg) {
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(azDeg / 45) % 8];
}
