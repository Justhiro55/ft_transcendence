# Pong Game Frontend

This is the frontend for the Pong Game application, built with TypeScript and Tailwind CSS.

## Features

- Classic Pong game with keyboard controls
- Player management system (create, read, update, delete)
- Responsive design with Tailwind CSS
- SPA (Single Page Application) architecture

## Tech Stack

- TypeScript
- Tailwind CSS
- Vite (build tool)

## Development

### Prerequisites

- Node.js (v18+ recommended)
- npm or yarn

### Setup

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

### Building

```bash
# Build for production
npm run build

# Preview production build
npm run preview
```

## Project Structure

- `src/` - Source code
  - `components/` - Reusable UI components
  - `pages/` - Page components
  - `utils/` - Utility functions and services
  - `styles/` - CSS styles
- `public/` - Static assets

## API Integration

The frontend communicates with the backend for player management functionality. The API endpoints used are:

- `GET /players` - Get all players
- `GET /players/:id` - Get a player by ID
- `POST /players` - Create a new player
- `PUT /players/:id` - Update a player
- `DELETE /players/:id` - Delete a player
