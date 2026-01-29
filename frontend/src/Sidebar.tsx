// src/Sidebar.tsx
import React from 'react';
import type { Route } from './types';
import { PlaceAutocomplete } from './components/PlaceAutocomplete';
import './Sidebar.css';

interface Props {
  addresses: string[]; // 文字列の配列に変更
  setAddresses: (val: string[]) => void;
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

  const removeAddress = (index: number) => {
    const newAddresses = [...addresses];
    newAddresses.splice(index, 1);
    setAddresses(newAddresses);
  };

  const handlePlaceSelect = (address: string) => {
    // "日本、〒xxx-xxxx" などを除去して短くする
    const simpleAddr = address.replace(/^日本、(〒\d{3}-\d{4}\s+)?/, "");
    setAddresses([...addresses, simpleAddr]);
  };

  return (
    <div className="sidebar">
      <h2>🚚 MTSP Optimizer</h2>
      
      {/* 1. 住所追加エリア */}
      <div className="input-group">
        <label>場所を追加</label>
        <PlaceAutocomplete onPlaceSelect={handlePlaceSelect} />
        <p className="hint">※地図クリックでも追加できます</p>
      </div>

      {/* 2. 住所リスト表示エリア */}
      <div className="address-list-container">
        <label>訪問先リスト ({addresses.length}件)</label>
        <ul className="address-list">
          {addresses.map((addr, index) => (
            <li key={index} className={index === 0 ? "depot-item" : ""}>
              <span className="addr-text">
                {index === 0 ? "🏁 [拠点] " : `${index}. `}
                {addr}
              </span>
              <button 
                className="delete-btn"
                onClick={() => removeAddress(index)}
                title="削除"
              >×</button>
            </li>
          ))}
        </ul>
        {addresses.length < 2 && (
          <p className="error-text">※最低2箇所の住所が必要です</p>
        )}
      </div>

      <div className="input-group">
        <label>車両台数: {vehicles}台</label>
        <input
          type="range" // スライダーに変更して直感的に
          min={1}
          max={10}
          value={vehicles}
          onChange={(e) => setVehicles(Number(e.target.value))}
        />
      </div>

      <button onClick={onSolve} disabled={isLoading || addresses.length < 2}>
        {isLoading ? '計算中...' : '最適ルートを計算'}
      </button>

      {/* ログエリア */}
      {statusLog && <div className="status-log">{statusLog}</div>}

      {/* 結果エリア */}
      <div className="results">
        {resultRoutes.map((route, i) => (
          <div
            key={i}
            className="vehicle-card"
            style={{ borderLeft: `5px solid ${colors[i % colors.length]}` }}
          >
            <div className="vehicle-header">
                <strong>車両 {route.vehicle_id + 1}</strong>
                <span>{Math.round(route.duration_seconds / 60)} 分</span>
            </div>
            <details>
              <summary>ルート詳細 ({route.addresses.length}件)</summary>
              <ol className="route-steps">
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