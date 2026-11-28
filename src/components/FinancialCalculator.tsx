import React, { useState, useId } from 'react';
import { Tag, CreditCard, TrendingUp, Users, DollarSign, Percent } from 'lucide-react';
import { formatDisplayNumber } from '../utils/mathEngine';

interface FinancialCalculatorProps {
  locale: 'id' | 'en';
}

type FinancialTab = 'discount' | 'loan' | 'margin';

export const FinancialCalculator: React.FC<FinancialCalculatorProps> = ({ locale }) => {
  const [subTab, setSubTab] = useState<FinancialTab>('discount');

  // --- Sub-calc 1: Discount & Tax / PPN ---
  const [originalPrice, setOriginalPrice] = useState<string>('500000');
  const [discountPercent, setDiscountPercent] = useState<string>('20');
  const [extraDiscount, setExtraDiscount] = useState<string>('0');
  const [taxPercent, setTaxPercent] = useState<string>('11'); // Default PPN Indonesia 11%
  const [tipPercent, setTipPercent] = useState<string>('0');
  const [splitCount, setSplitCount] = useState<string>('1');

  // --- Sub-calc 2: Loan / Kredit & Cicilan ---
  const [loanPrincipal, setLoanPrincipal] = useState<string>('100000000');
  const [loanInterestRate, setLoanInterestRate] = useState<string>('8.5');
  const [loanTenureMonths, setLoanTenureMonths] = useState<string>('36');
  const [loanType, setLoanType] = useState<'annuity' | 'flat'>('annuity');

  // --- Sub-calc 3: Margin & Markup ---
  const [costPrice, setCostPrice] = useState<string>('75000');
  const [sellingPrice, setSellingPrice] = useState<string>('100000');
  const [targetMargin, setTargetMargin] = useState<string>('');

  // Form input unique IDs for accessibility
  const origPriceId = useId();
  const discPercentId = useId();
  const extraDiscId = useId();
  const taxId = useId();
  const tipId = useId();
  const splitId = useId();
  const loanPrincId = useId();
  const loanRateId = useId();
  const loanTenureId = useId();
  const costPriceId = useId();
  const sellPriceId = useId();
  const targetMarginId = useId();

  // Helper formatting for currency
  const formatCur = (val: number) => {
    if (isNaN(val) || !isFinite(val)) return '0';
    return formatDisplayNumber(Math.round(val).toString(), locale);
  };

  // 1. Discount calculations
  const orig = Math.max(0, parseFloat(originalPrice) || 0);
  const disc1 = Math.max(0, Math.min(100, parseFloat(discountPercent) || 0));
  const disc2 = Math.max(0, Math.min(100, parseFloat(extraDiscount) || 0));
  const tax = Math.max(0, parseFloat(taxPercent) || 0);
  const tip = Math.max(0, parseFloat(tipPercent) || 0);
  const people = Math.max(1, parseInt(splitCount, 10) || 1);

  // Cascading discount calculation: e.g. 50% + 20%
  const priceAfterDisc1 = orig * (1 - disc1 / 100);
  const priceAfterDisc2 = priceAfterDisc1 * (1 - disc2 / 100);
  const totalSavings = orig - priceAfterDisc2;

  const tipAmount = priceAfterDisc2 * (tip / 100);
  const taxAmount = (priceAfterDisc2 + tipAmount) * (tax / 100);
  const finalTotal = priceAfterDisc2 + tipAmount + taxAmount;
  const perPerson = finalTotal / people;

  // 2. Loan calculations
  const P = Math.max(0, parseFloat(loanPrincipal) || 0);
  const annualRate = Math.max(0, parseFloat(loanInterestRate) || 0);
  const n = Math.max(1, parseInt(loanTenureMonths, 10) || 1);

  let monthlyInstallment = 0;
  let totalInterest = 0;
  let totalLoanPayment = 0;

  if (loanType === 'flat') {
    // Flat interest
    const annualInterestAmount = P * (annualRate / 100);
    totalInterest = annualInterestAmount * (n / 12);
    totalLoanPayment = P + totalInterest;
    monthlyInstallment = totalLoanPayment / n;
  } else {
    // Annuity / Effective interest
    const r = annualRate / 100 / 12;
    if (r === 0) {
      monthlyInstallment = P / n;
      totalLoanPayment = P;
      totalInterest = 0;
    } else {
      const factor = Math.pow(1 + r, n);
      monthlyInstallment = (P * (r * factor)) / (factor - 1);
      totalLoanPayment = monthlyInstallment * n;
      totalInterest = totalLoanPayment - P;
    }
  }

  // 3. Margin & Markup calculations
  const c = Math.max(0, parseFloat(costPrice) || 0);
  const s = Math.max(0, parseFloat(sellingPrice) || 0);
  const profit = s - c;
  const marginPct = s > 0 ? (profit / s) * 100 : 0;
  const markupPct = c > 0 ? (profit / c) * 100 : 0;

  const calculatedSellingPriceFromMargin =
    targetMargin && parseFloat(targetMargin) < 100 && parseFloat(targetMargin) > 0
      ? c / (1 - parseFloat(targetMargin) / 100)
      : 0;

  return (
    <div className="w-full flex flex-col gap-4">
      {/* Sub tabs */}
      <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
        <button
          type="button"
          onClick={() => setSubTab('discount')}
          className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
            subTab === 'discount'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Tag className="w-3.5 h-3.5" />
          <span>Diskon & PPN</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('loan')}
          className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
            subTab === 'loan'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>Kredit & Cicilan</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab('margin')}
          className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap ${
            subTab === 'margin'
              ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <TrendingUp className="w-3.5 h-3.5" />
          <span>Margin & Laba</span>
        </button>
      </div>

      {/* Tab 1: Diskon & Pajak (PPN) */}
      {subTab === 'discount' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-3 bg-slate-50 dark:bg-slate-950/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Parameter Pembelian
            </span>

            <div>
              <label htmlFor={origPriceId} className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Harga Asli (Rp)
              </label>
              <input
                id={origPriceId}
                type="number"
                value={originalPrice}
                onChange={(e) => setOriginalPrice(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono-numbers text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                placeholder="500000"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor={discPercentId} className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Diskon Utama (%)
                </label>
                <div className="relative">
                  <input
                    id={discPercentId}
                    type="number"
                    value={discountPercent}
                    onChange={(e) => setDiscountPercent(e.target.value)}
                    className="w-full h-10 px-3 pr-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono-numbers text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <Percent className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-3" />
                </div>
              </div>
              <div>
                <label htmlFor={extraDiscId} className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Diskon Tambahan (%)
                </label>
                <div className="relative">
                  <input
                    id={extraDiscId}
                    type="number"
                    value={extraDiscount}
                    onChange={(e) => setExtraDiscount(e.target.value)}
                    className="w-full h-10 px-3 pr-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono-numbers text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                    placeholder="0"
                  />
                  <Percent className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-3" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor={taxId} className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Pajak / PPN (%)
                </label>
                <div className="flex gap-1 items-center">
                  <input
                    id={taxId}
                    type="number"
                    value={taxPercent}
                    onChange={(e) => setTaxPercent(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono-numbers text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <button
                    type="button"
                    onClick={() => setTaxPercent('11')}
                    className="px-2 h-10 rounded-lg text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                    title="PPN 11%"
                  >
                    11%
                  </button>
                  <button
                    type="button"
                    onClick={() => setTaxPercent('12')}
                    className="px-2 h-10 rounded-lg text-[11px] font-semibold border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700"
                    title="PPN 12%"
                  >
                    12%
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor={tipId} className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Service / Tip (%)
                </label>
                <input
                  id={tipId}
                  type="number"
                  value={tipPercent}
                  onChange={(e) => setTipPercent(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono-numbers text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  placeholder="0"
                />
              </div>
            </div>

            <div>
              <label htmlFor={splitId} className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Bagi Tagihan (Jumlah Orang)
              </label>
              <div className="relative">
                <input
                  id={splitId}
                  type="number"
                  min="1"
                  value={splitCount}
                  onChange={(e) => setSplitCount(e.target.value)}
                  className="w-full h-10 px-3 pr-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono-numbers text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <Users className="w-4 h-4 text-slate-400 absolute right-2.5 top-3" />
              </div>
            </div>
          </div>

          {/* Results Card */}
          <div className="flex flex-col justify-between bg-amber-500/10 dark:bg-amber-950/20 p-5 rounded-2xl border border-amber-200/80 dark:border-amber-800/60">
            <div>
              <span className="text-xs font-bold text-amber-800 dark:text-amber-300">
                Rincian Perhitungan
              </span>

              <div className="mt-3 flex flex-col gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                <div className="flex justify-between items-center py-1 border-b border-amber-200/50 dark:border-amber-800/40">
                  <span>Harga Awal</span>
                  <span className="font-mono-numbers font-semibold">Rp {formatCur(orig)}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-amber-200/50 dark:border-amber-800/40 text-emerald-700 dark:text-emerald-400">
                  <span>Hemat Diskon</span>
                  <span className="font-mono-numbers font-semibold">- Rp {formatCur(totalSavings)}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-amber-200/50 dark:border-amber-800/40">
                  <span>Pajak (PPN {tax}%)</span>
                  <span className="font-mono-numbers font-semibold">+ Rp {formatCur(taxAmount)}</span>
                </div>
                {tip > 0 && (
                  <div className="flex justify-between items-center py-1 border-b border-amber-200/50 dark:border-amber-800/40">
                    <span>Service ({tip}%)</span>
                    <span className="font-mono-numbers font-semibold">+ Rp {formatCur(tipAmount)}</span>
                  </div>
                )}
              </div>
            </div>

            <div className="pt-4 border-t border-amber-300 dark:border-amber-700/60 mt-4">
              <div className="flex justify-between items-baseline mb-1">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-400">Total Akhir Bayar</span>
                <span className="font-mono-numbers text-2xl font-bold text-slate-900 dark:text-white">
                  Rp {formatCur(finalTotal)}
                </span>
              </div>
              {people > 1 && (
                <div className="flex justify-between items-baseline text-xs text-amber-700 dark:text-amber-400 font-medium">
                  <span>Per Orang ({people} org)</span>
                  <span className="font-mono-numbers text-base font-bold">
                    Rp {formatCur(perPerson)}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Kredit & Cicilan (Pinjaman) */}
      {subTab === 'loan' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-3 bg-slate-50 dark:bg-slate-950/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Parameter Pinjaman / Cicilan
            </span>

            <div>
              <label htmlFor={loanPrincId} className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Jumlah Pinjaman Pokok (Rp)
              </label>
              <input
                id={loanPrincId}
                type="number"
                value={loanPrincipal}
                onChange={(e) => setLoanPrincipal(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono-numbers text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                placeholder="100000000"
              />
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label htmlFor={loanRateId} className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Suku Bunga / Tahun (%)
                </label>
                <div className="relative">
                  <input
                    id={loanRateId}
                    type="number"
                    step="0.1"
                    value={loanInterestRate}
                    onChange={(e) => setLoanInterestRate(e.target.value)}
                    className="w-full h-10 px-3 pr-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono-numbers text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <Percent className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-3" />
                </div>
              </div>

              <div>
                <label htmlFor={loanTenureId} className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                  Tenor (Bulan)
                </label>
                <input
                  id={loanTenureId}
                  type="number"
                  value={loanTenureMonths}
                  onChange={(e) => setLoanTenureMonths(e.target.value)}
                  className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono-numbers text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Metode Perhitungan Bunga
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setLoanType('annuity')}
                  className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-all text-center ${
                    loanType === 'annuity'
                      ? 'bg-amber-500 border-amber-600 text-slate-950 shadow-sm'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Anuitas / Efektif (KPR)
                </button>
                <button
                  type="button"
                  onClick={() => setLoanType('flat')}
                  className={`py-2 px-3 text-xs font-semibold rounded-lg border transition-all text-center ${
                    loanType === 'flat'
                      ? 'bg-amber-500 border-amber-600 text-slate-950 shadow-sm'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  Flat (Kredit Kendaraan)
                </button>
              </div>
            </div>
          </div>

          {/* Results Card */}
          <div className="flex flex-col justify-between bg-amber-500/10 dark:bg-amber-950/20 p-5 rounded-2xl border border-amber-200/80 dark:border-amber-800/60">
            <div>
              <span className="text-xs font-bold text-amber-800 dark:text-amber-300">
                Estimasi Cicilan & Pembayaran
              </span>

              <div className="mt-4">
                <span className="text-xs text-slate-600 dark:text-slate-400">Angsuran per Bulan</span>
                <div className="font-mono-numbers text-3xl font-bold text-slate-900 dark:text-white mt-1">
                  Rp {formatCur(monthlyInstallment)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Selama {n} bulan ({Math.floor(n / 12)} thn {n % 12 > 0 ? `${n % 12} bln` : ''})
                </div>
              </div>

              <div className="mt-4 flex flex-col gap-2.5 text-xs text-slate-700 dark:text-slate-300">
                <div className="flex justify-between items-center py-1 border-b border-amber-200/50 dark:border-amber-800/40">
                  <span>Pinjaman Pokok</span>
                  <span className="font-mono-numbers font-semibold">Rp {formatCur(P)}</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-amber-200/50 dark:border-amber-800/40 text-amber-700 dark:text-amber-400">
                  <span>Total Bunga ({annualRate}%/thn)</span>
                  <span className="font-mono-numbers font-semibold">Rp {formatCur(totalInterest)}</span>
                </div>
                <div className="flex justify-between items-center py-1 font-semibold text-slate-900 dark:text-white">
                  <span>Total Pengembalian</span>
                  <span className="font-mono-numbers font-bold">Rp {formatCur(totalLoanPayment)}</span>
                </div>
              </div>
            </div>

            {/* Visual ratio bar */}
            {totalLoanPayment > 0 && (
              <div className="mt-4 pt-3 border-t border-amber-300 dark:border-amber-700/60">
                <div className="flex justify-between text-[11px] text-slate-500 dark:text-slate-400 mb-1">
                  <span>Pokok ({Math.round((P / totalLoanPayment) * 100)}%)</span>
                  <span>Bunga ({Math.round((totalInterest / totalLoanPayment) * 100)}%)</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden flex">
                  <div
                    className="bg-amber-500 h-full"
                    style={{ width: `${(P / totalLoanPayment) * 100}%` }}
                  />
                  <div
                    className="bg-rose-500 h-full"
                    style={{ width: `${(totalInterest / totalLoanPayment) * 100}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 3: Margin & Markup */}
      {subTab === 'margin' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-3 bg-slate-50 dark:bg-slate-950/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
            <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
              Biaya & Harga Produk
            </span>

            <div>
              <label htmlFor={costPriceId} className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Harga Modal / HPP (Rp)
              </label>
              <input
                id={costPriceId}
                type="number"
                value={costPrice}
                onChange={(e) => setCostPrice(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono-numbers text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                placeholder="75000"
              />
            </div>

            <div>
              <label htmlFor={sellPriceId} className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Harga Jual (Rp)
              </label>
              <input
                id={sellPriceId}
                type="number"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                className="w-full h-10 px-3 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono-numbers text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                placeholder="100000"
              />
            </div>

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
              <label htmlFor={targetMarginId} className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
                Atau Cari Harga Jual dari Target Margin (%)
              </label>
              <div className="relative">
                <input
                  id={targetMarginId}
                  type="number"
                  value={targetMargin}
                  onChange={(e) => setTargetMargin(e.target.value)}
                  className="w-full h-10 px-3 pr-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-mono-numbers text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                  placeholder="Contoh: 30"
                />
                <Percent className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-3" />
              </div>
              {calculatedSellingPriceFromMargin > 0 && (
                <div className="mt-2 p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-300 text-xs font-medium flex justify-between">
                  <span>Harga Jual Yang Disarankan:</span>
                  <span className="font-mono-numbers font-bold">
                    Rp {formatCur(calculatedSellingPriceFromMargin)}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Results Card */}
          <div className="flex flex-col justify-between bg-amber-500/10 dark:bg-amber-950/20 p-5 rounded-2xl border border-amber-200/80 dark:border-amber-800/60">
            <div>
              <span className="text-xs font-bold text-amber-800 dark:text-amber-300">
                Analisis Profitabilitas
              </span>

              <div className="mt-4">
                <span className="text-xs text-slate-600 dark:text-slate-400">Keuntungan Kotor</span>
                <div className={`font-mono-numbers text-3xl font-bold mt-1 ${profit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                  Rp {formatCur(profit)}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mt-4">
                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-amber-200/60 dark:border-amber-800/40">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Profit Margin</span>
                  <span className="font-mono-numbers text-xl font-bold text-slate-900 dark:text-white">
                    {marginPct.toFixed(1)}%
                  </span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">(Laba / Harga Jual)</span>
                </div>

                <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-amber-200/60 dark:border-amber-800/40">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 block">Markup</span>
                  <span className="font-mono-numbers text-xl font-bold text-slate-900 dark:text-white">
                    {markupPct.toFixed(1)}%
                  </span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">(Laba / Modal)</span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-amber-300 dark:border-amber-700/60 text-xs text-slate-600 dark:text-slate-400">
              <span className="font-medium text-slate-800 dark:text-slate-200">Tips Finansial:</span> Margin tidak pernah melebihi 100%, sedangkan Markup dapat melebihi 100%.
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
