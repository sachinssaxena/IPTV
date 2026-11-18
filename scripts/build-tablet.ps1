# Fast Optimized Build for Android Tablets (arm64-v8a)
Write-Host "Starting Android Tablet Release Build (arm64-v8a)..." -ForegroundColor Cyan

$workspacePath = (Get-Location).Path
docker rm -f iptv-builder 2>$null

docker run --rm --name iptv-builder `
  -v "${workspacePath}:/workspace" `
  -v "iptv_gradle_home:/opt/gradle-home" `
  -e GRADLE_USER_HOME=/opt/gradle-home `
  -e CMAKE_BUILD_PARALLEL_LEVEL=8 `
  -w /workspace/android `
  reactnativecommunity/react-native-android:latest `
  sh -c "ln -s /opt/android/platforms/android-37.0 /opt/android/platforms/android-37 2>/dev/null || true; export EXPO_TV=1; chmod +x ./gradlew; ./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a --max-workers=8 --build-cache -x lint -x lintVitalRelease -x test --console=plain"

if ($LASTEXITCODE -eq 0) {
    Write-Host "Android Tablet APK build completed successfully!" -ForegroundColor Green
    New-Item -ItemType Directory -Path "release-apks" -Force | Out-Null
    Copy-Item "android/app/build/outputs/apk/release/iptv-arm64-v8a-release.apk" "release-apks/iptv-tablet-arm64-v8a-release.apk" -Force
    Get-Item "release-apks/*" | Select-Object Name, Length, LastWriteTime
} else {
    Write-Host "Tablet build failed with exit code $LASTEXITCODE" -ForegroundColor Red
}
