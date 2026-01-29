// src/api.ts
import type { SolveResult, TaskStatusResponse } from './types';

const API_URL = import.meta.env.VITE_API_URL;

export const solveMtsp = async (addresses: string[], numVehicles: number): Promise<string> => {
  const response = await fetch(`${API_URL}/solve`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ addresses, num_vehicles: numVehicles }),
  });
  if (!response.ok) throw new Error('Network response was not ok');
  const data = await response.json();
  return data.task_id;
};

export const checkStatus = async (taskId: string): Promise<TaskStatusResponse> => {
  const response = await fetch(`${API_URL}/status/${taskId}`);
  if (!response.ok) throw new Error('Network response was not ok');
  return response.json();
};

// ポーリング処理（再帰的に呼び出す）
export const pollForResult = async (taskId: string): Promise<SolveResult> => {
  return new Promise((resolve, reject) => {
    const check = async () => {
      try {
        const data = await checkStatus(taskId);
        if (data.state === 'SUCCESS' && data.result) {
          resolve(data.result);
        } else if (data.state === 'FAILURE') {
          reject(new Error('Task failed'));
        } else {
          // まだ計算中なら2秒後に再チェック
          setTimeout(check, 2000);
        }
      } catch (e) {
        reject(e);
      }
    };
    check();
  });
};