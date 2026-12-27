
import { useState, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Refrigerator,
  WashingMachine,
  AirVent,
  Tv,
  Fan,
  CookingPot,
  Microwave,
  Smartphone,
  Upload,
  X,
  FileImage,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';

import { APPLIANCE_CATALOG, estimateUsage } from '@/lib/appliances';
import { runOcr } from '@/lib/ocr';
import { useAuth } from '@/context/AuthContext';
import type {
  OcrResult,
  ApplianceUsage,
  AiRecommendation,
} from '@/types';
import Logo from '@/components/Logo';

const API_URL = 'http://localhost:4000/api';

const ICONS: Record<string, LucideIcon> = {
  Refrigerator,
  WashingMachine,
  AirVent,
  Tv,
  Fan,
  CookingPot,
  Microwave,
  Smartphone,
};

type Props = {
  onComplete: (data: {
    ocr: OcrResult;
    selectedAppliances: string[];
    applianceUsage: ApplianceUsage[];
    recommendations: AiRecommendation[];
    billId: string;
  }) => void;
};

export default function BillAnalyser({ onComplete }: Props) {
  const { user } = useAuth();

  const [selected, setSelected] = useState<string[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState('');
  const [error, setError] = useState<string | null>(null);

  const fileInput = useRef<HTMLInputElement>(null);

  const toggleAppliance = (key: string) => {
    setSelected((prev) =>
      prev.includes(key)
        ? prev.filter((item) => item !== key)
        : [...prev, key]
    );
  };

  const handleFile = useCallback((f: File) => {
    if (!f.type.startsWith('image/')) {
      setError('Please upload an image file (PNG, JPG, etc.).');
      return;
    }

    if (f.size > 10 * 1024 * 1024) {
      setError('The image must be smaller than 10 MB.');
      return;
    }

    setError(null);
    setFile(f);
    setPreviewUrl(URL.createObjectURL(f));
  }, []);

  const onDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);

    const droppedFile = e.dataTransfer.files[0];

    if (droppedFile) {
      handleFile(droppedFile);
    }
  };

  const removeFile = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setFile(null);
    setPreviewUrl(null);

    if (fileInput.current) {
      fileInput.current.value = '';
    }
  };

  const handleSubmit = async () => {
    if (selected.length === 0) {
      setError('Please select at least one appliance.');
      return;
    }

    if (!file) {
      setError('Please upload your electricity bill image.');
      return;
    }

    const token = localStorage.getItem('wattwise_token');

    if (!token || !user) {
      setError('Please log in again before analyzing your bill.');
      return;
    }

    setError(null);
    setBusy(true);
    setProgress(0);
    setStatus('Scanning bill with OCR...');

    try {
      // Step 1: Read the electricity bill using your existing OCR function.
      const ocr = await runOcr(file, (p) => {
        setProgress(Math.round(p * 100));
      });

      const fallbackUnits = ocr.unitsConsumed ?? 250;
      const applianceUsage = estimateUsage(selected, fallbackUnits);

      // Step 2: Prepare the billing month for MySQL DATE format.
      let billingMonth = new Date().toISOString().slice(0, 7) + '-01';

      if (ocr.billingPeriod) {
        const parsedDate = new Date(ocr.billingPeriod);

        if (!Number.isNaN(parsedDate.getTime())) {
          billingMonth =
            `${parsedDate.getFullYear()}-` +
            `${String(parsedDate.getMonth() + 1).padStart(2, '0')}-01`;
        }
      }

      // Step 3: Save the extracted bill details through Express + MySQL.
      setStatus('Saving bill data...');

      const billResponse = await fetch(`${API_URL}/bills`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          billing_month: billingMonth,
          units_kwh: fallbackUnits,
          amount: ocr.totalAmount ?? 0,
          raw_ocr_text: ocr.rawText ?? '',
        }),
      });

      const billResult = await billResponse.json();

      if (!billResponse.ok) {
        throw new Error(
          billResult.error || 'Unable to save the electricity bill.'
        );
      }

      const savedBillId = String(billResult.id ?? billResult.bill_id ?? '');

      if (!savedBillId) {
        throw new Error(
          'The bill was submitted, but the server did not return its ID.'
        );
      }

      // Step 4: Request recommendations from your Express backend.
      setStatus('Generating energy recommendations...');

      let recommendations: AiRecommendation[] = [];

      try {
        const recommendationResponse = await fetch(
          `${API_URL}/recommendations`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify({
              appliances: applianceUsage,
              billData: ocr,
            }),
          }
        );

        if (recommendationResponse.ok) {
          const recommendationResult = await recommendationResponse.json();

          recommendations = Array.isArray(
            recommendationResult.recommendations
          )
            ? recommendationResult.recommendations
            : [];
        }
      } catch {
        // Bill saving can succeed even if recommendations are unavailable.
        recommendations = [];
      }

      // Step 5: Send the result to the existing results screen.
      setStatus('Preparing your analysis...');

      onComplete({
        ocr,
        selectedAppliances: selected,
        applianceUsage,
        recommendations,
        billId: savedBillId,
      });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Something went wrong during bill analysis.'
      );
    } finally {
      setBusy(false);
      setStatus('');
    }
  };

  return (
    <div className="min-h-screen px-4 py-8 max-w-5xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex items-center gap-3 mb-8"
      >
        <Logo size={48} withPulse={false} />

        <div>
          <h1 className="text-2xl font-bold text-glow">
            Bill Analyser
          </h1>
          <p className="text-sm text-white/50">
            Select your appliances and upload your electricity bill
          </p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="glass-card p-6 mb-6"
      >
        <h2 className="text-lg font-semibold mb-1">
          Home Appliances
        </h2>

        <p className="text-sm text-white/50 mb-5">
          Tap to select all appliances in your home
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
          {APPLIANCE_CATALOG.map((appliance, i) => {
            const Icon = ICONS[appliance.icon] ?? Sparkles;
            const isSelected = selected.includes(appliance.key);

            return (
              <motion.button
                type="button"
                key={appliance.key}
                onClick={() => toggleAppliance(appliance.key)}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.94 }}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.05 * i }}
                className={`glass-card p-4 flex flex-col items-center gap-2 relative ${
                  isSelected ? 'glass-selected' : ''
                }`}
              >
                <Icon
                  size={28}
                  className={
                    isSelected
                      ? 'text-pw-blue-400'
                      : 'text-white/40'
                  }
                />

                <span
                  className={`text-xs font-medium text-center ${
                    isSelected ? 'text-white' : 'text-white/50'
                  }`}
                >
                  {appliance.key}
                </span>

                <AnimatePresence>
                  {isSelected && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      exit={{ scale: 0 }}
                      className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-pw-blue-500 flex items-center justify-center"
                      style={{
                        boxShadow: '0 0 12px rgba(0,170,255,0.6)',
                      }}
                    >
                      <svg
                        width="12"
                        height="12"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="white"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.button>
            );
          })}
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="glass-card p-6 mb-6"
      >
        <h2 className="text-lg font-semibold mb-1">
          Electricity Bill Upload
        </h2>

        <p className="text-sm text-white/50 mb-5">
          Upload a clear photo or scan of your electricity bill
        </p>

        <AnimatePresence>
          {previewUrl && (
            <motion.div
              initial={{ opacity: 0, y: -40, height: 0 }}
              animate={{ opacity: 1, y: 0, height: 'auto' }}
              exit={{ opacity: 0, y: -40, height: 0 }}
              className="mb-4 overflow-hidden"
            >
              <div className="relative inline-block">
                <img
                  src={previewUrl}
                  alt="Bill preview"
                  className="max-h-48 rounded-lg"
                  style={{
                    border: '2px solid rgba(0,170,255,0.4)',
                    boxShadow: '0 0 20px rgba(0,170,255,0.3)',
                  }}
                />

                <button
                  type="button"
                  onClick={removeFile}
                  aria-label="Remove selected bill"
                  className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-red-500/80 flex items-center justify-center hover:bg-red-500"
                >
                  <X size={14} />
                </button>
              </div>

              <p className="text-xs text-white/50 mt-2 flex items-center gap-1">
                <FileImage size={14} className="text-pw-blue-400" />
                {file?.name}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          onClick={() => fileInput.current?.click()}
          className="relative border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all"
          style={{
            borderColor: dragging
              ? 'rgba(0,170,255,0.7)'
              : 'rgba(0,170,255,0.2)',
            background: dragging
              ? 'rgba(0,170,255,0.08)'
              : 'rgba(255,255,255,0.02)',
            boxShadow: dragging
              ? '0 0 24px rgba(0,170,255,0.3)'
              : 'none',
          }}
        >
          <input
            ref={fileInput}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="hidden"
            onChange={(e) => {
              const selectedFile = e.target.files?.[0];
              if (selectedFile) handleFile(selectedFile);
            }}
          />

          <motion.div
            animate={dragging ? { scale: 1.1 } : { scale: 1 }}
            className="flex flex-col items-center gap-2"
          >
            <Upload size={32} className="text-pw-blue-400" />

            <p className="text-sm text-white/70">
              {dragging
                ? 'Drop your bill here'
                : 'Drag & drop or click to upload'}
            </p>

            <p className="text-xs text-white/40">
              PNG, JPG, WEBP up to 10MB
            </p>
          </motion.div>
        </div>
      </motion.div>

      {error && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3 mb-4"
        >
          {error}
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.3 }}
        className="flex flex-col items-center gap-4"
      >
        <RippleButton onClick={handleSubmit} disabled={busy}>
          {busy ? (
            <span className="flex items-center gap-3">
              <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin-ring" />
              {status}
              {progress > 0 && progress < 100
                ? ` ${progress}%`
                : ''}
            </span>
          ) : (
            <span className="flex items-center gap-2">
              <Sparkles size={18} />
              Analyze My Bill
            </span>
          )}
        </RippleButton>
      </motion.div>
    </div>
  );
}

function RippleButton({
  children,
  onClick,
  disabled,
}: {
  children: React.ReactNode;
  onClick: () => void;
  disabled: boolean;
}) {
  const [ripples, setRipples] = useState<
    { id: number; x: number; y: number }[]
  >([]);

  const handleClick = (
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    if (disabled) return;

    const rect = e.currentTarget.getBoundingClientRect();
    const id = Date.now();

    setRipples((prev) => [
      ...prev,
      {
        id,
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
      },
    ]);

    setTimeout(() => {
      setRipples((prev) =>
        prev.filter((ripple) => ripple.id !== id)
      );
    }, 600);

    onClick();
  };

  return (
    <motion.button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      whileHover={{ scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      className="btn-glow relative overflow-hidden px-10 py-4 text-lg disabled:opacity-60"
      style={{ minWidth: 280 }}
    >
      <span className="relative z-10 flex items-center justify-center">
        {children}
      </span>

      {ripples.map((ripple) => (
        <span
          key={ripple.id}
          className="absolute rounded-full bg-white/40 pointer-events-none"
          style={{
            left: ripple.x,
            top: ripple.y,
            width: 10,
            height: 10,
            transform: 'translate(-50%, -50%)',
            animation: 'ripple 0.6s ease-out',
          }}
        />
      ))}
    </motion.button>
  );
}
