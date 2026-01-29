// src/App.tsx
import { useState, useCallback } from 'react';
import { APIProvider, Map, type MapMouseEvent } from '@vis.gl/react-google-maps';
import { Sidebar } from './Sidebar';
import { Directions } from './Directions';
import { solveMtsp, pollForResult } from './api';
import { type Route } from './types';

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const VEHICLE_COLORS = ["#FF0000", "#0000FF", "#008000", "#FFA500", "#800080", "#00CED1"];

function App() {
  // 変更点1: ステートを配列で管理
  const [addresses, setAddresses] = useState<string[]>([
    "東京都庁",
    "東京タワー",
    "浅草寺",
    "渋谷スカイ",
    "東京ドーム"
  ]);
  const [vehicles, setVehicles] = useState<number>(2);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [log, setLog] = useState<string>("準備完了");

  const handleSolve = async () => {
    // 変更点2: 配列なのでsplit不要
    if (addresses.length < 2) {
      alert("住所を2つ以上入力してください");
      return;
    }

    setIsLoading(true);
    setRoutes([]);
    setLog("リクエスト送信中...");

    try {
      // そのまま渡す
      const taskId = await solveMtsp(addresses, vehicles);
      setLog(`計算タスク開始 (ID: ${taskId})\n処理中...`);
      
      const result = await pollForResult(taskId);
      setLog("計算完了！");
      setRoutes(result.routes);
    } catch (e: any) {
      setLog(`エラー: ${e.message}`);
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleMapClick = useCallback((e: MapMouseEvent) => {
    if (!e.detail.latLng) return;
    const { lat, lng } = e.detail.latLng;
    
    // 変更点3: クリック追加時も配列に追加
    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${API_KEY}`;
    
    fetch(url)
      .then(res => res.json())
      .then(data => {
        if (data.results && data.results[0]) {
          const address = data.results[0].formatted_address.replace(/^日本、(〒\d{3}-\d{4}\s+)?/, "");
          setAddresses(prev => [...prev, address]); // 配列に追加
          setLog(`追加: ${address}`);
        }
      })
      .catch(err => console.error(err));
  }, []);

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw' }}>
      <APIProvider apiKey={API_KEY} libraries={['places']}> {/* 重要: libraries propを追加 */}
        <Sidebar
          addresses={addresses}
          setAddresses={setAddresses}
          vehicles={vehicles}
          setVehicles={setVehicles}
          onSolve={handleSolve}
          isLoading={isLoading}
          statusLog={log}
          resultRoutes={routes}
          colors={VEHICLE_COLORS}
        />
        
        <div style={{ flexGrow: 1 }}>
          <Map
            defaultCenter={{ lat: 35.6895, lng: 139.6917 }}
            defaultZoom={11}
            gestureHandling={'greedy'}
            disableDefaultUI={false}
            onClick={handleMapClick}
            mapId="DEMO_MAP_ID"
          >
            {routes.map((route, index) => (
              <Directions
                key={`${route.vehicle_id}-${index}`}
                routeData={route}
                color={VEHICLE_COLORS[route.vehicle_id % VEHICLE_COLORS.length]}
              />
            ))}
          </Map>
        </div>
      </APIProvider>
    </div>
  );
}

export default App;