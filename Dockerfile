# syntax=docker/dockerfile:1
# Stage 1: build the static site. Vite inlines VITE_* at BUILD time, hence the build arg.
FROM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
ARG VITE_API_URL=http://localhost:8080/api
ENV VITE_API_URL=$VITE_API_URL
RUN npm run build

# Stage 2: serve with nginx (SPA fallback in nginx.conf)
FROM nginx:alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
# The CSP must allow the API origin (scheme://host:port). A relative VITE_API_URL gives an empty value: 'self' covers it.
COPY security-headers.conf /etc/nginx/security-headers.conf
ARG VITE_API_URL=http://localhost:8080/api
RUN case "$VITE_API_URL" in //*) echo "VITE_API_URL must not be protocol-relative ($VITE_API_URL): use https://host/path or /path" >&2; exit 1;; esac \
  && origin=$(echo "$VITE_API_URL" | sed -nE 's|^(https?://[^/?#]+).*|\1|p') \
  && sed -i "s|__API_ORIGIN__|$origin|g" /etc/nginx/security-headers.conf
EXPOSE 80
