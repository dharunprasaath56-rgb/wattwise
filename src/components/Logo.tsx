import { motion } from 'framer-motion';

type Props = {
  size?: number;
  withPulse?: boolean;
};

export default function Logo({ size = 72, withPulse = true }: Props) {
  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      {withPulse && (
        <motion.div
          className="absolute inset-0 rounded-full"
          style={{
            border: '2px solid rgba(0,170,255,0.4)',
            boxShadow: '0 0 24px rgba(0,170,255,0.4)',
          }}
          animate={{ scale: [1, 1.25, 1], opacity: [0.6, 0, 0.6] }}
          transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
        />
      )}
      <motion.div
        className="relative flex items-center justify-center rounded-full glass-strong"
        style={{ width: size, height: size }}
        animate={{ scale: [1, 1.04, 1] }}
        transition={{ duration: 3, repeat: Infinity, ease: 'easeInOut' }}
      >
        <svg
          width={size * 0.5}
          height={size * 0.5}
          viewBox="0 0 24 24"
          fill="none"
          stroke="#00aaff"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 2v8" />
          <path d="M6.32 7.32a8 8 0 1 0 11.36 0" />
          <circle cx="12" cy="13" r="1.2" fill="#00aaff" />
        </svg>
        <div
          className="absolute inset-0 rounded-full pointer-events-none"
          style={{ boxShadow: 'inset 0 0 16px rgba(0,170,255,0.25)' }}
        />
      </motion.div>
    </div>
  );
}
