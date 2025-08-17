// // usecases/Authenticate.ts

// import { AuthToken } from '../domain/entities/AuthToken';
// import { RouteRule } from '../domain/entities/RouteRule';

// export class AuthenticateUseCase {
//   execute(token: AuthToken, rule: RouteRule): boolean {
//     if (!rule.auth.required || rule.auth.type === 'none') return true;
//     if (!token || !token.isValid()) return false;
//     // ここでJWTやAPIキーの検証ロジックをdriver層へ委譲
//     return true;
//   }
// }