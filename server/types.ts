export interface AIExtractionResult {
  patient_age?: number | null;
  patient_sex?: 'male' | 'female' | null;
  conditions?: string[] | null;
  interventions?: string[] | null;
  treatments?: string[] | null;
  locations_preference?: string[] | null;
}

export interface TrialLocation {
  facility?: string | null;
  city?: string | null;
  state?: string | null;
  country?: string | null;
  [key: string]: any;
}

export interface Intervention {
  name?: string | null;
  [key: string]: any;
}

export interface Trial {
  title?: string | null;
  conditions: string[];
  interventions: Intervention[];
  locations: TrialLocation[];
  status?: string | null;
  csvUrl?: string | null;
  raw?: any;
}
