# Bookly

A personal reading, journaling and study management application designed to make reading, learning and daily productivity more enjoyable.

## Features

- Personal book library and reading progress tracking
- PDF uploads, built-in reader and bookmarks
- Reading sessions, timers and daily goals
- Reading journal with photos, emojis and stickers
- Study planner, focus timer and calendar
- Book collection and lending management
- Reading analytics and downloadable reports
- Community posts, reactions, comments and notifications
- Customizable animated reading companions
- Companion interactions, sound effects and relaxation games
- Lavender, Sage, Peach and Dark themes
- Profile customization and avatar selection
- Responsive layouts and accessible navigation
- Local database backup and recovery options

## Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | HTML, CSS, JavaScript |
| Backend | Node.js |
| Database | SQLite |
| API | REST API |
| PDF Reader | PDF.js |
| Mobile Wrapper | Flutter, Dart |
| Browser Automation | Playwright |
| Testing | Node.js Test Runner |
| Version Control | Git, GitHub |

## Getting Started

### Requirements

- Node.js 22.13 or newer
- Google Chrome or Microsoft Edge

### Run the Application

Clone the repository:

    git clone https://github.com/aanyadissanayaka/Bookly.git

Open the project directory:

    cd Bookly

Start the application:

    node backend/server.mjs

Alternatively, Windows users can run START_BOOKLY.bat.

Open the application at:

http://127.0.0.1:4173

Create an account to begin using Bookly.

## Software Testing

Testing includes functional, API, database, integration, security, regression, UI and end-to-end browser scenarios.

### Recorded Automation Results

| Test Suite | Executed | Passed | Failed |
| --- | ---: | ---: | ---: |
| Node.js | 146 | 146 | 0 |
| Playwright | 22 | 22 | 0 |
| Total | 168 | 168 | 0 |

Recorded automated test pass rate: 100%.

### Run Tests

On Windows:

- RUN_TESTS.bat
- RUN_BROWSER_TESTS.bat

### Testing Documentation

- [Test Plan](docs/testing/Test_Plan.pdf)
- [Manual Test Cases](docs/testing/Test_Cases.xlsx)
- [Defect Report](docs/testing/Defect_Report.xlsx)
- [Automation Test Cases](docs/testing/Automation_Test_Cases.xlsx)
- [Automation Test Report](docs/testing/Automation_Test_Report.pdf)
- [Test Summary Report](docs/testing/Test_Summary_Report.pdf)

The manual test workbook includes 43 designed scenarios.
Manual execution results are recorded separately from automated results.

## Project Structure

    Bookly/
    ├── backend/
    ├── public/
    ├── flutter_mobile/
    ├── tests/
    ├── docs/
    │   └── testing/
    ├── package.json
    └── README.md

## Data Privacy

Bookly stores user data locally using SQLite.
Personal databases, uploaded files, credentials and backups are excluded from version control.

## Project Scope

Bookly is designed for local use. Community features operate between users on the same server.

The optional Flutter wrapper has not been independently verified on Android. Production deployment and full cross-browser certification are outside the current testing scope.

## Version History

The original Flutter implementation is preserved under the v1.0-flutter Git tag.

## Developer

Aanya Dissanayaka