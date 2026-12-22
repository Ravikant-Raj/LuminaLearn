# LuminaLearn Testing Strategy

## Overview
This document outlines the comprehensive testing strategy for LuminaLearn, covering unit tests, integration tests, E2E tests, and QA procedures. The goal is to ensure reliable, maintainable code with high coverage and minimal defects in production.

## Testing Pyramid

### Distribution
- **Unit Tests (70%)**: Fast, isolated tests for individual functions and utilities
- **Integration Tests (20%)**: Tests that verify interactions between modules and services
- **E2E Tests (10%)**: Critical user journeys and feature flows

### Coverage Targets
- **Unit Tests**: 80% code coverage
- **Integration Tests**: 70% API/database integration coverage
- **E2E Tests**: 100% critical user paths
- **Overall**: Maintain minimum 75% code coverage

## Test Categories

### 1. Unit Tests (70%)

#### Location: `tests/lib/**/*.test.ts`, `tests/utils/**/*.test.ts`

**Core Library Tests:**
- `lib/utils/index.ts` - Utility functions (cn, extractYouTubeId, buildTopicTree, etc.)
- `lib/validators/schemas.ts` - Zod validation schemas
- `lib/api/auth.ts` - Authentication helpers (requireAuth, parseBody)
- `lib/supabase/client.ts` - Supabase client initialization

**Component Tests:**
- UI components in isolation
- Component logic and state management
- Props validation
- Event handling

**Test Characteristics:**
- No external API calls (mocked)
- No database access (mocked)
- Fast execution (< 1 second per test)
- Deterministic (no flakiness)
- Clear failure messages

**Acceptance Criteria:**
- Each function has at least one happy path test
- Each branch/condition is tested
- Edge cases and error scenarios covered
- Input validation tested
- Output format verified

### 2. Integration Tests (20%)

#### Location: `tests/integration/**/*.test.ts`

**API Route Tests:**
- POST/GET /api/subjects
- POST/GET /api/notes
- POST/GET /api/drawings
- POST/GET /api/resources
- PUT/DELETE operations

**Database Integration Tests:**
- Supabase query execution
- RLS (Row Level Security) validation
- Transaction handling
- Error handling

**Authentication Flow Tests:**
- User signup
- User login
- Password reset
- Token refresh
- Session management

**File Upload Tests:**
- File upload to Supabase Storage
- File retrieval
- File deletion
- Error handling for large files

**Test Characteristics:**
- Use test database or mocked Supabase
- Test actual service interactions
- Verify data persistence
- Check response formats
- Validate error responses

**Acceptance Criteria:**
- All API endpoints return correct status codes
- Request validation works
- Authentication middleware functions
- Database operations succeed/fail appropriately
- Errors are handled gracefully

### 3. E2E Tests (10%)

#### Location: `cypress/e2e/**/*.cy.ts`

**Critical User Flows:**

1. **Authentication Flow**
   - Sign up new account
   - Login with credentials
   - Logout
   - Forgot password flow

2. **Learning Flow**
   - Create subject
   - Create topic hierarchy
   - Navigate learning workspace
   - Track progress

3. **Note Taking Flow**
   - Create note
   - Edit note content
   - Add formatting
   - Save note
   - Retrieve note

4. **Drawing Flow**
   - Create new drawing
   - Draw elements
   - Save drawing
   - Retrieve drawing
   - Edit existing drawing

5. **Resource Management**
   - Add URL resource
   - Upload file resource
   - Add YouTube video
   - Retrieve resources

6. **Search & Collaboration**
   - Search notes across subjects
   - Search drawings
   - Share note with user
   - View shared note

7. **Mobile Flows**
   - Responsive design verification
   - Touch interactions
   - Mobile navigation
   - Offline functionality

**Test Characteristics:**
- Real browser execution
- Real application UI
- Real API calls (or mocked API)
- User-centric scenarios
- Full workflow validation

**Acceptance Criteria:**
- User can complete full workflows
- UI renders correctly
- Navigation works
- Data persists across sessions
- Error messages are clear

## Test Data & Fixtures

### Mock Data Strategy
- **Users**: Create fixtures for different user roles/states
- **Subjects**: Standard test subjects (Math, Science, History)
- **Topics**: Hierarchical topic structures
- **Notes**: Various content types and lengths
- **Drawings**: Sample Excalidraw scenes

### Fixtures Location: `tests/fixtures/`

```
tests/fixtures/
├── users.ts         # User fixtures
├── subjects.ts      # Subject data
├── topics.ts        # Topic hierarchies
├── notes.ts         # Note content examples
└── drawings.ts      # Drawing scenes
```

### Database Seeding
- Use Supabase seed scripts for integration tests
- Reset database state between test runs
- Use transactions to ensure test isolation

## Mock Data Strategy

### Supabase Mocking
```typescript
jest.mock('@supabase/ssr', () => ({
  createBrowserClient: jest.fn(() => ({
    auth: { getUser: jest.fn() },
    from: jest.fn(),
  })),
}))
```

### API Response Mocking
- Mock fetch for API calls
- Use MSW (Mock Service Worker) for realistic API mocking
- Provide fixtures for common responses

### Authentication Mocking
- Mock next-auth/supabase auth
- Provide authenticated and unauthenticated states
- Support different user roles

## Coverage Requirements

### Code Coverage by Module

| Module | Line | Branch | Function | Statement |
|--------|------|--------|----------|-----------|
| lib/utils | 85% | 80% | 85% | 85% |
| lib/validators | 90% | 85% | 90% | 90% |
| lib/api/auth | 90% | 85% | 90% | 90% |
| lib/supabase | 85% | 80% | 85% | 85% |
| components/ui | 80% | 75% | 80% | 80% |
| app/api | 80% | 75% | 80% | 80% |

### Coverage Metrics
- Run `npm run test:coverage` to generate reports
- Coverage reports available in `coverage/`
- Minimum 75% overall coverage enforced
- Fail CI if coverage drops

## Running Tests

### Unit Tests
```bash
npm run test                 # Run all tests
npm run test:watch         # Watch mode
npm run test:coverage      # With coverage report
npm run test:unit          # Only unit tests
```

### Integration Tests
```bash
npm run test:integration   # Only integration tests
```

### E2E Tests
```bash
npm run e2e                # Interactive mode (Cypress UI)
npm run e2e:headless       # Headless mode (CI)
```

### All Tests
```bash
npm run test && npm run test:integration && npm run e2e:headless
```

## CI/CD Integration

### GitHub Actions Workflow
Tests run automatically on:
- Pull requests
- Commits to main/develop
- Manual trigger

### Pipeline Stages
1. **Lint**: Code style checking (5 min)
2. **Type Check**: TypeScript compilation (10 min)
3. **Unit Tests**: Jest unit tests (15 min)
4. **Integration Tests**: API & database tests (20 min)
5. **E2E Tests**: Cypress tests (25 min)
6. **Coverage Check**: Enforce coverage thresholds (5 min)

### Failure Handling
- Fail PR if any test fails
- Fail PR if coverage drops
- Require passing tests before merge
- Block deployment if tests fail

## Test Maintenance

### Flaky Tests
- Monitor for flaky tests in CI
- Increase timeouts if needed
- Use `jest.retryTimes()` for unstable tests
- Review and fix root cause

### Test Updates
- Update tests when features change
- Keep test data in sync with schema
- Update mocks when APIs change
- Document test purpose and expectations

### Test Reviews
- Code review includes test review
- Ensure tests match acceptance criteria
- Check for edge cases
- Verify mock data is realistic

## Performance Benchmarks

### Test Execution Times
- **Unit Tests**: < 30 seconds
- **Integration Tests**: < 60 seconds
- **E2E Tests**: < 300 seconds
- **Total**: < 400 seconds

### Optimization Strategies
- Run tests in parallel
- Use test sharding in CI
- Cache dependencies
- Optimize database queries

## Documentation & Examples

### Test Writing Guide
See `TESTING.md` for comprehensive guide on:
- Writing unit tests
- Writing integration tests
- Writing E2E tests
- Mocking strategies
- Best practices

### Example Tests
- `tests/lib/utils.test.ts` - Utility function testing
- `tests/lib/validators.test.ts` - Schema validation testing
- `tests/lib/auth.test.ts` - Authentication helper testing
- `tests/integration/api.test.ts` - API route testing

## Accessibility Testing

### Manual Testing
- Test keyboard navigation
- Verify screen reader support
- Check color contrast
- Test focus management

### Automated Testing
- Use jest-axe for accessibility checks
- Verify ARIA attributes
- Check form labels
- Verify semantic HTML

## Security Testing

### Authentication Tests
- Test auth guards
- Verify token handling
- Test session timeout
- Verify CORS headers

### Input Validation Tests
- SQL injection prevention
- XSS prevention
- CSRF protection
- File upload validation

### RLS Testing
- Verify row-level security
- Test user data isolation
- Verify permission checks

## Reporting & Metrics

### Coverage Reports
- Generated in `coverage/` directory
- Coverage badges in README
- Trend tracking over time
- Module-by-module breakdown

### Test Metrics
- Test count by category
- Execution time trends
- Flaky test tracking
- Pass/fail rates

### Dashboards
- GitHub Actions workflow status
- Coverage trends
- Test performance trends
- Bug metrics

## Troubleshooting

### Common Issues

**Tests timing out:**
- Increase Jest timeout: `jest.setTimeout(10000)`
- Check for unresolved promises
- Verify mock setup

**Mock not working:**
- Check mock is defined before import
- Verify mock path matches actual path
- Clear jest cache: `jest --clearCache`

**Flaky tests:**
- Add explicit waits
- Avoid hardcoded delays
- Use proper async/await
- Fix race conditions

**Coverage gaps:**
- Use `npm run test:coverage` to find uncovered lines
- Write tests for critical paths first
- Review coverage reports
- Prioritize high-risk areas

## Future Enhancements

- [ ] Visual regression testing
- [ ] Performance testing & benchmarks
- [ ] Load testing for API
- [ ] Security scanning integration
- [ ] Contract testing for APIs
- [ ] Chaos engineering tests
