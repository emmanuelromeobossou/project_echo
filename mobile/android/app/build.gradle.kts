import java.util.Properties
import java.io.FileInputStream

plugins {
    id("com.android.application")
    id("kotlin-android")
    // The Flutter Gradle Plugin must be applied after the Android and Kotlin Gradle plugins.
    id("dev.flutter.flutter-gradle-plugin")
}

// Load android/key.properties (gitignored) so we can sign release AABs with
// the upload keystore. The file is optional — without it `assembleRelease`
// falls back to the debug keystore so local debugging keeps working, but
// `bundleRelease` will still need it before uploading to Play Console.
val keyPropertiesFile = rootProject.file("key.properties")
val keyProperties = Properties().apply {
    if (keyPropertiesFile.exists()) {
        FileInputStream(keyPropertiesFile).use { load(it) }
    }
}
val hasReleaseKey = keyPropertiesFile.exists()
        && keyProperties.getProperty("storeFile")?.isNotEmpty() == true

android {
    namespace = "io.echo.echo"
    compileSdk = 35
    ndkVersion = "27.0.12077973"

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
        isCoreLibraryDesugaringEnabled = true
    }

    kotlinOptions {
        jvmTarget = JavaVersion.VERSION_17.toString()
    }

    defaultConfig {
        applicationId = "io.echo.echo"
        // Android 10 (API 29) is the floor: below that, the OS doesn't enforce
        // background-clipboard restrictions and the foreground-service typing
        // requirements differ enough that supporting older devices isn't worth
        // the test surface for a clipboard sync app.
        minSdk = 29
        // Required for new apps on Play Console since 31 Aug 2025.
        targetSdk = 35
        versionCode = flutter.versionCode
        versionName = flutter.versionName
    }

    signingConfigs {
        create("release") {
            if (hasReleaseKey) {
                keyAlias = keyProperties.getProperty("keyAlias")
                keyPassword = keyProperties.getProperty("keyPassword")
                storeFile = file(keyProperties.getProperty("storeFile"))
                storePassword = keyProperties.getProperty("storePassword")
            }
        }
    }

    buildTypes {
        release {
            // Use the upload key when key.properties is provisioned, otherwise
            // fall back to debug so `flutter run --release` still works for
            // local validation. Play Console will reject debug-signed AABs,
            // so the actual `bundleRelease` task assumes hasReleaseKey == true.
            signingConfig = if (hasReleaseKey) {
                signingConfigs.getByName("release")
            } else {
                signingConfigs.getByName("debug")
            }
        }
    }
}

flutter {
    source = "../.."
}

dependencies {
    coreLibraryDesugaring("com.android.tools:desugar_jdk_libs:2.1.4")
}
