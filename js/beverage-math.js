const sum = values => values.reduce((total, n) => total + n, 0);

// Largest remainders keep the displayed whole numbers equal to the total.
// Integer numerators let equal remainders resolve in the original order.
function allocate(total, weights) {
  const divisor = sum(weights);
  const numerators = weights.map(weight => total * weight);
  const counts = numerators.map(n => Math.floor(n / divisor));
  const order = numerators.map((_, i) => i)
    .sort((a, b) => numerators[b] % divisor - numerators[a] % divisor);
  for (const i of order.slice(0, total - sum(counts))) counts[i]++;
  return counts;
}

export function balance(values, index, percent) {
  const target = Math.min(100, Math.max(0, Math.round(percent)));
  const others = values.filter((_, i) => i !== index);
  // When backing down from 100%, the other categories start with equal shares.
  if (!sum(others)) others.fill(1);
  const result = allocate(100 - target, others);
  result.splice(index, 0, target);
  return result;
}

export function calculate({ guests, hours, ratios, split, styles, toast }) {
  const perGuest = 2 + (hours - 1);
  const total = Math.ceil(guests * perGuest);
  const counts = allocate(total, ratios);
  const [wine, beer, spirits, soft] = counts;
  const styleCounts = split ? allocate(wine, styles) : [];
  const styleBottles = styleCounts.map(drinks => Math.ceil(drinks / 5));
  // Round up each style separately so every pour has a matching bottle.
  const wineBottles = split ? sum(styleBottles) : Math.ceil(wine / 5);
  return {
    perGuest, total, counts, styleCounts, styleBottles, wineBottles,
    wineCases: Math.ceil(wineBottles / 12),
    beerPacks: Math.ceil(beer / 24),
    spiritBottles: Math.ceil(spirits / 16),
    softPacks: Math.ceil(soft / 12),
    softLiters: Math.ceil(soft * 354.882 / 2000), // 12 fl oz servings in 2 L bottles
    toastBottles: toast ? Math.ceil(guests / 6) : 0,
  };
}
