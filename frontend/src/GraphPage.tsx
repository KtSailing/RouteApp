import React, { useState, useMemo } from 'react';
import { checkStatus } from './api';
import type { Route } from './types';
import './Sidebar.css';

const API_URL = import.meta.env.VITE_API_URL;
const VEHICLE_COLORS = ["#2563eb", "#dc2626", "#16a34a", "#d97706", "#9333ea", "#0891b2"];

const DEFAULT_INPUT = "0,0\n50,50\n-50,50\n-50,-50\n50,-50\n0,80";

export const GraphPage = () => {
  const [inputData, setInputData] = useState<string>(DEFAULT_INPUT);
  const [vehicles, setVehicles] = useState<number>(2);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  // statusLog は削除

  const handleSolve = async () => {
    const coords = inputData.trim().split('\n').map(line => {
        const parts = line.split(',');
        if (parts.length !== 2) return null;
        const x = parseFloat(parts[0]);
        const y = parseFloat(parts[1]);
        if (isNaN(x) || isNaN(y)) return null;
        return [x, y];
    }).filter(c => c !== null) as number[][];

    if (coords.length < 2) {
        alert("座標を2つ以上入力してください");
        return;
    }

    setIsLoading(true);
    setRoutes([]);

    try {
        const response = await fetch(`${API_URL}/solve-graph`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ coordinates: coords, num_vehicles: vehicles }),
        });
        const { task_id } = await response.json();

        const poll = setInterval(async () => {
            try {
                const status = await checkStatus(task_id);
                if (status.state === 'SUCCESS' && status.result) {
                    clearInterval(poll);
                    setRoutes(status.result.routes);
                    setIsLoading(false);
                } else if (status.state === 'FAILURE') {
                    clearInterval(poll);
                    alert("計算失敗: " + status.error);
                    setIsLoading(false);
                }
            } catch (e) {
                console.error(e);
                clearInterval(poll);
                setIsLoading(false);
            }
        }, 1000);

    } catch (e) {
        console.error(e);
        alert("通信エラー");
        setIsLoading(false);
    }
  };

  const clearInput = () => {
    if (confirm("入力をクリアしますか？")) setInputData("");
  };

  const allCoords = useMemo(() => {
      return inputData.trim().split('\n')
          .map(l => l.split(',').map(Number))
          .filter(c => c.length === 2 && !isNaN(c[0]) && !isNaN(c[1]));
  }, [inputData]);

  const viewBoxStr = useMemo(() => {
      if (allCoords.length === 0) return "0 0 100 100";
      const depot = allCoords[0];
      let maxDist = 0;
      allCoords.forEach(c => {
          maxDist = Math.max(maxDist, Math.abs(c[0]-depot[0]), Math.abs(c[1]-depot[1]));
      });
      const padding = Math.max(maxDist * 0.2, 10);
      const halfSize = maxDist + padding;
      const size = halfSize * 2;
      return `${depot[0] - halfSize} ${depot[1] - halfSize} ${size} ${size}`;
  }, [allCoords]);

  return (
    <div style={{ display: 'flex', height: 'calc(100vh - 50px)', width: '100vw' }}>
      
      <div className="sidebar">
        <div className="sidebar-header">
            <h2>経路作成</h2>
            <button className="clear-btn" onClick={clearInput} disabled={!inputData}>
                クリア
            </button>
        </div>
        
        <div className="sidebar-controls">
            <div className="autocomplete-wrapper">
                <div className="section-title">座標データ (X, Y)</div>
                <textarea 
                    className="autocomplete-input" 
                    style={{
                        height: '240px', /* ★変更: 120px -> 240px に拡大 */
                        fontFamily: 'monospace', 
                        whiteSpace: 'pre', 
                        resize: 'none',
                        lineHeight: '1.4'
                    }}
                    value={inputData}
                    onChange={(e) => setInputData(e.target.value)}
                    placeholder="0,0 (Start)&#13;&#10;10,20&#13;&#10;..."
                />
            </div>
            
            <div className="slider-container">
                <span>車両台数: {vehicles}</span>
                <input 
                    type="range" 
                    min={1} max={10} 
                    value={vehicles} 
                    onChange={(e)=>setVehicles(Number(e.target.value))} 
                />
            </div>

            {/* ★変更: ローディング中はテキストを変える */}
            <button 
                className="solve-btn" 
                onClick={handleSolve} 
                disabled={isLoading || allCoords.length < 2}
            >
                {isLoading ? '計算中...' : '最適ルートを計算'}
            </button>
        </div>

        <div className="sidebar-scroll-area">
            {/* ログ表示エリアを削除 */}
            
            {routes.length > 0 && (
                <div className="results">
                    {routes.map((route, i) => {
                        const color = VEHICLE_COLORS[route.vehicle_id % VEHICLE_COLORS.length];
                        return (
                            <div
                                key={i}
                                className="vehicle-card"
                                style={{ borderLeft: `4px solid ${color}` }}
                            >
                                <div className="vehicle-header" style={{ color: color }}>
                                    <span>車両 {route.vehicle_id + 1}</span>
                                    <span style={{fontSize:'0.8rem', color:'#666'}}>総距離: {route.duration_seconds}</span>
                                </div>
                                <details open>
                                    <summary style={{cursor:'pointer', fontSize:'0.8rem', color:'#64748b'}}>
                                        ルート詳細 ({route.addresses.length}点)
                                    </summary>
                                    <div style={{fontSize:'0.85rem', marginTop:'8px', paddingLeft:'10px', color:'#334155'}}>
                                        {route.addresses.map((addr, idx) => (
                                            <div key={idx} style={{marginBottom:'4px'}}>
                                                <span className="badge num" style={{marginRight:'6px'}}>{idx===0 || idx===route.addresses.length-1 ? 0 : idx}</span>
                                                {addr}
                                            </div>
                                        ))}
                                    </div>
                                </details>
                            </div>
                        );
                    })}
                </div>
            )}
            
            {routes.length === 0 && !isLoading && (
                 <div className="empty-state" style={{border:'none', padding:'0', color:'#ccc'}}>
                    計算結果がここに表示されます
                 </div>
            )}
        </div>
      </div>

      <div style={{ flexGrow: 1, padding: '20px', background: '#f8fafc', display:'flex', justifyContent:'center', alignItems:'center' }}>
        <div style={{ width: '90%', height: '90%', background: 'white', borderRadius: '12px', boxShadow: '0 4px 20px rgba(0,0,0,0.05)', padding: '20px', boxSizing: 'border-box' }}>
            {allCoords.length > 0 ? (
                <svg viewBox={viewBoxStr} style={{ width: '100%', height: '100%' }}>
                    {routes.map((route, i) => {
                        const color = VEHICLE_COLORS[route.vehicle_id % VEHICLE_COLORS.length];
                        const d = route.coordinates.map((c, idx) => `${idx===0?'M':'L'} ${c[0]} ${c[1]}`).join(' ');
                        return (
                            <path 
                                key={i} 
                                d={d} 
                                stroke={color} 
                                strokeWidth="2" 
                                fill="none" 
                                opacity="0.8" 
                                strokeLinecap="round" 
                                strokeLinejoin="round" 
                            />
                        );
                    })}
                    {allCoords.map((c, i) => {
                        const isDepot = i === 0;
                        const r = isDepot ? 4 : 2.5; 
                        const fill = isDepot ? "#1e293b" : "#94a3b8";
                        return (
                        <g key={i}>
                            <circle cx={c[0]} cy={c[1]} r={r} fill={fill} />
                            <text 
                                x={c[0]} 
                                y={c[1] - (isDepot?6:4)} 
                                fontSize="8" 
                                textAnchor="middle" 
                                fill="#475569" 
                                style={{pointerEvents:'none', fontWeight:'bold'}}
                            >
                                {i}
                            </text>
                        </g>
                    )})}
                </svg>
            ) : (
                <div style={{display:'flex', justifyContent:'center', alignItems:'center', height:'100%', color:'#94a3b8'}}>
                    座標を入力してください
                </div>
            )}
        </div>
      </div>
    </div>
  );
};