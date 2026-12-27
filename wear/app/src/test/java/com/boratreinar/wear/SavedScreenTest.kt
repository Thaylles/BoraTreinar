package com.boratreinar.wear

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.test.junit4.createComposeRule
import androidx.compose.ui.test.onRoot
import androidx.wear.compose.material.Colors
import androidx.wear.compose.material.MaterialTheme
import com.github.takahirom.roborazzi.captureRoboImage
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** Fotografa a tela "Treino salvo!" com e sem calorias (imagens em app/build/telas/). */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
abstract class SavedScreenBase(private val tag: String) {
    @get:Rule val rule = createComposeRule()

    private fun shot(name: String, kcal: Int?) {
        rule.setContent {
            MaterialTheme(colors = Colors(primary = Color(0xFF009C3B), onPrimary = Color.White)) {
                Box(Modifier.background(Color.Black)) { MessageScreen("Treino salvo!", savedText(12, kcal), ok = true) {} }
            }
        }
        rule.waitForIdle()
        rule.onRoot().captureRoboImage("build/telas/$tag-$name.png")
    }

    @Test fun semCalorias() = shot("8-salvo-sem-calorias", null)
    @Test fun comCalorias() = shot("9-salvo-com-calorias", 238)
}

@Config(sdk = [34], qualifiers = "w198dp-h198dp-small-notlong-round-watch-xhdpi-keyshidden-nonav")
class SavedScreen40mmTest : SavedScreenBase("40mm")

@Config(sdk = [34], qualifiers = "w225dp-h225dp-small-notlong-round-watch-xhdpi-keyshidden-nonav")
class SavedScreen44mmTest : SavedScreenBase("44mm")
