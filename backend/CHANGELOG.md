# Changelog

## [Unreleased]

### Changed
- Integrated matchmaking functionality into the tournament system
- Removed standalone matchmaking endpoints
- Enhanced Tournament entity with integrated matchmaking methods
- Updated TournamentService and TournamentController to handle matchmaking
- Updated API routes to reflect the new structure

### Added
- New `getMatchmakingAnnouncement` method to Tournament entity
- API endpoint for tournament match announcements at `/api/tournaments/:id/matchmaking/announce`
- Documentation in `api-structure.md` explaining the new API structure

### Removed
- Standalone matchmaking routes under `/api/matchmaking/*`
- Removed matchmaking references from route index

## [1.0.0] - Initial Release
