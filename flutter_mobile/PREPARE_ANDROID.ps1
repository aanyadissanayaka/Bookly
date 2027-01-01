# Generate platform files using YOUR installed Flutter version.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (-not (Get-Command flutter -ErrorAction SilentlyContinue)) {
    throw 'Flutter is not installed or is not on PATH. Use START_BOOKLY.bat for the laptop version.'
}
if (-not (Test-Path 'android/app/src/main/AndroidManifest.xml')) {
    flutter create --platforms=android --project-name bookly_mobile .
    if ($LASTEXITCODE -ne 0) { throw 'Flutter project generation failed.' }
}
# Internet permission in main manifest; development plaintext HTTP only in debug.
$main = 'android/app/src/main/AndroidManifest.xml'
$text = Get-Content $main -Raw
if ($text -notmatch 'android.permission.INTERNET') {
    $text = $text -replace '<application', ('<uses-permission android:name="android.permission.INTERNET" />' + [Environment]::NewLine + '    <application')
    Set-Content $main $text -Encoding UTF8
}
$debug = 'android/app/src/debug/AndroidManifest.xml'
$text = Get-Content $debug -Raw
if ($text -notmatch 'usesCleartextTraffic') {
    $text = $text -replace '</manifest>', ('    <application android:usesCleartextTraffic="true" />' + [Environment]::NewLine + '</manifest>')
    Set-Content $debug $text -Encoding UTF8
}
flutter pub get
if ($LASTEXITCODE -ne 0) { throw 'Flutter dependencies failed.' }
Write-Host 'Run: flutter run --dart-define=BOOKLY_URL=http://10.0.2.2:4173'
