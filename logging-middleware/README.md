# Logging Middleware

Reusable, framework-agnostic logging utility for the campus evaluation. It sends
structured log records to the evaluation logging service using Bearer
authentication.

> The same implementation is vendored into the frontend app at
> `notification-app-fe/src/middleware/` so the Vite build stays self-contained.
> This folder is the canonical, standalone package.

## API

```ts
Log(stack, level, packageName, message): Promise<LogResult>
```

| Argument      | Allowed values                                                        |
| ------------- | --------------------------------------------------------------------- |
| `stack`       | `backend`, `frontend`                                                  |
| `level`       | `debug`, `info`, `warn`, `error`, `fatal`                             |
| `packageName` | Frontend: `api`, `component`, `hook`, `page`, `state`, `style`        |
|               | Shared: `auth`, `config`, `middleware`, `utils`                       |
| `message`     | Non-empty string                                                      |

### Example

```ts
import { configureLogger, Log } from "logging-middleware";

configureLogger({ token: ACCESS_TOKEN });
Log("frontend", "info", "api", "Notifications fetched successfully");
```

## Endpoint

```
POST http://4.224.186.213/evaluation-service/logs
Authorization: Bearer <ACCESS_TOKEN>
Content-Type: application/json

{ "stack": "frontend", "level": "info", "package": "api", "message": "..." }
```

## Design notes

- **Never throws.** A logging failure must not break the calling feature, so all
  transport/validation errors are captured and returned via `LogResult`
  (`{ ok, logID?, error? }`). Use `getLastLogError()` for diagnostics.
- **No `console.*`.** Console usage is prohibited by the assessment; failures are
  surfaced through return values instead.
- **Boundary validation.** `stack`, `level`, and `package` are validated against
  runtime allow-lists derived from the same const tuples that produce the TS
  union types.
- **Configurable & secret-safe.** The Bearer token is injected at runtime via
  `configureLogger({ token })` — never hardcoded.
- **Bounded latency.** Requests use an `AbortController` timeout (default 5s).
