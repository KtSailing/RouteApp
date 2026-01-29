import os
import math
import googlemaps
from celery import Celery
from ortools.constraint_solver import routing_enums_pb2
from ortools.constraint_solver import pywrapcp

# Celeryの設定
celery_app = Celery(
    "mtsp_worker",
    broker="redis://redis:6379/0",
    backend="redis://redis:6379/0"
)

# 【変更点】ここではグローバル変数として初期化しない
# API_KEY = os.getenv("GOOGLE_MAPS_API_KEY")
# gmaps = googlemaps.Client(key=API_KEY)

def get_gmaps_client():
    """
    必要な時だけクライアントを作成するヘルパー関数
    """
    api_key = os.getenv("GOOGLE_MAPS_API_KEY")
    if not api_key:
        raise ValueError("GOOGLE_MAPS_API_KEY が環境変数に設定されていません")
    return googlemaps.Client(key=api_key)

def create_data_model(addresses, num_vehicles):
    """
    1. 住所を座標(Lat/Lng)に変換 (Geocoding)
    2. Google Mapsから距離(時間)行列を取得 (Distance Matrix)
    3. OR-Tools用のデータ構造を作成
    """
    # 【変更点】関数の中でクライアントを初期化する
    gmaps = get_gmaps_client()

    data = {}
    
    # 1. Geocoding (住所 -> 座標)
    locations = []
    coords = []
    
    print("--- Geocoding開始 ---")
    for addr in addresses:
        geocode_result = gmaps.geocode(addr)
        if not geocode_result:
            raise ValueError(f"住所が見つかりません: {addr}")
        
        loc = geocode_result[0]['geometry']['location']
        locations.append(addr)
        coords.append((loc['lat'], loc['lng']))
        print(f"変換成功: {addr} -> {loc}")

    data['locations'] = locations
    data['coordinates'] = coords
    data['num_vehicles'] = num_vehicles
    data['depot'] = 0  # 最初の住所を拠点（出発点）とする

    # 2. Distance Matrix (座標間の移動時間を取得)
    print("--- Distance Matrix取得開始 ---")
    
    # Distance Matrix APIを呼び出し
    matrix_result = gmaps.distance_matrix(
        origins=coords,
        destinations=coords,
        mode="driving",
        language="ja"
    )

    # APIの結果をOR-Toolsで使える2次元配列(秒単位)に変換
    time_matrix = []
    rows = matrix_result['rows']
    for row in rows:
        row_list = []
        for element in row['elements']:
            if element['status'] == 'OK':
                row_list.append(element['duration']['value']) # 秒
            else:
                # 到達不能な場合は巨大な値を入れる
                row_list.append(999999) 
        time_matrix.append(row_list)
    
    data['time_matrix'] = time_matrix
    return data

@celery_app.task
def solve_mtsp_task(addresses: list, num_vehicles: int):
    """
    MTSPを解くメインタスク
    """
    try:
        # --- データ準備 ---
        # ここで create_data_model が呼ばれ、その中で gmaps が初期化される
        data = create_data_model(addresses, num_vehicles)

        # --- OR-Tools セットアップ ---
        manager = pywrapcp.RoutingIndexManager(
            len(data['time_matrix']),
            data['num_vehicles'],
            data['depot']
        )

        routing = pywrapcp.RoutingModel(manager)

        def time_callback(from_index, to_index):
            from_node = manager.IndexToNode(from_index)
            to_node = manager.IndexToNode(to_index)
            return data['time_matrix'][from_node][to_node]

        transit_callback_index = routing.RegisterTransitCallback(time_callback)
        routing.SetArcCostEvaluatorOfAllVehicles(transit_callback_index)

        dimension_name = 'Time'
        routing.AddDimension(
            transit_callback_index,
            0,  # slack
            86400,  # capacity (24時間)
            True,  # start_cumul_to_zero
            dimension_name
        )
        time_dimension = routing.GetDimensionOrDie(dimension_name)
        
        global_span_cost_coefficient = 100
        time_dimension.SetGlobalSpanCostCoefficient(global_span_cost_coefficient)

        # --- 探索パラメータ設定 ---
        search_parameters = pywrapcp.DefaultRoutingSearchParameters()
        search_parameters.first_solution_strategy = (
            routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC)
        search_parameters.local_search_metaheuristic = (
            routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH)
        search_parameters.time_limit.seconds = 5

        # --- 解く ---
        solution = routing.SolveWithParameters(search_parameters)

        # --- 結果の整形 ---
        if solution:
            routes = []
            total_time = 0
            
            for vehicle_id in range(data['num_vehicles']):
                index = routing.Start(vehicle_id)
                route_coords = []
                route_addresses = []
                route_time = 0
                
                while not routing.IsEnd(index):
                    node_index = manager.IndexToNode(index)
                    route_coords.append(data['coordinates'][node_index])
                    route_addresses.append(data['locations'][node_index])
                    
                    previous_index = index
                    index = solution.Value(routing.NextVar(index))
                    
                    route_time += data['time_matrix'][manager.IndexToNode(previous_index)][manager.IndexToNode(index)]

                node_index = manager.IndexToNode(index)
                route_coords.append(data['coordinates'][node_index])
                route_addresses.append(data['locations'][node_index])
                
                routes.append({
                    "vehicle_id": vehicle_id,
                    "addresses": route_addresses,
                    "coordinates": route_coords,
                    "duration_seconds": route_time
                })
                total_time += route_time

            return {
                "status": "success",
                "total_duration": total_time,
                "routes": routes
            }
        else:
            return {"status": "failed", "message": "解が見つかりませんでした"}

    except Exception as e:
        # エラー発生時はメッセージを返す
        return {"status": "error", "message": str(e)}
    

def create_euclidean_data_model(coordinates, num_vehicles):
    """
    XY座標からユークリッド距離行列を作成する
    """
    data = {}
    data['locations'] = [f"Point {i}" for i in range(len(coordinates))] # 仮の名前
    data['coordinates'] = coordinates
    data['num_vehicles'] = num_vehicles
    data['depot'] = 0

    # 距離行列の計算 (hypotでユークリッド距離を算出)
    time_matrix = []
    for i in range(len(coordinates)):
        row_list = []
        for j in range(len(coordinates)):
            # 距離をコストとする (整数化して扱うのが一般的)
            dist = math.hypot(coordinates[i][0] - coordinates[j][0], coordinates[i][1] - coordinates[j][1])
            row_list.append(int(dist * 100)) # 精度を保つため100倍して整数化
        time_matrix.append(row_list)
    
    data['time_matrix'] = time_matrix
    return data

@celery_app.task
def solve_graph_mtsp_task(coordinates: list, num_vehicles: int):
    """
    グラフ（XY座標）用のMTSPソルバー
    """
    try:
        # Google Mapsではなく、ユークリッド距離モデルを使用
        data = create_euclidean_data_model(coordinates, num_vehicles)

        # --- 以下、OR-Toolsのロジックは solve_mtsp_task とほぼ共通 ---
        manager = pywrapcp.RoutingIndexManager(
            len(data['time_matrix']),
            data['num_vehicles'],
            data['depot']
        )
        routing = pywrapcp.RoutingModel(manager)

        def distance_callback(from_index, to_index):
            from_node = manager.IndexToNode(from_index)
            to_node = manager.IndexToNode(to_index)
            return data['time_matrix'][from_node][to_node]

        transit_callback_index = routing.RegisterTransitCallback(distance_callback)
        routing.SetArcCostEvaluatorOfAllVehicles(transit_callback_index)

        dimension_name = 'Distance'
        routing.AddDimension(
            transit_callback_index,
            0,
            3000000, # 十分大きな値
            True,
            dimension_name
        )
        distance_dimension = routing.GetDimensionOrDie(dimension_name)
        distance_dimension.SetGlobalSpanCostCoefficient(100)

        search_parameters = pywrapcp.DefaultRoutingSearchParameters()
        search_parameters.first_solution_strategy = (
            routing_enums_pb2.FirstSolutionStrategy.PATH_CHEAPEST_ARC)
        search_parameters.local_search_metaheuristic = (
            routing_enums_pb2.LocalSearchMetaheuristic.GUIDED_LOCAL_SEARCH)
        search_parameters.time_limit.seconds = 5

        solution = routing.SolveWithParameters(search_parameters)

        if solution:
            routes = []
            total_dist = 0
            
            for vehicle_id in range(data['num_vehicles']):
                index = routing.Start(vehicle_id)
                route_coords = []
                route_names = []
                route_dist = 0
                
                while not routing.IsEnd(index):
                    node_index = manager.IndexToNode(index)
                    route_coords.append(data['coordinates'][node_index])
                    route_names.append(f"({data['coordinates'][node_index][0]}, {data['coordinates'][node_index][1]})")
                    
                    previous_index = index
                    index = solution.Value(routing.NextVar(index))
                    route_dist += data['time_matrix'][manager.IndexToNode(previous_index)][manager.IndexToNode(index)]

                node_index = manager.IndexToNode(index)
                route_coords.append(data['coordinates'][node_index])
                route_names.append(f"({data['coordinates'][node_index][0]}, {data['coordinates'][node_index][1]})")
                
                routes.append({
                    "vehicle_id": vehicle_id,
                    "addresses": route_names, # 座標を名前として返す
                    "coordinates": route_coords,
                    "duration_seconds": route_dist / 100 # 元に戻す
                })
                total_dist += route_dist

            return {
                "status": "success",
                "total_duration": total_dist / 100,
                "routes": routes
            }
        else:
            return {"status": "failed", "message": "解が見つかりませんでした"}

    except Exception as e:
        return {"status": "error", "message": str(e)}