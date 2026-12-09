package com.boratreinar.wear

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

/** Guardado no relógio: sessão, treino em andamento e treinos esperando internet. */
class Store(context: Context) {
    private val prefs = context.getSharedPreferences("bt", Context.MODE_PRIVATE)

    var accessToken: String?
        get() = prefs.getString("access", null)
        set(v) = prefs.edit().putString("access", v).apply()
    var refreshToken: String?
        get() = prefs.getString("refresh", null)
        set(v) = prefs.edit().putString("refresh", v).apply()
    var name: String?
        get() = prefs.getString("name", null)
        set(v) = prefs.edit().putString("name", v).apply()

    val signedIn get() = refreshToken != null

    fun signOut() = prefs.edit().remove("access").remove("refresh").remove("name").remove("workout").apply()

    var workout: Workout?
        get() = prefs.getString("workout", null)?.let { runCatching { Workout.fromJson(JSONObject(it)) }.getOrNull() }
        set(v) {
            if (v == null) prefs.edit().remove("workout").apply() else prefs.edit().putString("workout", v.toJson().toString()).apply()
        }

    /** Treinos terminados sem internet: sobem quando a conexão voltar. */
    var pending: List<JSONObject>
        get() = runCatching { JSONArray(prefs.getString("pending", "[]")).let { a -> (0 until a.length()).map { a.getJSONObject(it) } } }.getOrDefault(emptyList())
        set(v) = prefs.edit().putString("pending", JSONArray(v).toString()).apply()

    fun addPending(p: JSONObject) {
        pending = pending.filter { it.optString("clientId") != p.optString("clientId") } + p
    }
}
