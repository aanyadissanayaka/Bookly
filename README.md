
# Bookly — Your Reading Space

Bookly is a full-stack reading management and study companion application designed to help readers organize their books, track reading progress, maintain journals, manage study goals, and connect with other readers.

## Live Application

[Visit Bookly](https://bookly-two-henna.vercel.app/)

## Features

- Personal book library with search, filters, favorites and reading status
- Reading timer, progress tracking, reading streaks and goals
- Reading journal with notes, reviews, quotes and images
- PDF reader with bookmarks
- Calendar, study planner and focus timer
- Book collection, wishlist and lending management
- Reading analytics and downloadable CSV/PDF reports
- Community posts, reactions, comments and notifications
- Customizable animated reading companions
- Relaxation games, breathing exercises and multiple color themes
- Account management, data backup and restoration
- Responsive desktop and mobile interfaces

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | HTML5, CSS3, JavaScript |
| Backend | Node.js, REST API |
| Local Database | SQLite |
| Cloud Database | PostgreSQL, Supabase |
| Hosting | Vercel |
| Browser Automation | Playwright |
| Version Control | Git, GitHub |

## Software Testing

| Test Suite | Passed | Failed |
| --- | ---: | ---: |
| Local automated regression tests | 146 | 0 |
| Playwright browser tests | 22 | 0 |
| Cloud SQL conversion tests | 5 | 0 |
| Total | 173 | 0 |

Testing covers functional validation, authentication, API behavior, database operations, UI interactions, responsive layouts, file handling and regression scenarios.

Production smoke testing also verified account registration, reading progress, data persistence, basic account isolation, notifications and personal data restoration.

The complete regression suite was executed locally, not against the production PostgreSQL environment.

## Testing Documentation

- [Test Plan](docs/testing/Test_Plan.pdf)
- [Manual Test Cases](docs/testing/Test_Cases.xlsx)
- [Automation Test Cases](docs/testing/Automation_Test_Cases.xlsx)
- [Defect Report](docs/testing/Defect_Report.xlsx)
- [Automation Test Report](docs/testing/Automation_Test_Report.pdf)
- [Test Summary Report](docs/testing/Test_Summary_Report.pdf)

## Run Locally

Requires Node.js 22.13 or later.

1. Clone this repository.
2. Open the project directory.
3. Run `START_BOOKLY.bat` on Windows.

Open http://127.0.0.1:4173 in your browser.

## Running Tests

- Local automation: `npm test`
- Browser automation: `RUN_BROWSER_TESTS.bat`
- Cloud SQL tests: `node --test cloud/tests/sql.test.mjs`

Tests use isolated databases rather than personal account data.

## Project Structure

- `public/` — Frontend, UI components and assets
- `backend/` — Local API and SQLite database
- `cloud/` — PostgreSQL backend and cloud integration
- `api/` — Vercel serverless entry point
- `tests/` — Automated test suites
- `docs/` — Technical and testing documentation
- `flutter_mobile/` — Optional Flutter mobile source

## Cloud Deployment

The online application uses Vercel and Supabase PostgreSQL. Database credentials are configured through private environment variables and excluded from version control.

The cloud edition has smaller attachment and backup limits than the local edition. Full security auditing and cloud regression testing remain future improvements.

## Project Evolution

Bookly evolved from a Flutter reading application into a full-stack web application with local and cloud database support.

The original Flutter release is preserved under the `v1.0-flutter` Git tag.

## Author

Aanya Dissanayaka
