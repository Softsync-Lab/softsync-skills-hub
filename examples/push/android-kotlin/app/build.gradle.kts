plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    // Reads app/google-services.json (your Firebase project's Android app).
    id("com.google.gms.google-services")
}

android {
    namespace = "ai.softsync.pushexample"
    compileSdk = 36

    defaultConfig {
        // Must match the Android app in your Firebase project.
        applicationId = "ai.softsync.pushexample"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"
        // Where your small server runs. The emulator reaches your computer
        // as 10.0.2.2; a real phone needs its address on the network.
        buildConfigField("String", "PUSH_SERVER_URL", "\"${project.findProperty("pushServerUrl") ?: "http://10.0.2.2:8790"}\"")
    }

    buildFeatures { buildConfig = true }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
}

dependencies {
    implementation(platform("com.google.firebase:firebase-bom:33.7.0"))
    implementation("com.google.firebase:firebase-messaging")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-play-services:1.9.0")
}
