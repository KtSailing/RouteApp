from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from celery.result import AsyncResult
# tasks.py から2つのタスク関数をインポート
from tasks import solve_mtsp_task, solve_graph_mtsp_task

app = FastAPI()

# --- CORS設定 (重要) ---
# これがないと "No 'Access-Control-Allow-Origin' header" エラーが出ます
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # 本番環境では ["http://localhost:5173"] のように絞るべき
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- データモデル定義 ---
class MTSPRequest(BaseModel):
    addresses: list[str]
    num_vehicles: int

# グラフ用 (今回追加したもの)
class GraphMTSPRequest(BaseModel):
    coordinates: list[list[float]] # [[0,0], [10,20], ...]
    num_vehicles: int

# --- エンドポイント ---

@app.post("/solve")
async def solve_mtsp(request: MTSPRequest):
    """地図(住所)での計算用"""
    task = solve_mtsp_task.delay(request.addresses, request.num_vehicles)
    return {"task_id": task.id, "message": "地図計算を開始しました"}

@app.post("/solve-graph")
async def solve_graph(request: GraphMTSPRequest):
    """グラフ(座標)での計算用"""
    # tasks.py の solve_graph_mtsp_task を呼び出す
    task = solve_graph_mtsp_task.delay(request.coordinates, request.num_vehicles)
    return {"task_id": task.id, "message": "グラフ計算を開始しました"}

@app.get("/status/{task_id}")
async def get_status(task_id: str):
    """タスクの状況確認 (共通)"""
    task_result = AsyncResult(task_id)
    
    if task_result.state == 'PENDING':
        return {"state": "PENDING", "status": "計算待ち..."}
    elif task_result.state == 'STARTED':
        return {"state": "STARTED", "status": "計算中..."}
    elif task_result.state == 'SUCCESS':
        return {"state": "SUCCESS", "result": task_result.result}
    elif task_result.state == 'FAILURE':
         return {"state": "FAILURE", "status": "エラーが発生しました", "error": str(task_result.result)}
    else:
        return {"state": task_result.state, "status": "その他"}