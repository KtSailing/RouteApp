import React from 'react';
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd';
import { type Route } from './types';
import { PlaceAutocomplete } from './components/PlaceAutocomplete';
import './Sidebar.css';

interface Props {
  addresses: string[];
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

  const onDragEnd = (result: DropResult) => {
    if (!result.destination) return;
    const items = Array.from(addresses);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);
    setAddresses(items);
  };

  const removeAddress = (index: number) => {
    const newAddresses = [...addresses];
    newAddresses.splice(index, 1);
    setAddresses(newAddresses);
  };

  const clearAll = () => {
    if (confirm("リストを全て削除しますか？")) setAddresses([]);
  };

  const handlePlaceSelect = (address: string) => {
    const simpleAddr = address.replace(/^日本、(〒\d{3}-\d{4}\s+)?/, "");
    setAddresses([...addresses, simpleAddr]);
  };

  return (
    <div className="sidebar">
      {/* 1. 固定ヘッダー */}
      <div className="sidebar-header">
        <h2>MTSP Optimizer</h2>
        <button className="clear-btn" onClick={clearAll} disabled={addresses.length === 0}>
          クリア
        </button>
      </div>
      
      {/* 2. スクロール可能なメインエリア */}
      <div className="sidebar-content">
        {/* 入力エリア */}
        <div className="input-group">
          <div className="section-title">新しい場所を追加</div>
          <PlaceAutocomplete onPlaceSelect={handlePlaceSelect} />
        </div>

        {/* リストエリア */}
        <div className="input-group">
          <div className="section-title">
            訪問先リスト <span style={{fontWeight:'normal'}}>({addresses.length})</span>
          </div>
          
          <DragDropContext onDragEnd={onDragEnd}>
            <Droppable droppableId="address-list">
              {(provided) => (
                <ul
                  className="address-list"
                  {...provided.droppableProps}
                  ref={provided.innerRef}
                >
                  {addresses.length === 0 && (
                     <div className="empty-state">
                       地図をクリックするか、<br/>上の検索ボックスから追加してください
                     </div>
                  )}
                  {addresses.map((addr, index) => (
                    <Draggable key={`${addr}-${index}`} draggableId={`${addr}-${index}`} index={index}>
                      {(provided, snapshot) => (
                        <li
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          className={`address-item ${index === 0 ? "depot" : ""} ${snapshot.isDragging ? "dragging" : ""}`}
                          style={{ ...provided.draggableProps.style }}
                        >
                          <span className="drag-handle">⠿</span>
                          <span className="addr-text">
                            {index === 0 ? 
                                <span className="badge depot">START</span> : 
                                <span className="badge num">{index}</span>
                            }
                            {addr}
                          </span>
                          <button 
                            className="delete-btn"
                            onClick={() => removeAddress(index)}
                            title="削除"
                          >×</button>
                        </li>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </ul>
              )}
            </Droppable>
          </DragDropContext>
        </div>

        {/* 結果・ログエリア */}
        {(statusLog !== "準備完了" || resultRoutes.length > 0) && (
            <>
                {statusLog && <div className="status-log">{statusLog}</div>}
                
                <div className="results">
                    {resultRoutes.map((route, i) => (
                    <div
                        key={i}
                        className="vehicle-card"
                        style={{ borderLeft: `4px solid ${colors[i % colors.length]}` }}
                    >
                        <div className="vehicle-header" style={{ color: colors[i % colors.length] }}>
                            <span>車両 {route.vehicle_id + 1}</span>
                            <span>{Math.round(route.duration_seconds / 60)} 分</span>
                        </div>
                        <details>
                        <summary style={{cursor:'pointer', fontSize:'0.85rem', color:'#64748b'}}>ルート詳細を表示</summary>
                        <ol className="route-steps">
                            {route.addresses.map((addr, idx) => (
                            <li key={idx}>{addr}</li>
                            ))}
                        </ol>
                        </details>
                    </div>
                    ))}
                </div>
            </>
        )}
      </div>

      {/* 3. 固定フッター（操作系） */}
      <div className="sidebar-footer">
        <div className="slider-container">
            <span>車両台数: {vehicles}</span>
            <input
            type="range"
            min={1}
            max={10}
            value={vehicles}
            onChange={(e) => setVehicles(Number(e.target.value))}
            />
        </div>

        <button className="solve-btn" onClick={onSolve} disabled={isLoading || addresses.length < 2}>
            {isLoading ? '計算中...' : 'ルートを最適化する'}
        </button>
      </div>
    </div>
  );
};