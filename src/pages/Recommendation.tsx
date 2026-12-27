import { motion } from 'framer-motion';
import {
  Refrigerator, WashingMachine, AirVent, Tv, Fan, CookingPot, Microwave, Smartphone,
  Lightbulb, TrendingDown, ArrowRight, AlertTriangle, type LucideIcon,
} from 'lucide-react';
import { usageColor } from '@/lib/appliances';
import type { ApplianceUsage, AiRecommendation, OcrResult } from '@/types';
import Logo from '@/components/Logo';

const ICONS: Record<string, LucideIcon> = {
  Refrigerator, WashingMachine, AirVent, Tv, Fan, CookingPot, Microwave, Smartphone,
};

type Props = {
  ocr: OcrResult;
  applianceUsage: ApplianceUsage[];
  recommendations: AiRecommendation[];
  onViewDashboard: () => void;
};

export default function Recommendation({ ocr, applianceUsage, recommendations, onViewDashboard }: Props) {
  const topThree = recommendations.filter((r) => r.priority === 'high').slice(0, 3);
  const totalSavingsKwh = recommendations.reduce((s, r) => s + r.potential_savings_kwh, 0);
  const totalSavingsCost = recommendations.reduce((s, r) => s + r.potential_savings_cost, 0);

  return (
    <div className="min-h-screen px-4 py-8 max-w-5xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: -100 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: 'spring', stiffness: 80, damping: 16 }}
        className="flex items-center gap-3 mb-6"
      >
        <Logo size={48} withPulse={false} />
        <div>
          <h1 className="text-2xl font-bold text-glow">Recommendations</h1>
          <p className="text-sm text-white/50">AI-powered insights for your energy usage</p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: -60 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15 }}
        className="glass-strong rounded-2xl p-5 mb-6 flex flex-wrap gap-4 justify-between items-center"
      >
        <div>
          <p className="text-xs text-white/50 uppercase tracking-wider">Bill Summary</p>
          <p className="text-lg font-semibold">
            {ocr.unitsConsumed ?? '—'} kWh · {ocr.totalAmount ? `${ocr.totalAmount}` : '—'}
          </p>
          {ocr.billingPeriod && <p className="text-xs text-white/50">{ocr.billingPeriod}</p>}
        </div>
        <div className="text-right">
          <p className="text-xs text-white/50 uppercase tracking-wider">Potential Savings</p>
          <p className="text-lg font-semibold text-green-400">{totalSavingsKwh} kWh / month</p>
          <p className="text-xs text-green-400/70">{totalSavingsCost.toFixed(2)} cost savings</p>
        </div>
      </motion.div>

      <h2 className="text-lg font-semibold mb-4 text-white/90">Appliance Usage Breakdown</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
        {applianceUsage.map((a, i) => {
          const Icon = ICONS[APPLIANCE_NAME_TO_ICON[a.name] ?? 'Smartphone'] ?? Smartphone;
          const color = usageColor(a.level);
          return (
            <motion.div
              key={a.name}
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + i * 0.08 }}
              className="glass-card p-5"
            >
              <div className="flex items-center gap-3 mb-3">
                <div
                  className="w-10 h-10 rounded-lg flex items-center justify-center"
                  style={{ background: `${color.bar}15`, border: `1px solid ${color.border}` }}
                >
                  <Icon size={20} style={{ color: color.bar }} />
                </div>
                <div className="flex-1">
                  <p className="font-medium text-sm">{a.name}</p>
                  <p className="text-xs text-white/50">{a.kwh} kWh / month</p>
                </div>
                <span
                  className="text-xs px-2 py-0.5 rounded-full font-medium uppercase"
                  style={{ color: color.bar, background: `${color.bar}15` }}
                >
                  {a.level}
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${a.percentage}%` }}
                  transition={{ delay: 0.3 + i * 0.08, duration: 0.8, ease: 'easeOut' }}
                  className="h-full rounded-full"
                  style={{ background: color.bar, boxShadow: `0 0 8px ${color.bar}` }}
                />
              </div>
              <p className="text-xs text-white/40 mt-1.5">{a.percentage}% of total usage</p>
            </motion.div>
          );
        })}
      </div>

      {topThree.length > 0 && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          className="glass-card p-5 mb-6"
          style={{ borderColor: 'rgba(255,82,82,0.4)', boxShadow: '0 0 24px rgba(255,82,82,0.15)' }}
        >
          <div className="flex items-center gap-2 mb-3">
            <AlertTriangle size={20} className="text-red-400" />
            <h3 className="font-semibold text-red-400">Top 3 Energy Drainers — Reduce Usage</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {topThree.map((r, i) => (
              <div
                key={r.appliance}
                className="rounded-lg p-3"
                style={{ background: 'rgba(255,82,82,0.08)', border: '1px solid rgba(255,82,82,0.25)' }}
              >
                <p className="text-sm font-medium text-red-300">
                  {i + 1}. {r.appliance}
                </p>
                <p className="text-xs text-white/50 mt-1">
                  Save {r.potential_savings_kwh} kWh · {r.potential_savings_cost.toFixed(2)}
                </p>
              </div>
            ))}
          </div>
        </motion.div>
      )}

      <h2 className="text-lg font-semibold mb-4 text-white/90 flex items-center gap-2">
        <Lightbulb size={20} className="text-pw-blue-400" />
        AI Energy-Saving Tips
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        {recommendations.map((r, i) => (
          <motion.div
            key={r.appliance}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 + i * 0.1 }}
            className="glass-card p-5"
          >
            <div className="flex items-start justify-between mb-2">
              <h3 className="font-medium text-sm">{r.appliance}</h3>
              <span
                className="text-xs px-2 py-0.5 rounded-full font-medium uppercase"
                style={
                  r.priority === 'high'
                    ? { color: '#ff5252', background: 'rgba(255,82,82,0.12)' }
                    : r.priority === 'medium'
                    ? { color: '#ffc04d', background: 'rgba(255,192,77,0.12)' }
                    : { color: '#00e678', background: 'rgba(0,230,120,0.12)' }
                }
              >
                {r.priority}
              </span>
            </div>
            <p className="text-sm text-white/70 leading-relaxed mb-3">{r.tip}</p>
            <div className="flex items-center gap-4 text-xs">
              <span className="flex items-center gap-1 text-green-400">
                <TrendingDown size={14} />
                {r.potential_savings_kwh} kWh saved
              </span>
              <span className="text-green-400/70">{r.potential_savings_cost.toFixed(2)} saved</span>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="flex justify-center">
        <motion.button
          onClick={onViewDashboard}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.96 }}
          className="btn-glow px-8 py-3 flex items-center gap-2"
        >
          View Full Dashboard
          <ArrowRight size={18} />
        </motion.button>
      </div>
    </div>
  );
}

const APPLIANCE_NAME_TO_ICON: Record<string, string> = {
  Fridge: 'Refrigerator',
  'Washing Machine': 'WashingMachine',
  AC: 'AirVent',
  TV: 'Tv',
  Fan: 'Fan',
  Stove: 'CookingPot',
  Oven: 'Microwave',
  Charging: 'Smartphone',
};
