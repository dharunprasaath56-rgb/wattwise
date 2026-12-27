
import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  CalendarDays,
  CheckCircle2,
  Circle,
  Zap,
  IndianRupee,
  Target,
  Lightbulb,
  RotateCcw,
} from 'lucide-react';
import Logo from '@/components/Logo';

type EnergyTask = {
  id: number;
  title: string;
  description: string;
  day: string;
  savingsKwh: number;
  savingsRupees: number;
};

const INITIAL_TASKS: EnergyTask[] = [
  {
    id: 1,
    title: 'Switch off unused lights',
    description: 'Turn off lights when leaving a room.',
    day: 'Monday',
    savingsKwh: 1.5,
    savingsRupees: 12,
  },
  {
    id: 2,
    title: 'Optimize air conditioner usage',
    description: 'Set the AC temperature to 24–26°C.',
    day: 'Tuesday',
    savingsKwh: 3,
    savingsRupees: 24,
  },
  {
    id: 3,
    title: 'Avoid standby power',
    description: 'Unplug chargers and devices when not in use.',
    day: 'Wednesday',
    savingsKwh: 0.8,
    savingsRupees: 6.4,
  },
  {
    id: 4,
    title: 'Use washing machine efficiently',
    description: 'Run full loads instead of multiple small loads.',
    day: 'Thursday',
    savingsKwh: 2,
    savingsRupees: 16,
  },
  {
    id: 5,
    title: 'Reduce refrigerator energy waste',
    description: 'Keep the refrigerator door closed properly.',
    day: 'Friday',
    savingsKwh: 1,
    savingsRupees: 8,
  },
  {
    id: 6,
    title: 'Use natural lighting',
    description: 'Use daylight instead of electric lights.',
    day: 'Saturday',
    savingsKwh: 1.2,
    savingsRupees: 9.6,
  },
  {
    id: 7,
    title: 'Review your electricity usage',
    description: 'Check your appliances and identify wasted energy.',
    day: 'Sunday',
    savingsKwh: 0.5,
    savingsRupees: 4,
  },
];

export default function EnergyPlan() {
  const [tasks, setTasks] = useState(INITIAL_TASKS);
  const [monthlyTarget, setMonthlyTarget] = useState(10);

  const completedTasks = tasks.filter((task) =>
    (task as EnergyTask & { completed?: boolean }).completed
  );

  const completedIds = useState<number[]>([]);

  const [completed, setCompleted] = completedIds;

  const progress = Math.round((completed.length / tasks.length) * 100);

  const totalSavingsKwh = useMemo(
    () =>
      tasks
        .filter((task) => completed.includes(task.id))
        .reduce((total, task) => total + task.savingsKwh, 0),
    [tasks, completed]
  );

  const totalSavingsRupees = useMemo(
    () =>
      tasks
        .filter((task) => completed.includes(task.id))
        .reduce((total, task) => total + task.savingsRupees, 0),
    [tasks, completed]
  );

  const toggleTask = (id: number) => {
    setCompleted((current) =>
      current.includes(id)
        ? current.filter((taskId) => taskId !== id)
        : [...current, id]
    );
  };

  const resetPlan = () => {
    setCompleted([]);
  };

  return (
    <div className="min-h-screen max-w-5xl mx-auto px-4 py-8">
      <motion.div
        initial={{ opacity: 0, y: -30 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3 mb-8"
      >
        <Logo size={48} withPulse={false} />
        <div>
          <h1 className="text-2xl font-bold text-glow">My Energy Plan</h1>
          <p className="text-sm text-white/50">
            Your weekly plan to reduce electricity consumption
          </p>
        </div>
      </motion.div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="glass-card p-5">
          <div className="flex items-center gap-2 text-white/50 mb-3">
            <Target size={18} />
            <span className="text-xs uppercase">Weekly progress</span>
          </div>
          <p className="text-3xl font-bold">{progress}%</p>
          <p className="text-xs text-white/40 mt-1">
            {completed.length} of {tasks.length} tasks completed
          </p>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center gap-2 text-green-400 mb-3">
            <Zap size={18} />
            <span className="text-xs uppercase">Estimated energy saved</span>
          </div>
          <p className="text-3xl font-bold text-green-400">
            {totalSavingsKwh.toFixed(1)}
          </p>
          <p className="text-xs text-white/40 mt-1">kWh from completed tasks</p>
        </div>

        <div className="glass-card p-5">
          <div className="flex items-center gap-2 text-green-400 mb-3">
            <IndianRupee size={18} />
            <span className="text-xs uppercase">Estimated cost saved</span>
          </div>
          <p className="text-3xl font-bold text-green-400">
            ₹{totalSavingsRupees.toFixed(2)}
          </p>
          <p className="text-xs text-white/40 mt-1">Based on sample estimates</p>
        </div>
      </div>

      <div className="glass-strong rounded-2xl p-5 mb-6">
        <div className="flex justify-between items-center mb-3">
          <div>
            <h2 className="font-semibold flex items-center gap-2">
              <Target size={19} className="text-pw-blue-400" />
              Weekly goal
            </h2>
            <p className="text-xs text-white/50 mt-1">
              Complete your tasks to reach 100%.
            </p>
          </div>
          <span className="text-xl font-bold text-pw-blue-400">
            {progress}%
          </span>
        </div>

        <div className="h-3 bg-white/10 rounded-full overflow-hidden">
          <motion.div
            className="h-full rounded-full bg-pw-blue-500"
            animate={{ width: `${progress}%` }}
            transition={{ duration: 0.5 }}
          />
        </div>
      </div>

      <div className="glass-strong rounded-2xl p-5 mb-6">
        <h2 className="font-semibold mb-3 flex items-center gap-2">
          <CalendarDays size={19} className="text-pw-blue-400" />
          Weekly Energy-Saving Tasks
        </h2>

        <div className="space-y-3">
          {tasks.map((task, index) => {
            const isCompleted = completed.includes(task.id);

            return (
              <motion.button
                key={task.id}
                type="button"
                onClick={() => toggleTask(task.id)}
                whileTap={{ scale: 0.99 }}
                className={`w-full text-left rounded-xl p-4 border transition ${
                  isCompleted
                    ? 'border-green-400/30 bg-green-400/5'
                    : 'border-white/10 bg-white/5 hover:bg-white/10'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-1">
                    {isCompleted ? (
                      <CheckCircle2 className="text-green-400" size={21} />
                    ) : (
                      <Circle className="text-white/40" size={21} />
                    )}
                  </div>

                  <div className="flex-1">
                    <div className="flex flex-wrap justify-between gap-2">
                      <p
                        className={`font-medium text-sm ${
                          isCompleted ? 'text-green-300' : 'text-white'
                        }`}
                      >
                        {task.title}
                      </p>
                      <span className="text-xs text-pw-blue-300">
                        {task.day}
                      </span>
                    </div>

                    <p className="text-xs text-white/50 mt-1">
                      {task.description}
                    </p>

                    <p className="text-xs text-green-400 mt-2">
                      Estimated saving: {task.savingsKwh} kWh · ₹
                      {task.savingsRupees.toFixed(2)}
                    </p>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      <div className="glass-card p-5 mb-6">
        <div className="flex items-center gap-2 mb-3">
          <Lightbulb size={20} className="text-yellow-400" />
          <h2 className="font-semibold">Monthly Saving Target</h2>
        </div>

        <p className="text-sm text-white/60 mb-4">
          Choose how much you want to reduce your monthly electricity usage.
        </p>

        <div className="flex items-center gap-3">
          <input
            type="range"
            min="5"
            max="30"
            step="5"
            value={monthlyTarget}
            onChange={(event) =>
              setMonthlyTarget(Number(event.target.value))
            }
            className="flex-1 accent-blue-500"
          />
          <span className="font-bold text-pw-blue-400 w-12 text-right">
            {monthlyTarget}%
          </span>
        </div>

        <p className="text-xs text-white/40 mt-2">
          Your target is to reduce electricity consumption by {monthlyTarget}%
          compared with your previous monthly usage.
        </p>
      </div>

      <div className="flex justify-end">
        <button
          onClick={resetPlan}
          className="flex items-center gap-2 text-sm text-white/50 hover:text-white transition"
        >
          <RotateCcw size={16} />
          Reset weekly progress
        </button>
      </div>

      <p className="text-xs text-white/30 text-center mt-5">
        Savings are sample estimates for the frontend demonstration, not
        measured electricity savings.
      </p>
    </div>
  );
}
