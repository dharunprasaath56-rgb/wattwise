export const APPLIANCE_CATALOG = [
  { key: 'Fridge', icon: 'Refrigerator', defaultKwh: 120, hoursPerDay: 24 },
  { key: 'Washing Machine', icon: 'WashingMachine', defaultKwh: 30, hoursPerDay: 1 },
  { key: 'AC', icon: 'AirVent', defaultKwh: 180, hoursPerDay: 8 },
  { key: 'TV', icon: 'Tv', defaultKwh: 45, hoursPerDay: 5 },
  { key: 'Fan', icon: 'Fan', defaultKwh: 25, hoursPerDay: 10 },
  { key: 'Stove', icon: 'CookingPot', defaultKwh: 20, hoursPerDay: 1.5 },
  { key: 'Oven', icon: 'Microwave', defaultKwh: 35, hoursPerDay: 1 },
  { key: 'Charging', icon: 'Smartphone', defaultKwh: 15, hoursPerDay: 3 },
] as const;

export type ApplianceKey = (typeof APPLIANCE_CATALOG)[number]['key'];

export function getUsageLevel(kwh: number): 'low' | 'medium' | 'high' {
  if (kwh < 40) return 'low';
  if (kwh < 100) return 'medium';
  return 'high';
}

export function usageColor(level: 'low' | 'medium' | 'high') {
  switch (level) {
    case 'low':
      return { bar: '#00e678', border: 'rgba(0,230,120,0.5)' };
    case 'medium':
      return { bar: '#ffc04d', border: 'rgba(255,192,77,0.5)' };
    case 'high':
      return { bar: '#ff5252', border: 'rgba(255,82,82,0.6)' };
  }
}

export function estimateUsage(
  selected: string[],
  totalUnits: number,
): { name: string; kwh: number; percentage: number; level: 'low' | 'medium' | 'high' }[] {
  const base = selected.map((s) => {
    const entry = APPLIANCE_CATALOG.find((a) => a.key === s);
    return { name: s, kwh: entry?.defaultKwh ?? 20 };
  });
  const totalBase = base.reduce((sum, b) => sum + b.kwh, 0) || 1;
  return base.map((b) => {
    const kwh = Math.round((b.kwh / totalBase) * totalUnits);
    const percentage = Math.round((b.kwh / totalBase) * 100);
    return { name: b.name, kwh, percentage, level: getUsageLevel(kwh) };
  });
}
