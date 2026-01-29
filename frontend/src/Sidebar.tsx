// src/Sidebar.tsx
import React, { useState } from 'react';
import type { Route } from './types';
import './Sidebar.css';

interface Props {
  addresses: string;
  setAddresses: (val: string) => void;
  vehicles: number;
  setVehicles: (val: number) => void;
  onSolve: () => void;
  isLoading: boolean;
  statusLog: string;
  resultRoutes: Route[];
  colors: string[];
}

export const Sidebar: React.FC<Props> = ({
  addresses,
  setAddresses,
  vehicles,
  setVehicles,
  onSolve,
  isLoading,
  statusLog,
  resultRoutes,
  colors,
}) => {
  return (
    <div className="sidebar">
      <h2>🚚 MTSP Optimizer</h2>
      
      <div className="input-group">
        <label>訪問先リスト (1行1住所)</label>
        <textarea
          value={addresses}
          onChange={(e) => setAddresses(e.target.value)}
          placeholder="地図をクリックするか住所を入力"
        />
      </div>

      <div className="input-group">
        <label>車両数</label>
        <input
          type="number"
          min={1}
          max={10}
          value={vehicles}
          onChange={(e) => setVehicles(Number(e.target.value))}
        />
      </div>

      <button onClick={onSolve} disabled={isLoading}>
        {isLoading ? '計算中...' : 'ルート計算開始'}
      </button>

      <div className="status-log">{statusLog}</div>

      <div className="results">
        {resultRoutes.map((route, i) => (
          <div
            key={i}
            className="vehicle-card"
            style={{ borderLeft: `5px solid ${colors[i % colors.length]}` }}
          >
            <h3>車両 {route.vehicle_id + 1}</h3>
            <p>⏳ 時間: {Math.round(route.duration_seconds / 60)} 分</p>
            <details>
              <summary>ルート詳細</summary>
              <ol>
                {route.addresses.map((addr, idx) => (
                  <li key={idx}>{addr}</li>
                ))}
              </ol>
            </details>
          </div>
        ))}
      </div>
    </div>
  );
};