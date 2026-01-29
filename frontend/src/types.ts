export interface Route {
  vehicle_id: number;
  addresses: string[];
  coordinates: [number, number][]; // [lat, lng]
  duration_seconds: number;
}

export interface SolveResult {
  status: string;
  total_duration: number;
  routes: Route[];
  message?: string;
}

export interface TaskStatusResponse {
  state: 'PENDING' | 'STARTED' | 'SUCCESS' | 'FAILURE';
  status?: string;
  result?: SolveResult;
  error?: string; // ★ここを追加！
}