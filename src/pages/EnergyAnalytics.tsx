
import { motion } from 'framer-motion';
import {
  Activity,
  Zap,
  IndianRupee,
  BarChart3,
  PieChart as PieIcon,
  Lightbulb,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import type { ApplianceUsage, OcrResult } from '@/types';
import Logo from '@/components/Logo';

type Props = {
  ocr: OcrResult | null;
  applianceUsage: ApplianceUsage[];
};

const COLORS = [
  '#3b82f6',
  '#22c55e',
  '#f59e0b',
  '#a855f7',
  '#ec4899',
  '#06b6d4',
  '#f97316',
  '#14b8a6',
];

export default function EnergyAnalytics({ ocr, applianceUsage }: Props) {
  const totalUsage =
    ocr?.unitsConsumed ??
    applianceUsage.reduce((sum, item) => sum + item.kwh, 0);

  const totalAmount = ocr?.totalAmount ?? null;

  const chartData = applianceUsage.map((item) => ({
    appliance: item.name,
    usage: item.kwh,
    percentage: item.percentage,
  }));

  return (
    <div className="min-h-screen max-w-6xl mx-auto px-4 py-8">

      {/* Page Header */}
      <motion.div
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3 mb-8"
      >
        <Logo size={48} withPulse={false} />
        <div>
          <h1 className="text-2xl font-bold text-glow">
            Energy Analytics
          </h1>
          <p className="text-sm text-white/50">
            Understand your electricity consumption and usage patterns
          </p>
        </div>
      </motion.div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-card p-5"
        >
          <div className="flex items-center gap-2 text-blue-400 mb-3">
            <Zap size={20} />
            <span className="text-xs uppercase tracking-wider">
              Electricity Consumption
            </span>
          </div>

          <p className="text-3xl font-bold">
            {totalUsage > 0 ? totalUsage : '—'}
          </p>
          <p className="text-xs text-white/40 mt-1">
            kWh from available bill or appliance data
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="glass-card p-5"
        >
          <div className="flex items-center gap-2 text-green-400 mb-3">
            <IndianRupee size={20} />
            <span className="text-xs uppercase tracking-wider">
              Electricity Bill
            </span>
          </div>

          <p className="text-3xl font-bold">
            {totalAmount !== null ? `₹${totalAmount.toFixed(2)}` : '—'}
          </p>
          <p className="text-xs text-white/40 mt-1">
            Amount from the uploaded bill
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="glass-card p-5"
        >
          <div className="flex items-center gap-2 text-purple-400 mb-3">
            <Activity size={20} />
            <span className="text-xs uppercase tracking-wider">
              Appliances Tracked
            </span>
          </div>

          <p className="text-3xl font-bold">
            {applianceUsage.length}
          </p>
          <p className="text-xs text-white/40 mt-1">
            Appliances in your usage analysis
          </p>
        </motion.div>

      </div>

      {/* Bill Information */}
      <div className="glass-strong rounded-2xl p-5 mb-8">
        <h2 className="font-semibold mb-3 flex items-center gap-2">
          <BarChart3 size={20} className="text-pw-blue-400" />
          Electricity Bill Information
        </h2>

        {ocr ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-xs text-white/40">Billing Period</p>
              <p className="font-medium mt-1">
                {ocr.billingPeriod || 'Not available'}
              </p>
            </div>

            <div>
              <p className="text-xs text-white/40">Units Consumed</p>
              <p className="font-medium mt-1">
                {ocr.unitsConsumed ?? 'Not available'} kWh
              </p>
            </div>

            <div>
              <p className="text-xs text-white/40">Previous Reading</p>
              <p className="font-medium mt-1">
                {ocr.previousReading ?? 'Not available'}
              </p>
            </div>

            <div>
              <p className="text-xs text-white/40">Current Reading</p>
              <p className="font-medium mt-1">
                {ocr.currentReading ?? 'Not available'}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-white/50">
            Upload and analyse an electricity bill to see your bill information here.
          </p>
        )}
      </div>

      {/* Appliance Usage Bar Chart */}
      <div className="glass-strong rounded-2xl p-5 mb-8">
        <h2 className="font-semibold mb-2 flex items-center gap-2">
          <BarChart3 size={20} className="text-pw-blue-400" />
          Appliance Consumption Analysis
        </h2>

        <p className="text-xs text-white/40 mb-5">
          Electricity usage by appliance in kWh
        </p>

        {chartData.length > 0 ? (
          <div className="w-full h-80">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={chartData}
                margin={{ top: 10, right: 15, left: 0, bottom: 10 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.08)"
                />

                <XAxis
                  dataKey="appliance"
                  stroke="#94a3b8"
                  tick={{ fontSize: 11 }}
                />

                <YAxis
                  stroke="#94a3b8"
                  tick={{ fontSize: 11 }}
                  unit=" kWh"
                />

                <Tooltip
                  contentStyle={{
                    background: '#111827',
                    border: '1px solid rgba(255,255,255,0.15)',
                    borderRadius: '10px',
                    color: '#fff',
                  }}
                  formatter={(value) => [`${value} kWh`, 'Consumption']}
                />

                <Bar
                  dataKey="usage"
                  name="Consumption"
                  radius={[6, 6, 0, 0]}
                >
                  {chartData.map((item, index) => (
                    <Cell
                      key={item.appliance}
                      fill={COLORS[index % COLORS.length]}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="text-sm text-white/50 py-10 text-center">
            No appliance usage data available. Analyse an electricity bill first.
          </p>
        )}
      </div>

      {/* Appliance Distribution */}
      <div className="glass-strong rounded-2xl p-5 mb-8">
        <h2 className="font-semibold mb-2 flex items-center gap-2">
          <PieIcon size={20} className="text-purple-400" />
          Appliance Usage Distribution
        </h2>

        <p className="text-xs text-white/40 mb-5">
          Percentage of total electricity consumption
        </p>

        {chartData.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    dataKey="usage"
                    nameKey="appliance"
                    cx="50%"
                    cy="50%"
                    outerRadius={95}
                    innerRadius={55}
                    paddingAngle={3}
                  >
                    {chartData.map((item, index) => (
                      <Cell
                        key={item.appliance}
                        fill={COLORS[index % COLORS.length]}
                      />
                    ))}
                  </Pie>

                  <Tooltip
                    contentStyle={{
                      background: '#111827',
                      border: '1px solid rgba(255,255,255,0.15)',
                      borderRadius: '10px',
                      color: '#fff',
                    }}
                    formatter={(value) => [`${value} kWh`, 'Usage']}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="space-y-3">
              {chartData.map((item, index) => (
                <div
                  key={item.appliance}
                  className="flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3 h-3 rounded-full"
                      style={{
                        background: COLORS[index % COLORS.length],
                      }}
                    />
                    <span className="text-sm">{item.appliance}</span>
                  </div>

                  <span className="text-sm text-white/60">
                    {item.percentage}%
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-white/50 py-10 text-center">
            Appliance distribution will appear after bill analysis.
          </p>
        )}
      </div>

      {/* Insight */}
      <div className="glass-card p-5 mb-6">
        <div className="flex items-center gap-2 mb-2">
          <Lightbulb size={20} className="text-yellow-400" />
          <h2 className="font-semibold">Energy Insight</h2>
        </div>

        {applianceUsage.length > 0 ? (
          <>
            <p className="text-sm text-white/60">
              Your highest-consuming appliance in the available analysis is{' '}
              <span className="text-blue-400 font-semibold">
                {[...applianceUsage].sort((a, b) => b.kwh - a.kwh)[0].name}
              </span>.
              Review its usage and consider ways to reduce unnecessary consumption.
            </p>
          </>
        ) : (
          <p className="text-sm text-white/60">
            Upload an electricity bill and analyse your appliances to receive
            useful energy insights here.
          </p>
        )}
      </div>

      <p className="text-center text-xs text-white/30">
        Analytics are based on the bill and appliance data currently available.
        Historical trends will be added when historical bill records are connected.
      </p>
    </div>
  );
}
