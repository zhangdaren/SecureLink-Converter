export interface HistoryItem {
  id: string;
  originalUrl: string;
  baseUrl: string;
  generatedUrl: string;
  key: string;
  iv: string;
  timestamp: number;
}

export interface AppConfig {
  defaultKey: string;
  defaultIv: string;
  defaultBaseUrl: string;
}

export const STORAGE_KEYS = {
  HISTORY: 'slc_history',
  CONFIG: 'slc_config'
};
