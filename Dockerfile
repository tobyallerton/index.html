# Railway builds this automatically. It only copies the UGC Studio app, not the slideshows.
FROM node:22-alpine
RUN apk add --no-cache ffmpeg
WORKDIR /app
COPY ugc-studio/ ./
ENV NODE_ENV=production
CMD ["node", "server.js"]
