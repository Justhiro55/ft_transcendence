# Tournament-Integrated Matchmaking API Structure

## Overview

This document outlines the API structure for our Pong tournament system with integrated matchmaking. The system has been designed to align with the subject requirements, where matchmaking is explicitly stated as a part of the tournament system:

> "There must be a matchmaking system: the tournament system should organize the matchmaking of the participants, and announce the next match."

## Tournament API Endpoints

All tournament-related endpoints are under `/api/tournaments`:

### Tournament Management

- `POST /api/tournaments`
  - Create a new tournament
  - Request body: `{ name: string }`

- `GET /api/tournaments`
  - List all tournaments

- `GET /api/tournaments/:id`
  - Get details for a specific tournament

- `DELETE /api/tournaments/:id`
  - Delete a tournament

- `GET /api/tournaments/status/:status`
  - Get tournaments filtered by status (registration, ongoing, finished)

- `GET /api/tournaments/players/:playerId`
  - Get tournaments for a specific player

### Player Management in Tournaments

- `POST /api/tournaments/:id/players`
  - Add a player to a tournament
  - Request body: `{ playerId: string }`

- `DELETE /api/tournaments/:id/players`
  - Remove a player from a tournament
  - Request body: `{ playerId: string }`

### Tournament Flow Control

- `POST /api/tournaments/:id/start`
  - Start a tournament (changes status from registration to ongoing)
  - Automatically creates match pairings

### Integrated Matchmaking Endpoints

These endpoints handle the tournament's matchmaking functionality:

- `GET /api/tournaments/:id/matches/next`
  - Get the next available match in the tournament
  - Used to determine which match should be played next

- `GET /api/tournaments/:id/current-round`
  - Get all matches for the current round of the tournament
  - Shows the current state of the tournament round

- `GET /api/tournaments/:id/matchmaking/announce`
  - Tournament-specific matchmaking announcement
  - Returns information about:
    - Current in-progress matches
    - Next matches ready to be played
    - Current round number
    - Total rounds in the tournament
  - This endpoint replaces the previous global matchmaking system

### Match Management

- `POST /api/tournaments/:id/matches/:matchId/game`
  - Create a game for a specific match

- `POST /api/tournaments/:id/matches/:matchId/result`
  - Record the result of a match
  - Request body: `{ winnerId: string }`
  - Automatically advances winners to the next round

## Changes from Previous API

The following standalone matchmaking endpoints have been removed:

- ~~`POST /api/matchmaking/join`~~
- ~~`POST /api/matchmaking/leave`~~
- ~~`GET /api/matchmaking/queue/:queueType`~~
- ~~`GET /api/matchmaking/matches`~~
- ~~`GET /api/matchmaking/matches/player/:playerId`~~

Instead, all matchmaking functionality is now handled through the tournament system, with players joining tournaments and being automatically matched through the tournament bracket.

## Implementation Details

- Tournaments manage their own internal bracket and matchmaking
- When a tournament starts, players are automatically paired into matches
- As matches complete, winners are automatically moved to the next round
- Tournaments track the current round and can announce which matches are next
- All match state is managed within the tournament entity

This architecture ensures that matchmaking is fully integrated with the tournament system as specified in the project requirements.
