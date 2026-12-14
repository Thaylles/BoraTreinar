plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose")
}

android {
    namespace = "com.boratreinar.wear"
    compileSdk = 35

    defaultConfig {
        // Mesmo pacote e mesma chave do app do celular (exigência para os dois conversarem e para a Play Store).
        applicationId = "com.boratreinar.app"
        minSdk = 30
        targetSdk = 35
        versionCode = (System.getenv("WEAR_VERSION_CODE") ?: "1").toInt()
        versionName = System.getenv("WEAR_VERSION_NAME") ?: "1.0.0"
        buildConfigField("String", "API_URL", "\"https://bora-treinar-gamma.vercel.app\"")
        buildConfigField("String", "SUPABASE_URL", "\"https://ktuxnblexodzvyhttnqp.supabase.co\"")
        // Chave pública (anon), a mesma que o site e o app entregam: o acesso é protegido pelo RLS.
        buildConfigField("String", "SUPABASE_ANON_KEY", "\"eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt0dXhuYmxleG9kenZ5aHR0bnFwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTE2Mjc5NDMsImV4cCI6MjEwNzIwMzk0M30.619ZPN4gxAZWm65E9A7HlrhLWRytvBXUIO0c4rOkwpQ\"")
    }

    signingConfigs {
        // A chave fica fora do repositório (segredos do GitHub Actions), como no app do celular.
        create("bt") {
            val ks = System.getenv("BT_KEYSTORE")
            if (ks != null) {
                storeFile = file(ks)
                storePassword = System.getenv("BT_KEYSTORE_PASSWORD")
                keyAlias = System.getenv("BT_KEY_ALIAS") ?: "boratreinar"
                keyPassword = System.getenv("BT_KEY_PASSWORD") ?: System.getenv("BT_KEYSTORE_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            isMinifyEnabled = false
            signingConfig = if (System.getenv("BT_KEYSTORE") != null) signingConfigs.getByName("bt") else signingConfigs.getByName("debug")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions { jvmTarget = "17" }
    // Telas renderizadas no computador (Robolectric + Roborazzi) no tamanho do relógio: ./gradlew :app:testDebugUnitTest
    testOptions {
        unitTests.isIncludeAndroidResources = true
        unitTests.all { it.systemProperty("roborazzi.test.record", "true") }
    }
    buildFeatures {
        compose = true
        buildConfig = true
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.13.1")
    implementation("androidx.activity:activity-compose:1.9.3")
    implementation(platform("androidx.compose:compose-bom:2024.12.01"))
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.foundation:foundation")
    implementation("androidx.wear.compose:compose-material:1.4.1")
    implementation("androidx.wear.compose:compose-foundation:1.4.1")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.8.1")

    testImplementation("junit:junit:4.13.2")
    testImplementation("org.robolectric:robolectric:4.14.1")
    testImplementation("io.github.takahirom.roborazzi:roborazzi:1.39.0")
    testImplementation("io.github.takahirom.roborazzi:roborazzi-compose:1.39.0")
    testImplementation("androidx.compose.ui:ui-test-junit4")
    debugImplementation("androidx.compose.ui:ui-test-manifest")
}
