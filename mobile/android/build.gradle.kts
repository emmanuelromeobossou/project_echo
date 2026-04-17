allprojects {
    repositories {
        google()
        mavenCentral()
    }
}

val newBuildDir: Directory = rootProject.layout.buildDirectory.dir("../../build").get()
rootProject.layout.buildDirectory.value(newBuildDir)

subprojects {
    val newSubprojectBuildDir: Directory = newBuildDir.dir(project.name)
    project.layout.buildDirectory.value(newSubprojectBuildDir)

    // Align Kotlin jvmTarget to whatever Java level each plugin declares.
    // Plugins are internally consistent (Java 1.8 + Kotlin 1.8 or Java 17 +
    // Kotlin 17), but AGP fails when a plugin mixes them. We piggy-back on the
    // plugin's AGP extension to read the sourceCompatibility they picked and
    // mirror it on their Kotlin compile tasks.
    plugins.withId("com.android.library") {
        afterEvaluate {
            val ext = extensions.getByType<com.android.build.gradle.LibraryExtension>()
            val target = ext.compileOptions.sourceCompatibility.toString()  // "1.8", "11", "17"...
            tasks.withType<org.jetbrains.kotlin.gradle.tasks.KotlinCompile>().configureEach {
                kotlinOptions { jvmTarget = target }
            }
        }
    }
}

subprojects {
    project.evaluationDependsOn(":app")
}

tasks.register<Delete>("clean") {
    delete(rootProject.layout.buildDirectory)
}
