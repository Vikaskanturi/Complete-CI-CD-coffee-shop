FROM node:22-alpine

ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0 \
    PM2_HOME=/home/node/.pm2

WORKDIR /app

# Install PM2 globally, upgrade Alpine packages, then remove npm/corepack/yarn
# from the final runtime image to eliminate package-manager vulnerabilities.
RUN apk upgrade --no-cache \
    && npm install -g pm2@5 \
    && mkdir -p /home/node/.pm2 \
    && chown -R node:node /home/node/.pm2 \
    && npm cache clean --force \
    && rm -rf /usr/local/lib/node_modules/npm \
              /usr/local/lib/node_modules/corepack \
              /usr/local/bin/npm \
              /usr/local/bin/npx \
              /usr/local/bin/corepack \
              /usr/local/bin/yarn \
              /usr/local/bin/yarnpkg \
              /opt/yarn* \
              /root/.npm

# Copy server, PM2 config, and static website assets
COPY package.json ecosystem.config.cjs server.js index.html styles.css script.js ./
COPY images/ ./images/

USER node

EXPOSE 3000

HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/health').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

# pm2-runtime keeps PM2 in the foreground (PID 1) so the container stays running
# until stopped, while auto-restarting the Node.js app if it ever crashes.
CMD ["pm2-runtime", "start", "ecosystem.config.cjs"]
