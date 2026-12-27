package com.boratreinar.wear

import org.junit.Assert.assertEquals
import org.junit.Test

class SavedTextTest {
    @Test
    fun `mostra as calorias arredondadas como no site`() {
        assertEquals("≈ 190", fmtKcal(186))
        assertEquals("≈ 180", fmtKcal(184))
        assertEquals("≈ 10", fmtKcal(10))
        assertEquals("< 10", fmtKcal(9))
        assertEquals("≈ 1.240", fmtKcal(1236))
        assertEquals("12 séries registradas no BoraTreinar.\n≈ 240 kcal (estimativa)", savedText(12, 238))
    }

    @Test
    fun `sem estimativa mostra só as séries`() {
        assertEquals("12 séries registradas no BoraTreinar.", savedText(12, null))
        assertEquals("1 série registrada no BoraTreinar.", savedText(1, null))
    }
}
