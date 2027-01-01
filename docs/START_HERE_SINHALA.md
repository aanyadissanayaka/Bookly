# Bookly — Laptop එකේ run කරන විදිය

## කලින් Bookly එකේ account/data ආරක්ෂා කරගන්න (වැදගත්)
1. කලින් Bookly run වෙන black terminal එක Ctrl+C press කරලා හෝ close කරලා නවත්වන්න.
2. කලින් Bookly folder එකේ `data` folder එක තියෙනවා නම්, මුළු folder එකම copy කරලා වෙනම Backup folder එකක තියාගන්න.
3. අලුත් ZIP එක Extract All කරන්න. `Bookly` folder එක open කරන්න.
4. කලින් account එක භාවිතා කරන්න ඕන නම්, අලුත් project එකේ `data` folder එකක් තාම නැති විට පරණ `data` folder එක copy කරන්න. කලින් project එක හෝ backup එක delete කරන්න එපා.
5. Chrome වලින් run කරන්න `START_BOOKLY_CHROME.bat` double click කරන්න. Browser එක open වෙයි; නැත්නම් http://127.0.0.1:4173 type කරන්න.
6. Chrome session එක තවම valid නම් dashboard එක open වෙයි. Login page එක ආවොත් පරණ database එක copy කළා නම් පරණ email/password එකෙන් Sign in කරන්න. Fresh install එකක් නම් Create account කරන්න.
7. වැඩ කරන අතර terminal එක open තබන්න. Stop කරන්න Ctrl+C හෝ close කරන්න.

Node v26.13.0 තිබෙන නිසා නැවත install කරන්න අවශ්‍ය නැහැ. MySQL, Flutter, npm install අවශ්‍ය නැහැ.

## Testing
`RUN_TESTS.bat` double-click කරන්න. Isolated test database භාවිතා කරන නිසා personal data වෙනස් වෙන්නේ නැහැ. 
Real browser tests සඳහා Microsoft Edge සහ පළමු වතාවට internet අවශ්‍යයි: `RUN_BROWSER_TESTS.bat`. HTML report එක generated වෙන්නේ tests/browser/playwright-report/index.html.
API, security, migration සහ UI event/markup tests 137ක් pass. Browser engine එක නැති නිසා actual browser suite මෙහි build environment එකේ run කළ නොහැකි වුණා. Automated test results බලන්න docs/AUTOMATION_RESULTS.txt.

## PDF සහ profile
Library → Add book → Digital attachments → PDF attach කරන්න (20 MB). Book card එකේ Open PDF → Previous/Next, page jump, Zoom, Save bookmark. Journal සහ book cover වල PNG/JPEG/WebP photos attach කරන්න (3 MB).
Settings → Change photo / avatar → නවයෙන් කැමති avatar එක තෝරන්න හෝ photo upload/drag-and-drop කර zoom, rotate සහ drag කරලා crop කරන්න. Settings → Appearance → theme එක select කරන්න.
Settings → Complete account backup → JSON backup. Fresh/empty account එකකට Restore backup. Complete database backup සඳහා server stop කර data folder copy කරන්න.

## Error සහ troubleshooting
- Port 4173 is already in use: පරණ Bookly server එක stop කරන්න.
- Browser connection refused: terminal එක open ද සහ Bookly ready message එක තියෙනවාද බලන්න.
- Discover: අන්තර්ජාලයට සම්බන්ධ වෙන්න; service unavailable වුණොත් manually add කරන්න.
- Login: පරණ data folder copy නොකළොත් අලුත් account එකක් create කරන්න ඕන. Database එක delete කරන්න එපා.
- Password reset email/online account sync මේ local version එකේ නැහැ.
- Browser එකේ පරණ UI පෙනෙනවා නම් Ctrl+F5 කරන්න. Port එකෙන් run වෙන්නේ අලුත් folder එකේ server එක ද බලන්න.

## අලුත් Reading Companion සහ Notifications
- Home → Customize: character, name, personality, accessory, messages සහ animation තෝරන්න. කුඩා animation එක අවශ්‍ය නැති නම් off කරන්න.
- Goals → My reading garden: reading sessions, books finished සහ journal entries වැනි milestones අනුව decorations ලැබේ. Move arrows හරහා arrange කරන්න. Save garden image මගින් PNG download කරන්න.
- Bell icon එකේ unread count එක පෙන්වයි. අනිත් reader කෙනෙක් reaction, comment, reply, follow කරන විට හෝ ඔබ follow කරන reader කෙනෙක් post එකක් දාද්දී notification ලැබෙයි. ඔබේම post/reaction/comment සඳහා self notification නැහැ.
- Reading reminders, study task due dates, book loans සහ achievements ද bell එකේ පෙන්වයි. Settings → Notification preferences හරහා category තෝරන්න. Bookly open වෙලා තියෙන විට තත්පර 15කට ආසන්න කාලයකට වරක් updates check කරනවා.
