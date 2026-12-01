# ---- build the Angular app ----
FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# ---- serve with nginx (non-root, listens on 8080) ----
# The nginx image renders /etc/nginx/templates/*.template at start-up, substituting environment variables.
# BACKEND_URL is the in-cluster address of the API, e.g. http://dotnetcoreapi:8080
FROM nginxinc/nginx-unprivileged:stable-alpine
COPY docker/default.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist/electric-equipment-ui/browser/ /usr/share/nginx/html/
ENV BACKEND_URL=http://dotnetcoreapi:8080
EXPOSE 8080
