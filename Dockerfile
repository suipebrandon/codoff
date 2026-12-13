# Use an official lightweight Node.js environment
FROM node:20-alpine

# Set the working folder inside the container
WORKDIR /app

# Copy package files and install dependencies
COPY package*.json ./
RUN npm install

# Copy the rest of your project code
COPY . .

# Expose the port your dev server uses (3000 for Next.js, 5173 for Vite)
EXPOSE 3000

# Start the development server
CMD ["npm", "run", "dev"]
