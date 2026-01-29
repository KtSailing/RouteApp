import React from 'react';
import { DragDropContext, Droppable, Draggable, type DropResult } from '@hello-pangea/dnd';
import type { Route } from './types';
import { PlaceAutocomplete } from './components/PlaceAutocomplete';
import './Sidebar.css';

interface Props {
  addresses: string[];
  setAddresses: (val: string[]) => void;
  vehicles: number;
  setVehicles: (val: number) => void;
  onSolve: () => void;
  isLoading: boolean;
  // statusLog は削除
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
      {/* 1. Header */}
      <div className="sidebar-header">
        <h2>経路作成</h2>
        <button className="clear-btn" onClick={clearAll} disabled={addresses.length === 0}>
          クリア
        </button>
      </div>
      
      {/* 2. Controls */}
      <div className="sidebar-controls">
        <div className="autocomplete-wrapper">
            <PlaceAutocomplete onPlaceSelect={handlePlaceSelect} />
        </div>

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

       {/* 計算ボタン */}
        <button 
            className="solve-btn" 
            onClick={onSolve} 
            disabled={isLoading || addresses.length < 2}
        >
            {/* ★変更: ローディング中はテキストを変える */}
            {isLoading ? '計算中...' : '最適ルートを計算'}
        </button>
      </div>

      {/* 3. Scrollable List & Results */}
      <div className="sidebar-scroll-area">
        <div className="section-title">
           訪問先リスト ({addresses.length})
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
                        className={`address-item ${index === 0 ? "depot" : ""}`}
                        style={{ ...provided.draggableProps.style, opacity: snapshot.isDragging ? 0.8 : 1 }}
                    >
                        <span className="drag-handle">⠿</span>
                        <span className="addr-text">{index===0 ? "[拠点] " : ""}{addr}</span>
                        <button 
                        className="delete-btn"
                        onClick={() => removeAddress(index)}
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

        {/* 結果表示エリア: ログ表示を削除 */}
        {resultRoutes.length > 0 && (
            <div className="results">
                {resultRoutes.map((route, i) => (
                <div
                    key={i}
                    className="vehicle-card"
                    style={{ borderLeft: `4px solid ${colors[i % colors.length]}` }}
                >
                    <div style={{fontWeight:'bold', color: colors[i % colors.length], marginBottom:'5px'}}>
                        車両 {route.vehicle_id + 1} ({Math.round(route.duration_seconds / 60)} 分)
                    </div>
                    <details open>
                    <summary style={{cursor:'pointer', fontSize:'0.8rem', color:'#666'}}>ルート詳細</summary>
                    <div style={{fontSize:'0.85rem', marginTop:'5px', paddingLeft:'10px', color:'#444'}}>
                        {route.addresses.map((addr, idx) => {
                            const isLast = idx === route.addresses.length - 1;
                            const displayNum = isLast ? "0" : idx;
                            const isDepot = idx === 0 || isLast;
                            return (
                                <div key={idx} style={{marginBottom:'4px', display:'flex', alignItems:'flex-start'}}>
                                    <span 
                                        style={{
                                            display:'inline-block', 
                                            width:'20px', 
                                            textAlign:'center',
                                            marginRight:'8px',
                                            background: isDepot ? '#333' : '#eee',
                                            color: isDepot ? '#fff' : '#555',
                                            borderRadius:'4px',
                                            fontSize:'0.75rem',
                                            fontWeight:'bold',
                                            flexShrink: 0
                                        }}
                                    >
                                        {displayNum}
                                    </span>
                                    <span>
                                        {addr}
                                        {isLast && <span style={{fontSize:'0.75em', color:'#888', marginLeft:'5px'}}>(帰着)</span>}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                    </details>
                </div>
                ))}
            </div>
        )}
      </div>
    </div>
  );
};