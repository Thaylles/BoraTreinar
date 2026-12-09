package com.boratreinar.wear

import org.json.JSONArray
import org.json.JSONObject
import java.time.Instant
import java.util.UUID

/** Uma série: `done` = null (a fazer), true (feita) ou false (pulada). No cardio, `reps` são minutos. */
data class WSet(val load: Double, val reps: Int, val done: Boolean? = null)

data class WExercise(
    val equipmentId: String,
    val name: String,
    val cardio: Boolean,
    val step: Double,
    val rest: Int,
    val target: String?,
    val notes: String?,
    val sets: List<WSet>,
) {
    companion object
}

data class WPlan(val id: String, val name: String, val exercises: Int, val suggested: Boolean)

/**
 * Treino em andamento no relógio. Fica salvo no aparelho a cada toque
 * (sair do app, tela apagar ou reiniciar não perde o progresso).
 */
data class Workout(
    val clientId: String,
    val planId: String,
    val planName: String,
    val startedAt: String,
    val exercises: List<WExercise>,
    val exIdx: Int = 0,
    val setIdx: Int = 0,
    /** Fim do descanso em andamento (epoch ms), ou 0. */
    val restEndsAt: Long = 0,
) {
    val current: WExercise get() = exercises[exIdx]
    val currentSet: WSet get() = current.sets[setIdx]
    val doneSets: Int get() = exercises.sumOf { e -> e.sets.count { it.done == true } }
    val totalSets: Int get() = exercises.sumOf { it.sets.size }

    fun updateSet(f: (WSet) -> WSet): Workout {
        val ex = current
        val sets = ex.sets.mapIndexed { i, s -> if (i == setIdx) f(s) else s }
        return copy(exercises = exercises.mapIndexed { i, e -> if (i == exIdx) ex.copy(sets = sets) else e })
    }

    /** Próxima série a fazer (a partir da atual, depois do começo), ou null se não sobrou nenhuma. */
    fun nextPending(): Pair<Int, Int>? {
        val flat = exercises.flatMapIndexed { ei, e -> e.sets.indices.map { si -> ei to si } }
        val start = flat.indexOf(exIdx to setIdx).coerceAtLeast(0)
        val ordered = flat.drop(start) + flat.take(start)
        return ordered.firstOrNull { (ei, si) -> exercises[ei].sets[si].done == null }
    }

    fun moveTo(pos: Pair<Int, Int>?) = if (pos == null) this else copy(exIdx = pos.first, setIdx = pos.second)

    fun toJson(): JSONObject = JSONObject()
        .put("clientId", clientId).put("planId", planId).put("planName", planName).put("startedAt", startedAt)
        .put("exIdx", exIdx).put("setIdx", setIdx).put("restEndsAt", restEndsAt)
        .put("exercises", JSONArray(exercises.map { it.toJson() }))

    /** O que vai para o servidor (POST /api/relogio/treino). */
    fun toPayload(): JSONObject = JSONObject()
        .put("clientId", clientId).put("planId", planId).put("planName", planName)
        .put("startedAt", startedAt).put("finishedAt", Instant.now().toString())
        .put("exercises", JSONArray(exercises.map { e ->
            JSONObject().put("equipmentId", e.equipmentId).put("cardio", e.cardio)
                .put("sets", JSONArray(e.sets.map { s -> JSONObject().put("load", s.load).put("reps", s.reps).put("done", s.done == true) }))
        }))

    companion object {
        fun start(planId: String, planName: String, exercises: List<WExercise>) =
            Workout(UUID.randomUUID().toString(), planId, planName, Instant.now().toString(), exercises)

        fun fromJson(o: JSONObject) = Workout(
            clientId = o.getString("clientId"),
            planId = o.getString("planId"),
            planName = o.optString("planName"),
            startedAt = o.getString("startedAt"),
            exercises = o.getJSONArray("exercises").let { a -> (0 until a.length()).map { WExercise.fromJson(a.getJSONObject(it), withDone = true) } },
            exIdx = o.optInt("exIdx"),
            setIdx = o.optInt("setIdx"),
            restEndsAt = o.optLong("restEndsAt"),
        )
    }
}

fun WExercise.toJson(): JSONObject = JSONObject()
    .put("equipmentId", equipmentId).put("name", name).put("cardio", cardio).put("step", step).put("rest", rest)
    .put("target", target ?: JSONObject.NULL).put("notes", notes ?: JSONObject.NULL)
    .put("sets", JSONArray(sets.map { s ->
        JSONObject().put("load", s.load).put("reps", s.reps).put("done", if (s.done == null) JSONObject.NULL else s.done)
    }))

fun WExercise.Companion.fromJson(o: JSONObject, withDone: Boolean = false) = WExercise(
    equipmentId = o.getString("equipmentId"),
    name = o.getString("name"),
    cardio = o.optBoolean("cardio"),
    step = o.optDouble("step", 2.5),
    rest = o.optInt("rest"),
    target = o.optString("target").takeIf { !o.isNull("target") && it.isNotBlank() },
    notes = o.optString("notes").takeIf { !o.isNull("notes") && it.isNotBlank() },
    sets = o.getJSONArray("sets").let { a ->
        (0 until a.length()).map { i ->
            val s = a.getJSONObject(i)
            WSet(s.optDouble("load", 0.0), s.optInt("reps"), if (withDone && !s.isNull("done") && s.has("done")) s.getBoolean("done") else null)
        }
    },
)

/** Carga sem casas desnecessárias e com vírgula: 60 → "60", 62.5 → "62,5". */
fun fmtLoad(v: Double): String {
    val r = Math.round(v * 100) / 100.0
    return (if (r == Math.floor(r)) r.toLong().toString() else r.toString()).replace('.', ',')
}
