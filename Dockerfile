# Widget para o EasyPanel: monta o painel e a transmissão e serve tudo numa porta só.
# Monte um volume em /app/data para não perder o estado, as chaves do YouTube e os logos enviados.
FROM node:22-alpine
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npx vite build
ENV NODE_ENV=production PORT=3000
EXPOSE 3000
CMD ["npx", "tsx", "server/index.ts"]
