
export interface LocationData {
  lat: number;
  lng: number;
  city: string;
  region: string;
  country: string;
  carrier?: string;
  timezone?: string;
  isSpam?: boolean;
  score?: number;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface AnalysisResult {
  phoneNumber: string;
  location: LocationData;
  intelligence: string;
  sources: GroundingSource[];
}

export enum AppStatus {
  IDLE = 'IDLE',
  SCANNING = 'SCANNING',
  COMPLETED = 'COMPLETED',
  ERROR = 'ERROR'
}
