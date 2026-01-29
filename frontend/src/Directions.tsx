import { useEffect, useState } from 'react';
import { useMap, useMapsLibrary, Marker } from '@vis.gl/react-google-maps';
import type { Route } from './types';

interface Props {
  routeData: Route;
  color: string;
}

export const Directions = ({ routeData, color }: Props) => {
  const map = useMap();
  const routesLibrary = useMapsLibrary('routes');
  const [directionsService, setDirectionsService] = useState<google.maps.DirectionsService>();
  const [directionsRenderer, setDirectionsRenderer] = useState<google.maps.DirectionsRenderer>();

  // 1. ServiceとRendererの初期化
  useEffect(() => {
    if (!routesLibrary || !map) return;

    const ds = new routesLibrary.DirectionsService();
    const dr = new routesLibrary.DirectionsRenderer({
      map,
      suppressMarkers: true, // Googleデフォルトのマーカーを消す
      preserveViewport: true,
      polylineOptions: {
        strokeColor: color,
        strokeWeight: 6,
        strokeOpacity: 0.7,
      },
    });

    setDirectionsService(ds);
    setDirectionsRenderer(dr);

    return () => {
      dr.setMap(null);
    };
  }, [routesLibrary, map, color]);

  // 2. ルート計算 (線を描くため)
  useEffect(() => {
    if (!directionsService || !directionsRenderer || !routeData) return;

    const coords = routeData.coordinates.map((c) => ({ lat: c[0], lng: c[1] }));
    const origin = coords[0];
    const destination = coords[coords.length - 1];
    const waypoints = coords.slice(1, -1).map((loc) => ({
      location: loc,
      stopover: true,
    }));

    directionsService.route(
      {
        origin,
        destination,
        waypoints,
        travelMode: google.maps.TravelMode.DRIVING,
      },
      (response, status) => {
        if (status === 'OK' && response) {
          directionsRenderer.setDirections(response);
        }
      }
    );
  }, [directionsService, directionsRenderer, routeData]);

  // 3. マーカー描画ロジックの変更
  return (
    <>
      {routeData.coordinates.map((coord, index) => {
        // ★変更: 最後の地点（＝拠点に戻る点）はマーカーを描画しない
        // （0番のマーカーが既にそこにあるため）
        if (index === routeData.coordinates.length - 1) return null;

        const isDepot = index === 0;
        
        // ★変更: 拠点は黒、それ以外は車両カラー
        const markerColor = isDepot ? "#000000" : color;
        const zIndex = isDepot ? 9999 : 1000 - index; // 拠点を最前面に

        return (
          <Marker
            key={`${routeData.vehicle_id}-${index}`}
            position={{ lat: coord[0], lng: coord[1] }}
            icon={{
              path: google.maps.SymbolPath.CIRCLE,
              scale: isDepot ? 14 : 12, // 拠点を少し大きく
              fillColor: markerColor,
              fillOpacity: 1,
              strokeColor: 'white',
              strokeWeight: 2,
            }}
            label={{
              text: `${index}`, // ★変更: 0, 1, 2... の順にする
              color: 'white',
              fontWeight: 'bold',
              fontSize: '12px',
            }}
            zIndex={zIndex}
            title={routeData.addresses[index]}
          />
        );
      })}
    </>
  );
};