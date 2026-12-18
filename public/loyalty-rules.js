// The station stores Tunisian dinars as integer millimes.
export const earnPoints = (millimes) => Math.round((millimes * 7) / 10000);
export const tier = (points) => (points >= 250 ? 'gold' : points >= 100 ? 'silver' : 'bronze');
export const tiers = [
  [
    'bronze',
    'Bronze',
    'Bronzo',
    '0 – 99',
    'Cagnotte et offres de bienvenue.',
    'Raccolta punti e offerte di benvenuto.',
  ],
  ['silver', 'Argent', 'Argento', '100 – 249', '−10 % le mercredi.', '−10% il mercoledì.'],
  [
    'gold',
    'Or',
    'Oro',
    '250 +',
    '−15 % et priorité de réservation.',
    '−15% e priorità di prenotazione.',
  ],
];
export const rewards = [
  // Keep the stored reward ID so existing vouchers remain valid.
  { id: 'express', cost: 100, fr: 'Lavage extérieur offert', it: 'Lavaggio esterno gratuito' },
  { id: 'vacuum', cost: 40, fr: 'Aspiration offerte', it: 'Aspirazione gratuita' },
  { id: 'scent', cost: 25, fr: 'Parfum voiture offert', it: 'Profumo auto gratuito' },
  { id: 'premium', cost: 60, fr: '−20 % sur Premium', it: '−20% sul Premium' },
];
