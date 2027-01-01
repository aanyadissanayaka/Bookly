# Optional Android Flutter companion
The new Bookly UI runs on the backend server and is displayed in a Flutter Android WebView. This is not a rewrite of each prior native Flutter screen. The original Dart code and comments are in `../original_flutter/`.

For a laptop use the browser version instead, which does not require Flutter.

1. Start Bookly backend on your PC. Android emulator access needs the server to listen on an accessible interface:
   PowerShell (in root): `$env:BOOKLY_HOST="0.0.0.0"; node backend/server.mjs`
   Keep this limited to a trusted development network. Do not expose the HTTP server to the internet.
2. In this folder, use `powershell -ExecutionPolicy Bypass -File PREPARE_ANDROID.ps1` to generate Android files from your installed SDK and apply debug network settings. It will not overwrite existing source intentionally; back up any modified platform files first.
3. Start Android emulator. `flutter run --dart-define=BOOKLY_URL=http://10.0.2.2:4173`
4. The mobile app loads the same Bookly UI. Printing, CSV downloads and pop-ups are intended for the desktop browser; Android WebView behavior may differ.
5. For a real device use the computer's LAN IP and ensure both are on a trusted Wi-Fi network. HTTP is permitted only for debug builds. Production requires HTTPS and proper deployment security.

The Flutter SDK and Android emulator were unavailable in the build environment. This companion source has not been compiled or tested on Android.
