# Backend Service with Prisma ORM

This backend service uses a clean architecture approach with:
- Domain entities and value objects
- Application services and use cases
- Infrastructure for external concerns (database, repositories, etc.)
- Interface adapters (controllers, routes)

## Database Access

The project uses two database access methods:

### Prisma ORM (Active)

Prisma is the main ORM for database operations:

```typescript
// Access Prisma in services
constructor(private playerRepository: PlayerRepository) {}

// Example repository implementation with Prisma
export class PrismaPlayerRepository implements PlayerRepository {
  constructor(private prisma: PrismaClient) {}

  async findById(id: number): Promise<Player | null> {
    const player = await this.prisma.player.findUnique({
      where: { id }
    });
    // Map to domain entity...
  }
}
```

### Raw SQL (Legacy)

The project still contains the original SQLite repositories using raw SQL queries. These are kept for reference but are no longer actively used:

```typescript
// [NOTE] Deprecated - using raw SQL queries
export class SqlitePlayerRepository implements PlayerRepository {
  async findById(id: number): Promise<Player | null> {
    const db = await DatabaseConnection.getInstance();
    const row = await db.get(
      'SELECT id, alias, password_hash FROM players WHERE id = ?',
      id
    );
    // Map to domain entity...
  }
}
```

## Prisma Schema

The Prisma schema (`./prisma/schema.prisma`) defines the database structure and relationships. It includes models for:
- Player
- Game
- GamePlayer (junction table)
- GameState
- Tournament
- TournamentPlayer
- TournamentMatch

## Prisma Commands

```bash
# Generate Prisma client after schema changes
npx prisma generate

# Pull schema from existing database
npx prisma db pull

# View and edit database visually
npx prisma studio
```
