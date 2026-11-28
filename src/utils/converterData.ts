/**
 * Unit Converter categories, units, and conversion factors
 */

export interface Unit {
  id: string;
  name: string;
  symbol: string;
  ratio: number; // Ratio relative to base unit
  toBase?: (val: number) => number;
  fromBase?: (baseVal: number) => number;
}

export interface UnitCategory {
  id: string;
  name: string;
  iconName: string;
  baseUnit: string;
  units: Unit[];
}

export const UNIT_CATEGORIES: UnitCategory[] = [
  {
    id: 'length',
    name: 'Panjang & Jarak',
    iconName: 'Ruler',
    baseUnit: 'm',
    units: [
      { id: 'km', name: 'Kilometer', symbol: 'km', ratio: 1000 },
      { id: 'm', name: 'Meter', symbol: 'm', ratio: 1 },
      { id: 'cm', name: 'Centimeter', symbol: 'cm', ratio: 0.01 },
      { id: 'mm', name: 'Milimeter', symbol: 'mm', ratio: 0.001 },
      { id: 'mi', name: 'Mil (Mile)', symbol: 'mi', ratio: 1609.344 },
      { id: 'yd', name: 'Yard', symbol: 'yd', ratio: 0.9144 },
      { id: 'ft', name: 'Kaki (Feet)', symbol: 'ft', ratio: 0.3048 },
      { id: 'in', name: 'Inci (Inch)', symbol: 'in', ratio: 0.0254 },
    ],
  },
  {
    id: 'mass',
    name: 'Massa & Berat',
    iconName: 'Scale',
    baseUnit: 'kg',
    units: [
      { id: 't', name: 'Ton Metrik', symbol: 't', ratio: 1000 },
      { id: 'kg', name: 'Kilogram', symbol: 'kg', ratio: 1 },
      { id: 'g', name: 'Gram', symbol: 'g', ratio: 0.001 },
      { id: 'mg', name: 'Miligram', symbol: 'mg', ratio: 0.000001 },
      { id: 'lb', name: 'Pon (Pound)', symbol: 'lb', ratio: 0.45359237 },
      { id: 'oz', name: 'Ons (Ounce)', symbol: 'oz', ratio: 0.0283495231 },
    ],
  },
  {
    id: 'temperature',
    name: 'Suhu / Temperatur',
    iconName: 'Thermometer',
    baseUnit: 'c',
    units: [
      {
        id: 'c',
        name: 'Celsius',
        symbol: '°C',
        ratio: 1,
        toBase: (v) => v,
        fromBase: (v) => v,
      },
      {
        id: 'f',
        name: 'Fahrenheit',
        symbol: '°F',
        ratio: 1,
        toBase: (v) => ((v - 32) * 5) / 9,
        fromBase: (v) => (v * 9) / 5 + 32,
      },
      {
        id: 'k',
        name: 'Kelvin',
        symbol: 'K',
        ratio: 1,
        toBase: (v) => v - 273.15,
        fromBase: (v) => v + 273.15,
      },
      {
        id: 'r',
        name: 'Reamur',
        symbol: '°R',
        ratio: 1,
        toBase: (v) => (v * 5) / 4,
        fromBase: (v) => (v * 4) / 5,
      },
    ],
  },
  {
    id: 'data',
    name: 'Data Digital',
    iconName: 'HardDrive',
    baseUnit: 'B',
    units: [
      { id: 'b', name: 'Byte', symbol: 'B', ratio: 1 },
      { id: 'kb', name: 'Kilobyte', symbol: 'KB', ratio: 1024 },
      { id: 'mb', name: 'Megabyte', symbol: 'MB', ratio: 1024 ** 2 },
      { id: 'gb', name: 'Gigabyte', symbol: 'GB', ratio: 1024 ** 3 },
      { id: 'tb', name: 'Terabyte', symbol: 'TB', ratio: 1024 ** 4 },
      { id: 'pb', name: 'Petabyte', symbol: 'PB', ratio: 1024 ** 5 },
    ],
  },
  {
    id: 'area',
    name: 'Luas Area',
    iconName: 'Square',
    baseUnit: 'sqm',
    units: [
      { id: 'sqkm', name: 'Kilometer Persegi', symbol: 'km²', ratio: 1_000_000 },
      { id: 'ha', name: 'Hektar', symbol: 'ha', ratio: 10_000 },
      { id: 'a', name: 'Are', symbol: 'a', ratio: 100 },
      { id: 'sqm', name: 'Meter Persegi', symbol: 'm²', ratio: 1 },
      { id: 'sqft', name: 'Kaki Persegi (sq ft)', symbol: 'ft²', ratio: 0.092903 },
      { id: 'acre', name: 'Ekar (Acre)', symbol: 'ac', ratio: 4046.856 },
    ],
  },
  {
    id: 'volume',
    name: 'Volume & Kapasitas',
    iconName: 'Box',
    baseUnit: 'l',
    units: [
      { id: 'cum', name: 'Meter Kubik', symbol: 'm³', ratio: 1000 },
      { id: 'l', name: 'Liter', symbol: 'L', ratio: 1 },
      { id: 'ml', name: 'Mililiter', symbol: 'mL', ratio: 0.001 },
      { id: 'gal', name: 'Galon (US)', symbol: 'gal', ratio: 3.78541 },
      { id: 'cup', name: 'Cangkir (Cup)', symbol: 'cup', ratio: 0.24 },
    ],
  },
  {
    id: 'speed',
    name: 'Kecepatan',
    iconName: 'Gauge',
    baseUnit: 'kmh',
    units: [
      { id: 'kmh', name: 'Kilometer per Jam', symbol: 'km/jam', ratio: 1 },
      { id: 'ms', name: 'Meter per Detik', symbol: 'm/s', ratio: 3.6 },
      { id: 'mph', name: 'Mil per Jam (mph)', symbol: 'mph', ratio: 1.60934 },
      { id: 'knot', name: 'Knot', symbol: 'kn', ratio: 1.852 },
    ],
  },
];

export function convertUnits(
  value: number,
  fromUnitId: string,
  toUnitId: string,
  category: UnitCategory
): number {
  if (isNaN(value)) return 0;
  if (fromUnitId === toUnitId) return value;

  const fromUnit = category.units.find((u) => u.id === fromUnitId);
  const toUnit = category.units.find((u) => u.id === toUnitId);

  if (!fromUnit || !toUnit) return value;

  // Temperature with custom functions
  if (fromUnit.toBase && toUnit.fromBase) {
    const baseVal = fromUnit.toBase(value);
    return toUnit.fromBase(baseVal);
  }

  // Linear conversion
  const baseValue = value * fromUnit.ratio;
  return baseValue / toUnit.ratio;
}
