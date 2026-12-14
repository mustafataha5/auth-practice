FROM node:24-bookworm-slim AS build
WORKDIR /srv
COPY package*.json ./
RUN npm ci --no-audit
COPY . .
RUN npm run build -- --configuration production
FROM nginx:stable-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /srv/dist/frontend/browser/ /usr/share/nginx/html/
