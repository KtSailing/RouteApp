# frontend/Dockerfile
FROM node:22-alpine

WORKDIR /app

COPY package*.json ./
RUN npm install

COPY . .

# 外部からアクセスできるようにホストを0.0.0.0に設定
CMD ["npm", "run", "dev", "--", "--host"]