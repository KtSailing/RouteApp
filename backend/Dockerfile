# ベースとなるPythonイメージ
FROM python:3.11-slim

# 作業ディレクトリを作成
WORKDIR /app

# ライブラリをインストール
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# ソースコードをコピー
COPY . .