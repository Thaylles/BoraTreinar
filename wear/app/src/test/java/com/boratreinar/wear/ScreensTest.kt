package com.boratreinar.wear

import androidx.compose.ui.test.junit4.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.test.core.app.ApplicationProvider
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/**
 * Fotografa as telas do treino no tamanho do Galaxy Watch4 (40 mm = 198 dp; 44 mm = 225 dp).
 * As imagens saem em app/build/telas/ (não vão para o repositório).
 */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
abstract class ScreensBase(private val tag: String) {
    @get:Rule val rule = createAndroidComposeRule<MainActivity>()

    companion object {
        fun ex(id: String, name: String, load: Double, reps: Int, sets: Int, options: List<WExercise> = emptyList(), personal: Boolean = false) =
            WExercise(id, name, false, 2.5, 60, "8–12", null, List(sets) { WSet(load, reps) }, options, personal)

        fun seed() {
            val store = Store(ApplicationProvider.getApplicationContext())
            store.refreshToken = "x"
            store.name = "Thaylles Leal"
            val opts = listOf(ex("e9", "Supino reto na máquina articulada", 50.0, 10, 4), ex("e8", "Crucifixo na polia", 15.0, 12, 4))
            var w = Workout.start(
                "p1",
                "Treino A · Peito e tríceps",
                listOf(
                    ex("e1", "Supino reto com barra", 62.5, 10, 4, opts),
                    ex("e2", "Supino inclinado com halteres", 22.0, 10, 3),
                    ex("e3", "Tríceps na polia com corda", 25.0, 12, 3),
                ),
            )
            w = w.updateSet { it.copy(done = true) }.moveTo(0 to 1)
            store.workout = w
        }
    }

    private fun shot(name: String) = rule.onRoot().captureRoboImage("build/telas/$tag-$name.png")

    @Test
    fun telas() {
        rule.waitForIdle()
        shot("1-serie")
        rule.onNodeWithContentDescription("Trocar exercício").performClick()
        rule.waitForIdle()
        shot("2-trocar")
        rule.activityRule.scenario.onActivity { it.onBackPressedDispatcher.onBackPressed() }
        rule.waitForIdle()
        rule.onNodeWithContentDescription("Pular").performClick()
        rule.waitForIdle()
        shot("3-pular")
        rule.activityRule.scenario.onActivity { it.onBackPressedDispatcher.onBackPressed() }
        rule.waitForIdle()
        rule.mainClock.autoAdvance = false
        rule.onNodeWithContentDescription("Série feita").performClick()
        rule.mainClock.advanceTimeBy(160)
        shot("4-serie-feita")
        rule.mainClock.autoAdvance = true
        rule.waitForIdle()
        shot("5-descanso")
        rule.onNodeWithContentDescription("Pular descanso").performClick()
        rule.waitForIdle()
        rule.onNodeWithContentDescription("Mais opções").performClick()
        rule.waitForIdle()
        shot("6-menu")
        rule.activityRule.scenario.onActivity { it.onBackPressedDispatcher.onBackPressed() }
        rule.waitForIdle()
        rule.onNodeWithContentDescription("Pular").performClick()
        rule.waitForIdle()
        rule.onNodeWithText("Pular exercício").performClick()
        rule.waitForIdle()
        shot("7-proximo")
    }
}

@Config(sdk = [34], qualifiers = "w198dp-h198dp-small-notlong-round-watch-xhdpi-keyshidden-nonav")
class Screens40mmTest : ScreensBase("40mm") {
    init { seed() }
}

@Config(sdk = [34], qualifiers = "w225dp-h225dp-small-notlong-round-watch-xhdpi-keyshidden-nonav")
class Screens44mmTest : ScreensBase("44mm") {
    init { seed() }
}
