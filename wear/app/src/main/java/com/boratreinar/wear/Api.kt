package com.boratreinar.wear

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONArray
import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.net.URLEncoder

class ApiException(val status: Int, message: String) : Exception(message)
class OfflineException : Exception("Sem conexão. Confira o Wi‑Fi ou o Bluetooth com o celular.")
class SignedOutException : Exception("Conecte o relógio de novo.")

/** Conversa com o site do BoraTreinar (e com o login do Supabase para renovar a sessão). */
class Api(private val store: Store) {
    private suspend fun http(method: String, url: String, body: JSONObject? = null, headers: Map<String, String> = emptyMap()): Pair<Int, String> =
        withContext(Dispatchers.IO) {
            try {
                val c = URL(url).openConnection() as HttpURLConnection
                c.requestMethod = method
                c.connectTimeout = 15_000
                c.readTimeout = 30_000
                c.setRequestProperty("accept", "application/json")
                headers.forEach { (k, v) -> c.setRequestProperty(k, v) }
                if (body != null) {
                    c.doOutput = true
                    c.setRequestProperty("content-type", "application/json")
                    c.outputStream.use { it.write(body.toString().toByteArray()) }
                }
                val code = c.responseCode
                val text = (if (code >= 400) c.errorStream else c.inputStream)?.bufferedReader()?.use { it.readText() } ?: ""
                c.disconnect()
                code to text
            } catch (e: IOException) {
                throw OfflineException()
            }
        }

    private fun json(text: String) = runCatching { JSONObject(text) }.getOrDefault(JSONObject())
    private fun err(code: Int, text: String) = ApiException(code, json(text).optString("error").ifBlank { "Algo deu errado (erro $code)." })

    // ── Pareamento ────────────────────────────────────────────────
    suspend fun pairStart(): JSONObject {
        val (code, text) = http("POST", "${BuildConfig.API_URL}/api/relogio/parear")
        if (code != 200) throw err(code, text)
        return json(text)
    }

    /** status: aguardando | ok (com tokens) | expirado | invalido */
    suspend fun pairPoll(pairCode: String, secret: String): JSONObject {
        val q = "code=${enc(pairCode)}&secret=${enc(secret)}"
        val (_, text) = http("GET", "${BuildConfig.API_URL}/api/relogio/parear?$q")
        return json(text)
    }

    // ── Sessão ────────────────────────────────────────────────────
    private suspend fun refresh(): Boolean {
        val rt = store.refreshToken ?: return false
        val (code, text) = http(
            "POST",
            "${BuildConfig.SUPABASE_URL}/auth/v1/token?grant_type=refresh_token",
            JSONObject().put("refresh_token", rt),
            mapOf("apikey" to BuildConfig.SUPABASE_ANON_KEY),
        )
        if (code == 200) {
            val o = json(text)
            store.accessToken = o.getString("access_token")
            store.refreshToken = o.getString("refresh_token")
            return true
        }
        if (code in 400..499) store.signOut()
        return false
    }

    /** Chamada com a sessão do relógio; renova o acesso uma vez se ele venceu. */
    private suspend fun authed(method: String, path: String, body: JSONObject? = null): JSONObject {
        for (attempt in 0..1) {
            val token = store.accessToken ?: if (refresh()) store.accessToken else null
            if (token == null) throw SignedOutException()
            val (code, text) = http(method, "${BuildConfig.API_URL}$path", body, mapOf("authorization" to "Bearer $token"))
            if (code == 401 && attempt == 0) {
                if (!refresh()) throw SignedOutException()
                continue
            }
            if (code == 401) throw SignedOutException()
            if (code !in 200..299) throw err(code, text)
            return json(text)
        }
        throw SignedOutException()
    }

    suspend fun plans(): Pair<String?, List<WPlan>> {
        val o = authed("GET", "/api/relogio/fichas")
        val a = o.optJSONArray("plans") ?: JSONArray()
        val list = (0 until a.length()).map { i ->
            val p = a.getJSONObject(i)
            WPlan(p.getString("id"), p.getString("name"), p.optInt("exercises"), p.optBoolean("suggested"))
        }
        return o.optString("name").takeIf { it.isNotBlank() } to list
    }

    suspend fun plan(id: String): Pair<String, List<WExercise>> {
        val o = authed("GET", "/api/relogio/ficha?id=${enc(id)}")
        val a = o.getJSONArray("exercises")
        return o.optString("planName") to (0 until a.length()).map { WExercise.fromJson(a.getJSONObject(it)) }
    }

    suspend fun saveWorkout(payload: JSONObject): JSONObject = authed("POST", "/api/relogio/treino", payload)

    /** Envia os treinos que ficaram esperando internet. Devolve quantos subiram. */
    suspend fun flushPending(): Int {
        var sent = 0
        for (p in store.pending) {
            try {
                saveWorkout(p)
                store.pending = store.pending.filter { it.optString("clientId") != p.optString("clientId") }
                sent++
            } catch (e: ApiException) {
                // Recusado pelo servidor (ex.: inválido): descarta para não travar a fila.
                if (e.status in 400..499) store.pending = store.pending.filter { it.optString("clientId") != p.optString("clientId") }
            }
        }
        return sent
    }

    private fun enc(s: String) = URLEncoder.encode(s, "UTF-8")
}
