FROM node:18.16.0

# Create app directory
WORKDIR /site/wwwroot/app

# Copy package.json, package-lock.json, turbo.json, and workspace package files for better caching
COPY package*.json ./
COPY turbo.json ./
COPY apps/api/package*.json apps/api/
COPY apps/main/package*.json apps/main/
COPY packages/tsconfig/package.json packages/tsconfig/
COPY packages/tsconfig/base.json packages/tsconfig/
COPY packages/tsconfig/nextjs.json packages/tsconfig/
COPY packages/tsconfig/react-library.json packages/tsconfig/

# Install app dependencies
RUN npm install
RUN cat turbo.json
# Debug: List installed workspaces
#RUN npm workspaces list

# Copy the rest of the application files
COPY . .

# Build the application
RUN npm run build

# Debug: List files to verify the contents
RUN ls -al /site/wwwroot/app
RUN ls -al /site/wwwroot/app/apps/api/dist
RUN ls -al /site/wwwroot/app/apps/main/.next

# Install PM2 globally
RUN npm install pm2 -g

# Set the PORT environment variable
ENV PORT 8080

# Expose the port the app runs on
EXPOSE 8080

# Start the application using PM2, choosing the config file based on an environment variable
ENTRYPOINT ["/usr/local/bin/docker-entrypoint.sh"]
CMD ["pm2-runtime", "start", "ecosystem-app.config.js"]
