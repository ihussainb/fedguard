# Use a stable version of Node.js
FROM node:18-alpine

# Set the working directory inside the container
WORKDIR /app

# Copy package.json and package-lock.json to leverage caching
COPY package*.json ./

# Install all frontend dependencies
RUN npm install

# Copy the rest of the frontend application code
COPY . .

# Expose the port the Next.js app runs on
EXPOSE 3000

# The command to start the development server
CMD ["npm", "run", "dev"]