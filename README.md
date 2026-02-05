# RouteApp

## 概要
最適経路を作成できるwebアプリケーションです。<br>
拠点とその他複数の地点を指定し、それらを複数人が手分けして訪問する際に、最も総移動距離が短い経路のセットを示します。<br>
**複数巡回セールスマン問題**という組合せ最適化問題をアプリ上で解くことを目的として作成しました。

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![React](https://img.shields.io/badge/frontend-React%20%2B%20TypeScript-blue)
![Python](https://img.shields.io/badge/backend-FastAPI%20%2B%20Celery-green)
![Docker](https://img.shields.io/badge/infra-Docker-2496ED)

## デモ
https://github.com/user-attachments/assets/2c12b92c-7c91-4f98-8c24-a98f8b683442

https://github.com/user-attachments/assets/e269d9e2-859b-404b-a294-3f00e3ccd984

## 主な機能

### 1. 地図モード (Map Mode)
Google Maps Platformを利用し、実際の道路ネットワークに基づいたルート最適化を行います。
* **住所検索 & クリック追加:** オートコンプリート検索や地図クリックで訪問先を直感的に追加。
* **ドラッグ & ドロップ:** リストの順序を入れ替え、出発地（拠点）を自由に変更可能。
* **リアルなルート描画:** 道路に沿った正確なルートを車両ごとに色分けして表示。
* **訪問順序の最適化:** 複数台の車両に効率よく配送先を割り振ります。

###　2. グラフモード (Graph Mode)
ユークリッド距離（直線距離）に基づいた純粋な数学的最適化を行います。
* **座標入力:** XY座標のリストを入力して計算。
* **グラフ可視化:** 拠点を中心としたSVGグラフで解を描画。
* **シミュレーション:** アルゴリズムの挙動確認や、工場内レイアウトの最適化などに利用可能。

### 3. システムの特徴
* **非同期処理:** 重い計算処理をバックグラウンド（Celery + Redis）で実行するため、UIがフリーズしません。
* **Google OR-Tools:** 強力な最適化エンジンを使用し、短時間で良質な解を導出。
* **データの永続化:** LocalStorageを利用し、ブラウザを閉じても入力データを保持。


## 技術スタック

| Category | Technology | Description |
| --- | --- | --- |
| **Frontend** | React (Vite) | UIライブラリ |
| | TypeScript | 型安全性 |
| | @vis.gl/react-google-maps | Google Maps連携 |
| | @hello-pangea/dnd | ドラッグ & ドロップ |
| | React Router | ページ遷移 |
| **Backend** | Python 3.11 | 言語 |
| | FastAPI | Web APIフレームワーク |
| | Celery | 非同期タスクキュー |
| | Google OR-Tools | 組合せ最適化ソルバー |
| **Infra** | Docker & Compose | コンテナ環境 |
| | Redis | メッセージブローカー |

## セットアップ手順

### 前提条件
* Docker Desktop (または OrbStack) がインストールされていること。
* **Google Cloud Platform (GCP)** のAPIキーが必要です。
    * 以下のAPIを有効にしてください：
        * Maps JavaScript API
        * Places API (New)
        * Geocoding API
        * Directions API
        * Distance Matrix API

### 1. リポジトリのクローン
```bash
git clone [https://github.com/KtSailing/RouteApp.git](https://github.com/KtSailing/RouteApp.git)
cd RouteApp
```

### 2. 環境変数の設定

#### フロントエンド
`frontend` ディレクトリ直下に `.env` ファイルを作成し、APIキーを設定します。

```bash
# frontend/.env
VITE_GOOGLE_MAPS_API_KEY=あなたのGoogleMapsAPIキー
VITE_API_URL=http://localhost:8000
```

#### バックエンド
`docker-compose.yml` ファイルを開き、`worker` サービスの環境変数にAPIキーを設定します。

```yaml
# docker-compose.yml
  worker:
    # ...
    environment:
      - C_FORCE_ROOT=true
      - GOOGLE_MAPS_API_KEY=あなたのGoogleMapsAPIキー # ←ここを書き換え
```

### 3. アプリケーションの起動
プロジェクトのルートディレクトリで以下のコマンドを実行します。
これにより、バックエンド(API/Worker)、DB(Redis)、フロントエンド(React)のすべてが起動します。

```bash
docker-compose up --build
```

初回ビルドには数分かかる場合があります。
ログにエラーが出ず、各コンテナが起動すれば準備完了です。

### 4. アクセス
ブラウザで以下のURLにアクセスしてください。

* **Webアプリ:** [http://localhost:5173](http://localhost:5173)
* **APIドキュメント:** [http://localhost:8000/docs](http://localhost:8000/docs)

## ディレクトリ構成

```text
RouteApp/
├── docker-compose.yml      # コンテナ構成定義
├── backend/                # Python Backend
│   ├── Dockerfile
│   ├── main.py             # FastAPI エントリーポイント
│   ├── tasks.py            # Celery ワーカーロジック (MTSP計算)
│   └── requirements.txt
└── frontend/               # React Frontend
    ├── Dockerfile
    ├── index.html
    ├── src/
    │   ├── App.tsx         # ルーティング設定
    │   ├── Sidebar.tsx     # 共通サイドバーコンポーネント
    │   ├── MapPage.tsx     # 地図モード画面
    │   ├── GraphPage.tsx   # グラフモード画面
    │   ├── Directions.tsx  # ルート描画コンポーネント
    │   └── api.ts          # API通信ロジック
    └── ...
```

## 使い方

### 地図モード
1.  画面左上のナビゲーションで「地図モード」を選択。
2.  「場所を追加」ボックスで住所を検索するか、地図上をクリックして拠点を追加します。
    * **リストの一番上が「出発地（拠点）」になります。** ドラッグ＆ドロップで入れ替え可能です。
3.  スライダーで車両台数を設定します。
4.  「最適ルートを計算」ボタンをクリックします。
5.  計算完了後、地図上に色分けされたルートが表示されます。

### グラフモード
1.  画面左上のナビゲーションで「 グラフモード」を選択。
2.  テキストエリアに座標（`x,y`）を入力します。（例: `0,0`）
    * 1行目の座標が中心（拠点）となります。
3.  車両台数を設定し、「最適ルートを計算」をクリックします。
4.  右側にグラフが描画されます。

## 注意事項
* **APIコスト:** Google Maps Platform は従量課金制です。Distance Matrix APIは地点数の二乗でリクエストが発生するため、大量の地点（20箇所以上など）を計算する場合はコストにご注意ください。
* **API制限:** Google Directions APIの仕様により、1つのルート描画リクエストに含まれる経由地（waypoints）は最大25箇所までです。

## License
This project is licensed under the MIT License.
