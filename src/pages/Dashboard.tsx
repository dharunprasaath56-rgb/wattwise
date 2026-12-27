import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import {
  PieChart, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis,
  CartesianGrid, Tooltip, LineChart, Line, Legend,
} from 'recharts';
import {
  Zap, TrendingUp, TrendingDown, Download, Check, FileText, FileJson,
  Lightbulb, LogOut, ArrowLeft, type LucideIcon,
} from 'lucide-react';
import jsPDF from 'jspdf';

import { useAuth } from '@/context/AuthContext';
import { usageColor } from '@/lib/appliances';
import type { ApplianceUsage, AiRecommendation, Bill, MonthlyAnalysis, OcrResult } from '@/types';
import Logo from '@/components/Logo';

type Props = {
  currentOcr: OcrResult;
  currentUsage: ApplianceUsage[];
  currentRecommendations: AiRecommendation[];
  onBack: () => void;
};

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export default function Dashboard({ currentOcr, currentUsage, currentRecommendations, onBack }: Props) {
  const { signOut } = useAuth();
  const [bills, setBills] = useState<Bill[]>([]);
  const [analyses, setAnalyses] = useState<MonthlyAnalysis[]>([]);
  const [downloadFormat, setDownloadFormat] = useState<'pdf' | 'json' | 'csv' | null>(null);
  const [downloaded, setDownloaded] = useState(false);

useEffect(() => {
  const client = supabase;

  if (!client) {
    console.error('Supabase client is not initialized.');
    return;
  }

  let cancelled = false;

  const loadDashboard = async () => {
    try {
      const [
        { data: billData, error: billError },
        { data: analysisData, error: analysisError },
      ] = await Promise.all([
        client
          .from('bills')
          .select('*')
          .order('upload_date', { ascending: true }),

        client
          .from('monthly_analysis')
          .select('*')
          .order('created_at', { ascending: true }),
      ]);

      if (cancelled) return;

      if (billError) {
        console.error('Bills error:', billError.message);
      } else {
        setBills(billData ?? []);
      }

      if (analysisError) {
        console.error('Analysis error:', analysisError.message);
      } else {
        setAnalyses(analysisData ?? []);
      }
    } catch (error) {
      console.error('Dashboard loading error:', error);
    }
  };

  loadDashboard();

  return () => {
    cancelled = true;
  };
}, []);

  const currentUnits = currentOcr.unitsConsumed ?? 0;
  const currentAmount = currentOcr.totalAmount ?? 0;

  const sortedBills = [...bills].sort((a, b) => new Date(a.upload_date).getTime() - new Date(b.upload_date).getTime());
  const previousBill = sortedBills.length > 1 ? sortedBills[sortedBills.length - 2] : null;
  const previousUnits = previousBill?.units_consumed ?? 0;
  const monthChange = previousUnits > 0 ? ((currentUnits - previousUnits) / previousUnits) * 100 : 0;

  const trendData = sortedBills.map((b) => ({
    month: MONTH_NAMES[new Date(b.upload_date).getMonth()],
    units: b.units_consumed ?? 0,
    amount: b.total_amount ?? 0,
  }));

  if (currentUnits > 0 && trendData[trendData.length - 1]?.units !== currentUnits) {
    trendData.push({ month: MONTH_NAMES[new Date().getMonth()], units: currentUnits, amount: currentAmount });
  }

  const pieData = currentUsage.map((u) => ({ name: u.name, value: u.percentage, level: u.level }));
  const pieColors = currentUsage.map((u) => usageColor(u.level).bar);

  const topTips = currentRecommendations.slice(0, 4);
  const totalSavingsKwh = currentRecommendations.reduce((s, r) => s + r.potential_savings_kwh, 0);
  const totalSavingsCost = currentRecommendations.reduce((s, r) => s + r.potential_savings_cost, 0);

  const handleDownload = useCallback(
    (format: 'pdf' | 'json' | 'csv') => {
      setDownloadFormat(format);
      const report = {
        generatedAt: new Date().toISOString(),
        billSummary: {
          billingPeriod: currentOcr.billingPeriod,
          previousReading: currentOcr.previousReading,
          currentReading: currentOcr.currentReading,
          unitsConsumed: currentOcr.unitsConsumed,
          totalAmount: currentOcr.totalAmount,
        },
        applianceUsage: currentUsage,
        recommendations: currentRecommendations,
        historicalTrend: trendData,
        totalPotentialSavings: { kwh: totalSavingsKwh, cost: totalSavingsCost },
      };

      if (format === 'json') {
        const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
        triggerDownload(blob, 'wattwise-report.json');
      } else if (format === 'csv') {
        const csv = buildCsv(report);
        const blob = new Blob([csv], { type: 'text/csv' });
        triggerDownload(blob, 'wattwise-report.csv');
      } else {
        buildPdf(report);
      }

      setTimeout(() => {
        setDownloaded(true);
        setTimeout(() => { setDownloaded(false); setDownloadFormat(null); }, 2000);
      }, 600);
    },
    [currentOcr, currentUsage, currentRecommendations, trendData, totalSavingsKwh, totalSavingsCost],
  );

  return (
    <div className="min-h-screen px-4 py-8 max-w-6xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center justify-between mb-8 flex-wrap gap-3"
      >
        <div className="flex items-center gap-3">
          <Logo size={48} withPulse={false} />
          <div>
            <h1 className="text-2xl font-bold text-glow">Dashboard</h1>
            <p className="text-sm text-white/50">Your energy consumption insights</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button onClick={onBack} className="glass-card px-4 py-2 text-sm flex items-center gap-2 hover:glass-selected">
            <ArrowLeft size={16} /> Back
          </button>
          <button onClick={signOut} className="glass-card px-4 py-2 text-sm flex items-center gap-2 hover:glass-selected text-red-400">
            <LogOut size={16} /> Sign Out
          </button>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <SummaryCard
          icon={Zap}
          label="Current Month Units"
          value={`${currentUnits} kWh`}
          delay={0.1}
        />
        <SummaryCard
          icon={currentAmount > 0 ? TrendingUp : TrendingDown}
          label="Total Bill Amount"
          value={currentAmount > 0 ? `${currentAmount}` : '—'}
          delay={0.2}
        />
        <SummaryCard
          icon={monthChange >= 0 ? TrendingUp : TrendingDown}
          label="vs Last Month"
          value={`${monthChange >= 0 ? '+' : ''}${monthChange.toFixed(1)}%`}
          accent={monthChange >= 0 ? 'red' : 'green'}
          delay={0.3}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.3 }}
          className="glass-card p-5"
        >
          <h3 className="font-semibold mb-4">Appliance Usage Breakdown</h3>
          <ResponsiveContainer width="100%" height={260}>
            <PieChart>
              <Pie
                data={pieData}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={90}
                innerRadius={50}
                paddingAngle={3}
                animationDuration={1000}
              >
                {pieData.map((_, i) => (
                  <Cell key={i} fill={pieColors[i]} stroke="rgba(0,170,255,0.2)" />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: 'rgba(10,10,15,0.9)',
                  border: '1px solid rgba(0,170,255,0.3)',
                  borderRadius: '8px',
                  color: '#fff',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px', color: 'rgba(255,255,255,0.7)' }} />
            </PieChart>
          </ResponsiveContainer>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, x: 30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.4 }}
          className="glass-card p-5"
        >
          <h3 className="font-semibold mb-4">Historical Consumption Trend</h3>
          {trendData.length > 0 ? (
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,170,255,0.1)" />
                <XAxis dataKey="month" stroke="rgba(255,255,255,0.5)" fontSize={11} />
                <YAxis stroke="rgba(255,255,255,0.5)" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    background: 'rgba(10,10,15,0.9)',
                    border: '1px solid rgba(0,170,255,0.3)',
                    borderRadius: '8px',
                    color: '#fff',
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="units"
                  stroke="#00aaff"
                  strokeWidth={2.5}
                  dot={{ fill: '#00aaff', r: 4 }}
                  activeDot={{ r: 6, fill: '#00aaff' }}
                  animationDuration={1500}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="h-[260px] flex items-center justify-center text-white/40 text-sm">
              No historical data yet — upload more bills to see trends.
            </div>
          )}
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.5 }}
        className="glass-card p-5 mb-6"
      >
        <h3 className="font-semibold mb-4 flex items-center gap-2">
          <Lightbulb size={18} className="text-pw-blue-400" />
          Recommendation Summary
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
          {topTips.map((r, i) => (
            <motion.div
              key={r.appliance}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 + i * 0.08 }}
              className="rounded-lg p-3 bg-white/5 border border-pw-blue-500/15"
            >
              <div className="flex items-center justify-between mb-1">
                <p className="text-sm font-medium">{r.appliance}</p>
                <span className="text-xs text-green-400">Save {r.potential_savings_kwh} kWh</span>
              </div>
              <p className="text-xs text-white/60">{r.tip}</p>
            </motion.div>
          ))}
        </div>
        <div className="flex items-center gap-2 text-sm pt-3 border-t border-pw-blue-500/15">
          <TrendingDown size={16} className="text-green-400" />
          <span className="text-green-400 font-medium">
            Total potential savings: {totalSavingsKwh} kWh · {totalSavingsCost.toFixed(2)}/month
          </span>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6 }}
        className="glass-card p-5"
      >
        <h3 className="font-semibold mb-1">Download Report</h3>
        <p className="text-sm text-white/50 mb-4">Export your full analysis with charts, usage data, and AI recommendations</p>
        <div className="flex flex-wrap gap-3">
          {([
            { fmt: 'pdf' as const, icon: FileText, label: 'PDF Report' },
            { fmt: 'json' as const, icon: FileJson, label: 'JSON Data' },
            { fmt: 'csv' as const, icon: FileJson, label: 'CSV Data' },
          ]).map(({ fmt, icon: Icon, label }) => (
            <motion.button
              key={fmt}
              onClick={() => handleDownload(fmt)}
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.96 }}
              disabled={downloadFormat !== null}
              className="glass-card px-5 py-3 flex items-center gap-2 text-sm disabled:opacity-50 hover:glass-selected"
            >
              {downloaded && downloadFormat === fmt ? (
                <Check size={18} className="text-green-400" />
              ) : (
                <Icon size={18} className="text-pw-blue-400" />
              )}
              {downloaded && downloadFormat === fmt ? 'Downloaded!' : label}
              {!downloaded && (
                <Download size={14} className="text-white/40" />
              )}
            </motion.button>
          ))}
        </div>
      </motion.div>
    </div>
  );
}

function SummaryCard({
  icon: Icon, label, value, delay, accent,
}: {
  icon: LucideIcon; label: string; value: string; delay: number; accent?: 'red' | 'green';
}) {
  const color = accent === 'red' ? '#ff5252' : accent === 'green' ? '#00e678' : '#00aaff';
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay }}
      className="glass-card p-5"
    >
      <div className="flex items-center gap-2 mb-2">
        <Icon size={18} style={{ color }} />
        <p className="text-xs text-white/50 uppercase tracking-wider">{label}</p>
      </div>
      <p className="text-2xl font-bold" style={{ color }}>{value}</p>
    </motion.div>
  );
}

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function buildCsv(report: Record<string, unknown>): string {
  const rows: string[] = [];
  rows.push('Section,Field,Value');
  const bs = report.billSummary as Record<string, unknown>;
  Object.entries(bs).forEach(([k, v]) => rows.push(`Bill Summary,${k},${v}`));
  rows.push('');
  rows.push('Appliance,kWh,Percentage,Level');
  (report.applianceUsage as Array<Record<string, unknown>>).forEach((u) => {
    rows.push(`${u.name},${u.kwh},${u.percentage}%,${u.level}`);
  });
  rows.push('');
  rows.push('Appliance,Priority,Savings kWh,Savings Cost,Tip');
  (report.recommendations as Array<Record<string, unknown>>).forEach((r) => {
    rows.push(`${r.appliance},${r.priority},${r.potential_savings_kwh},${r.potential_savings_cost},"${r.tip}"`);
  });
  return rows.join('\n');
}

function buildPdf(report: Record<string, unknown>) {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();

  doc.setFillColor(0, 0, 0);
  doc.rect(0, 0, pageWidth, 40, 'F');
  doc.setTextColor(0, 170, 255);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('WattWise - Energy Report', 14, 20);
  doc.setFontSize(9);
  doc.setTextColor(180, 180, 180);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated: ${new Date().toLocaleString()}`, 14, 28);

  let y = 52;
  doc.setTextColor(0, 0, 0);
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Bill Summary', 14, y);
  y += 8;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  const bs = report.billSummary as Record<string, unknown>;
  Object.entries(bs).forEach(([k, v]) => {
    doc.text(`${k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())}: ${v ?? 'N/A'}`, 18, y);
    y += 6;
  });

  y += 6;
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('Appliance Usage', 14, y);
  y += 8;
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  (report.applianceUsage as Array<Record<string, unknown>>).forEach((u) => {
    doc.text(`${u.name}: ${u.kwh} kWh (${u.percentage}%) - ${u.level}`, 18, y);
    y += 6;
  });

  y += 6;
  if (y > 240) { doc.addPage(); y = 20; }
  doc.setFontSize(14);
  doc.setFont('helvetica', 'bold');
  doc.text('AI Recommendations', 14, y);
  y += 8;
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  (report.recommendations as Array<Record<string, unknown>>).forEach((r) => {
    if (y > 270) { doc.addPage(); y = 20; }
    const tip = String(r.tip).substring(0, 95);
    doc.text(`${r.appliance} [${r.priority}]: Save ${r.potential_savings_kwh} kWh / ${r.potential_savings_cost}`, 18, y);
    y += 5;
    const wrapped = doc.splitTextToSize(tip, pageWidth - 36);
    doc.text(wrapped, 18, y);
    y += 5 + wrapped.length * 4;
  });

  y += 8;
  if (y > 260) { doc.addPage(); y = 20; }
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(0, 150, 0);
  const savings = report.totalPotentialSavings as Record<string, number>;
  doc.text(`Total Potential Savings: ${savings.kwh} kWh / ${savings.cost.toFixed(2)}`, 14, y);

  doc.save('wattwise-report.pdf');
}
