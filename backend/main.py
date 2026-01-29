from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from celery.result import AsyncResult
from tasks import solve_mtsp_task  # tasks.pyから関数をインポート

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# リクエストのデータ形式を定義
class MTSPRequest(BaseModel):
    addresses: list[str]
    num_vehicles: int

@app.post("/solve")
async def solve_mtsp(request: MTSPRequest):
    """計算リクエストを受け付け、タスクIDを即座に返す"""
    # Celeryにタスクを投げる（.delayで非同期実行）
    task = solve_mtsp_task.delay(request.addresses, request.num_vehicles)
    return {"task_id": task.id, "message": "計算を開始しました"}

@app.get("/status/{task_id}")
async def get_status(task_id: str):
    """タスクIDを使って計算状況や結果を確認する"""
    task_result = AsyncResult(task_id)
    
    if task_result.state == 'PENDING':
        return {"state": "PENDING", "status": "計算待ち..."}
    elif task_result.state == 'STARTED':
        return {"state": "STARTED", "status": "計算中..."}
    elif task_result.state == 'SUCCESS':
        return {"state": "SUCCESS", "result": task_result.result}
    else:
        return {"state": task_result.state, "status": "その他"}