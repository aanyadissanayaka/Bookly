# Bookly upgrade — protect your current library

## Before running the new release
1. Return to the currently running Bookly terminal and press Ctrl+C (confirm if prompted). Close it. Do not delete any old project folder.
2. Extract the new ZIP into a **different folder**, named Bookly (do not overwrite an existing folder).
3. Find the current Bookly folder (the one you have been using most recently). Copy its entire data folder to a safe separate location as a backup.
4. Copy that same complete data folder into the newly extracted Bookly folder. Verify that Bookly/data/bookly.sqlite exists. If any -wal or -shm companion files remain after shutdown, copy them as part of the folder too.
5. Double-click START_BOOKLY_CHROME.bat; Chrome will open if installed in a standard location. If it doesn't, open your usual Chrome profile and visit http://127.0.0.1:4173/dashboard. Keep the terminal open.
6. Use your existing account if a login prompt appears (a browser session can expire). Never create a different account to recover existing books.
7. Verify your existing books, journal, photos, avatar, community posts, goals, companion, garden and settings. Retain the old folder and backup until verified.

## Safety
The ZIP contains no personal SQLite database. Startup adds new schema tables and columns in a transaction; existing IDs and records are not replaced. Migration and integrity checks were automated against test databases, not your personal data.
If something looks wrong, stop the updated server immediately. Keep your backup untouched and restart your old folder. Do not overwrite the original database with an empty or newer database.

## Sinhala quick instructions
1. පරණ Bookly CMD window එක තුළ Ctrl+C ඔබලා server එක නවත්වන්න.
2. අලුත් ZIP එක වෙනම Bookly folder එකකට extract කරන්න.
3. දැනට පාවිච්චි කරන Bookly project එකේ data folder එක මුළුමනින්ම වෙනත් ආරක්ෂිත තැනකට copy කර backup එකක් තියාගන්න.
4. එම data folder එක අලුත් folder එකට copy කරන්න. data/bookly.sqlite තියෙනවාද බලන්න.
5. START_BOOKLY_CHROME.bat double-click කරන්න. නැත්නම් Chrome එකෙන් http://127.0.0.1:4173/dashboard open කරන්න.
6. Data හරිද බලනකම් පරණ folder එක සහ backup එක මකන්න එපා.
