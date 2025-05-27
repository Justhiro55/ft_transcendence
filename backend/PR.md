# Integrate Matchmaking with Tournament System

## Overview

This PR integrates the matchmaking functionality directly into the tournament system, as required by the project subject:

> "There must be a matchmaking system: the tournament system should organize the matchmaking of the participants, and announce the next match."

## Changes

### API Structure

- Removed standalone matchmaking routes under `/api/matchmaking/*`
- Enhanced tournament routes to handle matchmaking functionality
- Added `/api/tournaments/:id/matchmaking/announce` endpoint for match announcements
- Updated route registration in `routes/index.ts`

### Domain Logic

- Enhanced `Tournament` entity with integrated matchmaking functionality
- Added `getMatchmakingAnnouncement()` method to `Tournament` entity
- Updated `TournamentService` to use this method
- Fixed database handling in `SqliteTournamentRepository`

### Documentation

- Added detailed API structure documentation in `api-structure.md`
- Added changelog entry

## Why This Change?

1. **Aligns with Requirements**: The subject explicitly states that matchmaking should be part of the tournament system
2. **Simpler Architecture**: Eliminates duplication between tournament brackets and matchmaking queues
3. **Better User Experience**: Players see their matches directly in the tournament context
4. **Automatic Pairing**: Tournament system now handles matchmaking automatically

## Testing

The changes have been tested by:

1. Verifying database schema compatibility
2. Ensuring all tournament endpoints work correctly
3. Confirming that tournament brackets generate automatically
4. Checking match announcement functionality

## Related Issues

Resolves #XX - Integrate matchmaking with tournament system
