import React, { useState } from 'react';
import {
  Ruler,
  Scale,
  Thermometer,
  HardDrive,
  Square,
  Box,
  Gauge,
  ArrowRightLeft,
} from 'lucide-react';
import { UNIT_CATEGORIES, UnitCategory, convertUnits } from '../utils/converterData';
import { formatDisplayNumber } from '../utils/mathEngine';

interface UnitConverterProps {
  locale: 'id' | 'en';
}

export const UnitConverter: React.FC<UnitConverterProps> = ({ locale }) => {
  const [selectedCatId, setSelectedCatId] = useState<string>('length');
  const [inputValue, setInputValue] = useState<string>('1');
  const [fromUnitId, setFromUnitId] = useState<string>('m');
  const [toUnitId, setToUnitId] = useState<string>('cm');

  const currentCategory: UnitCategory =
    UNIT_CATEGORIES.find((c) => c.id === selectedCatId) || UNIT_CATEGORIES[0];

  const handleCategoryChange = (catId: string) => {
    setSelectedCatId(catId);
    const cat = UNIT_CATEGORIES.find((c) => c.id === catId);
    if (cat && cat.units.length >= 2) {
      setFromUnitId(cat.units[0].id);
      setToUnitId(cat.units[1].id);
    }
  };

  const handleSwap = () => {
    setFromUnitId(toUnitId);
    setToUnitId(fromUnitId);
  };

  const numVal = parseFloat(inputValue) || 0;
  const convertedResult = convertUnits(numVal, fromUnitId, toUnitId, currentCategory);

  const getCategoryIcon = (iconName: string) => {
    switch (iconName) {
      case 'Ruler':
        return <Ruler className="w-4 h-4" />;
      case 'Scale':
        return <Scale className="w-4 h-4" />;
      case 'Thermometer':
        return <Thermometer className="w-4 h-4" />;
      case 'HardDrive':
        return <HardDrive className="w-4 h-4" />;
      case 'Square':
        return <Square className="w-4 h-4" />;
      case 'Box':
        return <Box className="w-4 h-4" />;
      case 'Gauge':
        return <Gauge className="w-4 h-4" />;
      default:
        return <Ruler className="w-4 h-4" />;
    }
  };

  const formatConverted = (val: number) => {
    if (isNaN(val) || !isFinite(val)) return '0';
    // If very small or large, use standard or precision
    if (Math.abs(val) > 0 && Math.abs(val) < 0.0001) {
      return val.toExponential(4);
    }
    const rounded = Number(Math.round(Number(val + 'e+6')) + 'e-6');
    return formatDisplayNumber(rounded.toString(), locale);
  };

  const fromUnit = currentCategory.units.find((u) => u.id === fromUnitId);
  const toUnit = currentCategory.units.find((u) => u.id === toUnitId);

  return (
    <div className="w-full flex flex-col gap-4">
      {/* Category Pills / Segmented Bar */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl overflow-x-auto scrollbar-none">
        {UNIT_CATEGORIES.map((cat) => {
          const isActive = cat.id === currentCategory.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryChange(cat.id)}
              className={`py-2 px-3 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {getCategoryIcon(cat.iconName)}
              <span>{cat.name}</span>
            </button>
          );
        })}
      </div>

      {/* Main Converter Card */}
      <div className="bg-slate-50 dark:bg-slate-950/60 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col gap-4">
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3 items-center">
          {/* Source Input */}
          <div className="md:col-span-3 flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Dari</span>
            <div className="flex flex-col gap-2">
              <input
                type="number"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                className="w-full h-12 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono-numbers text-lg sm:text-xl font-bold focus:outline-none focus:ring-2 focus:ring-amber-500"
                placeholder="1"
                aria-label="Nilai asal"
              />
              <select
                value={fromUnitId}
                onChange={(e) => setFromUnitId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
                aria-label="Satuan asal"
              >
                {currentCategory.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.symbol})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Swap Button */}
          <div className="md:col-span-1 flex items-center justify-center pt-2 md:pt-5">
            <button
              type="button"
              onClick={handleSwap}
              className="p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 active:scale-95 transition-all shadow-sm"
              title="Tukar Satuan (Swap)"
              aria-label="Tukar Satuan"
            >
              <ArrowRightLeft className="w-5 h-5" />
            </button>
          </div>

          {/* Target Output */}
          <div className="md:col-span-3 flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Ke</span>
            <div className="flex flex-col gap-2">
              <div className="w-full h-12 px-3 rounded-xl border border-amber-300 dark:border-amber-700/60 bg-amber-500/10 dark:bg-amber-950/30 text-slate-900 dark:text-white font-mono-numbers text-lg sm:text-xl font-bold flex items-center overflow-x-auto whitespace-nowrap scrollbar-none">
                {formatConverted(convertedResult)}
              </div>
              <select
                value={toUnitId}
                onChange={(e) => setToUnitId(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 text-xs sm:text-sm font-medium focus:outline-none focus:ring-2 focus:ring-amber-500 cursor-pointer"
                aria-label="Satuan tujuan"
              >
                {currentCategory.units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.symbol})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Conversion Formula Info */}
        {fromUnit && toUnit && (
          <div className="text-xs text-slate-500 dark:text-slate-400 border-t border-slate-200 dark:border-slate-800 pt-3 flex flex-wrap items-center justify-between gap-2">
            <span>
              1 {fromUnit.symbol} = {formatConverted(convertUnits(1, fromUnitId, toUnitId, currentCategory))} {toUnit.symbol}
            </span>
            <span>Kategori: {currentCategory.name}</span>
          </div>
        )}
      </div>

      {/* Quick Matrix: All units in this category calculated at once */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
          Konversi Instan ke Semua Satuan ({currentCategory.name})
        </span>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
          {currentCategory.units.map((u) => {
            const val = convertUnits(numVal, fromUnitId, u.id, currentCategory);
            const isSelected = u.id === toUnitId;
            return (
              <div
                key={u.id}
                onClick={() => setToUnitId(u.id)}
                className={`p-3 rounded-xl border cursor-pointer transition-all ${
                  isSelected
                    ? 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 dark:border-amber-700'
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                }`}
              >
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {u.name}
                </div>
                <div className="font-mono-numbers text-sm font-bold text-slate-900 dark:text-white truncate mt-0.5">
                  {formatConverted(val)} <span className="text-xs font-normal text-slate-500">{u.symbol}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
