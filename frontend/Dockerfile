# --- ETAPE 1 : BUILD (On compile le React) ---
FROM node:22-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# --- ETAPE 2 : SERVEUR WEB (On expose le site) ---
FROM nginx:alpine
# On copie le code React compilé
COPY --from=builder /app/dist /usr/share/nginx/html
# NOUVEAU : On copie notre configuration anti-CORS
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]