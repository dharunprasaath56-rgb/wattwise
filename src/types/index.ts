export type Bill = {
  id: string;
  user_id: string;
  upload_date: string;
  billing_period: string | null;
  previous_reading: number | null;
  current_reading: number | null;
  units_consumed: number | null;
  total_amount: number | null;
  bill_image_path: string | null;
  raw_ocr_text: string | null;
};

export type UserAppliance = {
  id: string;
  user_id: string;
  appliance_name: string;
  is_active: boolean;
};

export type MonthlyAnalysis = {
  id: string;
  user_id: string;
  bill_id: string | null;
  month: number;
  year: number;
  appliance_usage_json: ApplianceUsage[] | null;
  ai_recommendations_json: AiRecommendation[] | null;
  created_at: string;
};

export type ApplianceUsage = {
  name: string;
  kwh: number;
  percentage: number;
  level: 'low' | 'medium' | 'high';
};

export type AiRecommendation = {
  appliance: string;
  tip: string;
  potential_savings_kwh: number;
  potential_savings_cost: number;
  priority: 'high' | 'medium' | 'low';
};

export type OcrResult = {
  previousReading: number | null;
  currentReading: number | null;
  unitsConsumed: number | null;
  billingPeriod: string | null;
  totalAmount: number | null;
  consumerNumber: string | null;
  rawText: string;
};

export type AppSection =
  | 'landing'
  | 'analyser'
  | 'recommendation'
  | 'dashboard'
  | 'energy-plan'
  | 'energy-analytics';
