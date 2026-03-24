# Contributing to CausaHub

Thank you for your interest in contributing! CausaHub is open to contributions of all kinds — bug fixes, features, documentation, translations, and design improvements.

## Getting Started

1. **Fork** the repository and clone your fork
2. **Set up** the local environment following the [README](README.md#getting-started)
3. **Create a branch** from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   # or
   git checkout -b fix/issue-description
   ```

## Commit Convention

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```
feat: add volunteer hours tracking module
fix: correct donor totalDonated calculation on donation delete
docs: update API reference for /donations/summary
refactor: extract org membership check into shared guard
test: add unit tests for AuthService.refresh
```

## Pull Request Checklist

- [ ] Code compiles with no TypeScript errors (`npm run type-check`)
- [ ] Backend builds successfully (`nest build`)
- [ ] Existing tests pass
- [ ] New features include at least one test
- [ ] DTOs use class-validator decorators
- [ ] New endpoints are documented in Swagger (`@ApiOperation`, `@ApiTags`)
- [ ] Sensitive data is never logged

## Project Structure

```
apps/
  web/         → Next.js 14 (App Router)
  api/         → NestJS REST API
  ai-service/  → FastAPI AI layer
packages/
  shared-types/ → TypeScript interfaces shared across apps
```

## Code Style

- **TypeScript**: strict mode, no `any` unless truly necessary
- **Python**: follow PEP 8, use type hints everywhere
- **Naming**: `camelCase` for TS, `snake_case` for Python, `kebab-case` for file names

## Reporting Issues

Open a GitHub Issue with:
- A clear title
- Steps to reproduce
- Expected vs. actual behavior
- Environment (OS, Node version, Docker version)

## License

By contributing, you agree that your contributions will be licensed under the [MIT License](LICENSE).
