// src/App.tsx
import { useState, useCallback, useEffect } from 'react'; // useEffect追加
import { APIProvider, Map, type MapMouseEvent } from '@vis.gl/react-google-maps';
import { Sidebar } from './Sidebar';
import { Directions } from './Directions';
import { solveMtsp, pollForResult } from './api';
import type { Route } from './types';

const API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
const VEHICLE_COLORS = ["#FF0000", "#0000FF", "#008000", "#FFA500", "#800080", "#00CED1"];

// 初期データの定義
const INITIAL_ADDRESSES = [
  "東京都庁",
  "東京タワー",
  "浅草寺",
  "渋谷スカイ",
  "東京ドーム"
];

function App() {
  // 1. 初期化時にlocalStorageから読み込む
  const [addresses, setAddresses] = useState<string[]>(() => {
    const saved = localStorage.getItem('mtsp_addresses');
    return saved ? JSON.parse(saved) : INITIAL_ADDRESSES;
  });

  const [vehicles, setVehicles] = useState<number>(2);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [log, setLog] = useState<string>("準備完了");

  // 2. addressesが変更されるたびにlocalStorageに保存
  useEffect(() => {
    localStorage.setItem('mtsp_addresses', JSON.stringify(addresses));
  }, [addresses]);

  const handleSolve = async () => {
    // ... (変更なし) ...
    if (addresses.length < 2) {
      alert("住所を2つ以上入力してください");
      return;
    }

    setIsLoading(true);
    setRoutes([]);
    setLog("リクエスト送信中...");

    try {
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
    // ... (変更なし) ...
    if (!e.detail.latLng) return;
    const { lat, lng } = e.detail.latLng;
    
    const url = `https://maps.googleapis.com/maps/api/geocode/json?latlng=${lat},${lng}&key=${API_KEY}`;
    
    fetch(url)
      .then(res => res.json())
      .then(data => {
        if (data.results && data.results[0]) {
          const address = data.results[0].formatted_address.replace(/^日本、(〒\d{3}-\d{4}\s+)?/, "");
          setAddresses(prev => [...prev, address]);
          setLog(`追加: ${address}`);
        }
      })
      .catch(err => console.error(err));
  }, []);

  return (
    <div style={{ display: 'flex', height: '100vh', width: '100vw' }}>
      <APIProvider apiKey={API_KEY} libraries={['places']}>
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