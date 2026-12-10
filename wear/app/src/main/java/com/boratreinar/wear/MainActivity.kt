package com.boratreinar.wear

import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.view.HapticFeedbackConstants
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.focusable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.input.rotary.onRotaryScrollEvent
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.wear.compose.foundation.lazy.ScalingLazyColumn
import androidx.wear.compose.foundation.lazy.items
import androidx.wear.compose.material.Button
import androidx.wear.compose.material.ButtonDefaults
import androidx.wear.compose.material.Chip
import androidx.wear.compose.material.ChipDefaults
import androidx.wear.compose.material.CircularProgressIndicator
import androidx.wear.compose.material.Colors
import androidx.wear.compose.material.ListHeader
import androidx.wear.compose.material.MaterialTheme
import androidx.wear.compose.material.Text
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.max

private val Verde = Color(0xFF009C3B)
private val Amarelo = Color(0xFFFFDF00)
private val Anil = Color(0xFF002776)
private val Cinza = Color(0xFF9AA0A6)
private val Vermelho = Color(0xFFE5484D)

/** Telas do app (sem biblioteca de navegação: o estado é pequeno e fica salvo no relógio). */
private sealed interface Screen {
    data object Loading : Screen
    data object Pair : Screen
    data object Plans : Screen
    data object Exercise : Screen
    data object Rest : Screen
    data object Menu : Screen
    data object Finish : Screen
    data class Message(val title: String, val text: String) : Screen
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val store = Store(this)
        val api = Api(store)
        setContent {
            MaterialTheme(colors = Colors(primary = Verde, onPrimary = Color.White, secondary = Amarelo, onSecondary = Anil)) {
                App(store, api, keepScreenOn = { on ->
                    if (on) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                    else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                }, vibrate = ::vibrate)
            }
        }
    }

    /** Fim do descanso: três toques fortes no pulso. */
    private fun vibrate() {
        val v: Vibrator = if (Build.VERSION.SDK_INT >= 31) {
            (getSystemService(VIBRATOR_MANAGER_SERVICE) as VibratorManager).defaultVibrator
        } else {
            @Suppress("DEPRECATION") getSystemService(VIBRATOR_SERVICE) as Vibrator
        }
        v.vibrate(VibrationEffect.createWaveform(longArrayOf(0, 300, 150, 300, 150, 500), -1))
    }
}

@Composable
private fun App(store: Store, api: Api, keepScreenOn: (Boolean) -> Unit, vibrate: () -> Unit) {
    val scope = rememberCoroutineScope()
    var screen by remember { mutableStateOf<Screen>(Screen.Loading) }
    var workout by remember { mutableStateOf(store.workout) }
    var plans by remember { mutableStateOf<List<WPlan>?>(null) }
    var plansError by remember { mutableStateOf<String?>(null) }
    var busy by remember { mutableStateOf(false) }

    fun save(w: Workout?) {
        workout = w
        store.workout = w
    }

    fun loadPlans() {
        plansError = null
        scope.launch {
            try {
                runCatching { api.flushPending() }
                val (name, list) = api.plans()
                store.name = name
                plans = list
            } catch (e: SignedOutException) {
                screen = Screen.Pair
            } catch (e: Exception) {
                plansError = e.message
            }
        }
    }

    // Abrir o app: treino em andamento continua de onde parou; sem conta, mostra o código.
    LaunchedEffect(Unit) {
        screen = when {
            !store.signedIn -> Screen.Pair
            workout != null -> if (workout!!.restEndsAt > System.currentTimeMillis()) Screen.Rest else Screen.Exercise
            else -> Screen.Plans
        }
        if (screen == Screen.Plans) loadPlans()
    }
    LaunchedEffect(screen) { keepScreenOn(screen == Screen.Exercise || screen == Screen.Rest || screen == Screen.Menu) }

    fun finishSet(done: Boolean) {
        val w = workout ?: return
        val marked = w.updateSet { it.copy(done = done) }
        val next = marked.nextPending()
        if (next == null) {
            save(marked.copy(restEndsAt = 0))
            screen = Screen.Finish
            return
        }
        val rest = if (done) marked.current.rest else 0
        save(marked.moveTo(next).copy(restEndsAt = if (rest > 0) System.currentTimeMillis() + rest * 1000L else 0))
        screen = if (rest > 0) Screen.Rest else Screen.Exercise
    }

    fun upload() {
        val w = workout ?: return
        busy = true
        scope.launch {
            val payload = w.toPayload()
            screen = try {
                api.saveWorkout(payload)
                save(null)
                Screen.Message("Treino salvo! 💪", "${w.doneSets} séries registradas no BoraTreinar.")
            } catch (e: ApiException) {
                Screen.Message("Não salvou", e.message ?: "Tente de novo.")
            } catch (e: Exception) {
                store.addPending(payload)
                save(null)
                Screen.Message("Guardado no relógio", "Sem conexão agora: o treino sobe sozinho quando a internet voltar.")
            }
            busy = false
        }
    }

    when (val s = screen) {
        Screen.Loading -> Centered { CircularProgressIndicator() }
        Screen.Pair -> PairScreen(api, store) {
            plans = null
            screen = Screen.Plans
            loadPlans()
        }
        Screen.Plans -> PlansScreen(
            name = store.name,
            plans = plans,
            error = plansError,
            pending = store.pending.size,
            busy = busy,
            onRetry = { loadPlans() },
            onSignOut = {
                store.signOut()
                screen = Screen.Pair
            },
            onPick = { p ->
                busy = true
                scope.launch {
                    try {
                        val (name, exercises) = api.plan(p.id)
                        if (exercises.isEmpty()) plansError = "Esta ficha não tem exercícios."
                        else {
                            save(Workout.start(p.id, name.ifBlank { p.name }, exercises))
                            screen = Screen.Exercise
                        }
                    } catch (e: SignedOutException) {
                        screen = Screen.Pair
                    } catch (e: Exception) {
                        plansError = e.message
                    }
                    busy = false
                }
            },
        )
        Screen.Exercise -> workout?.let { w ->
            BackHandler { screen = Screen.Menu }
            ExerciseScreen(w, onChange = { save(it) }, onDone = { finishSet(true) }, onMenu = { screen = Screen.Menu })
        } ?: run { screen = Screen.Plans }
        Screen.Rest -> workout?.let { w ->
            BackHandler { screen = Screen.Menu }
            RestScreen(
                w,
                onAdd = { save(w.copy(restEndsAt = max(w.restEndsAt, System.currentTimeMillis()) + 15_000)) },
                onEnd = { vibrated ->
                    if (vibrated) vibrate()
                    save(w.copy(restEndsAt = 0))
                    screen = Screen.Exercise
                },
            )
        } ?: run { screen = Screen.Plans }
        Screen.Menu -> workout?.let { w ->
            BackHandler { screen = Screen.Exercise }
            MenuScreen(
                w,
                onBack = { screen = Screen.Exercise },
                onSkipSet = {
                    screen = Screen.Exercise
                    finishSet(false)
                },
                onGoTo = { ei ->
                    val si = w.exercises[ei].sets.indexOfFirst { it.done == null }.coerceAtLeast(0)
                    save(w.copy(exIdx = ei, setIdx = si, restEndsAt = 0))
                    screen = Screen.Exercise
                },
                onFinish = { screen = Screen.Finish },
                onDiscard = {
                    save(null)
                    screen = Screen.Plans
                    loadPlans()
                },
            )
        } ?: run { screen = Screen.Plans }
        Screen.Finish -> workout?.let { w ->
            BackHandler { screen = Screen.Exercise }
            FinishScreen(w, busy, onSave = { upload() }, onContinue = {
                val next = w.nextPending()
                if (next != null) save(w.moveTo(next))
                screen = Screen.Exercise
            })
        } ?: run { screen = Screen.Plans }
        is Screen.Message -> {
            BackHandler { screen = Screen.Plans; loadPlans() }
            MessageScreen(s.title, s.text) {
                screen = Screen.Plans
                loadPlans()
            }
        }
    }
}

@Composable
private fun Centered(content: @Composable () -> Unit) {
    Box(Modifier.fillMaxSize().padding(16.dp), contentAlignment = Alignment.Center) { content() }
}

// ── Conectar ──────────────────────────────────────────────────────
@Composable
private fun PairScreen(api: Api, store: Store, onPaired: () -> Unit) {
    var code by remember { mutableStateOf<String?>(null) }
    var error by remember { mutableStateOf<String?>(null) }
    var attempt by remember { mutableStateOf(0) }
    LaunchedEffect(attempt) {
        error = null
        code = null
        try {
            val r = api.pairStart()
            val c = r.getString("code")
            val secret = r.getString("secret")
            code = c
            val until = System.currentTimeMillis() + r.optLong("expiresIn", 600) * 1000
            while (System.currentTimeMillis() < until) {
                delay(3000)
                val p = runCatching { api.pairPoll(c, secret) }.getOrNull() ?: continue
                when (p.optString("status")) {
                    "ok" -> {
                        store.accessToken = p.getString("accessToken")
                        store.refreshToken = p.getString("refreshToken")
                        store.name = p.optString("name").takeIf { it.isNotBlank() }
                        onPaired()
                        return@LaunchedEffect
                    }
                    "expirado", "invalido" -> break
                }
            }
            error = "O código venceu."
        } catch (e: Exception) {
            error = e.message
        }
    }
    Centered {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text("BoraTreinar ⌚", fontWeight = FontWeight.Bold, color = Amarelo)
            Spacer(Modifier.height(6.dp))
            when {
                error != null -> {
                    Text(error!!, textAlign = TextAlign.Center, fontSize = 13.sp)
                    Spacer(Modifier.height(8.dp))
                    Chip(onClick = { attempt++ }, label = { Text("Gerar código") }, colors = ChipDefaults.primaryChipColors())
                }
                code == null -> CircularProgressIndicator()
                else -> {
                    Text("No celular: Perfil → Relógio", fontSize = 12.sp, color = Cinza, textAlign = TextAlign.Center)
                    Spacer(Modifier.height(4.dp))
                    Text(code!!.chunked(3).joinToString(" "), fontSize = 34.sp, fontWeight = FontWeight.Bold, letterSpacing = 2.sp)
                    Spacer(Modifier.height(4.dp))
                    Text("Digite este código", fontSize = 12.sp, color = Cinza)
                }
            }
        }
    }
}

// ── Fichas ────────────────────────────────────────────────────────
@Composable
private fun PlansScreen(
    name: String?,
    plans: List<WPlan>?,
    error: String?,
    pending: Int,
    busy: Boolean,
    onRetry: () -> Unit,
    onSignOut: () -> Unit,
    onPick: (WPlan) -> Unit,
) {
    ScalingLazyColumn(Modifier.fillMaxSize()) {
        item { ListHeader { Text(if (name != null) "Bora, ${name.substringBefore(' ')}!" else "Suas fichas", textAlign = TextAlign.Center) } }
        if (busy || (plans == null && error == null)) item { CircularProgressIndicator() }
        if (error != null) {
            item { Text(error, fontSize = 13.sp, textAlign = TextAlign.Center, color = Vermelho) }
            item { Chip(onClick = onRetry, label = { Text("Tentar de novo") }, colors = ChipDefaults.secondaryChipColors()) }
        }
        if (pending > 0) item { Text("$pending treino(s) esperando internet", fontSize = 12.sp, color = Amarelo, textAlign = TextAlign.Center) }
        if (plans != null && plans.isEmpty()) item { Text("Nenhuma ficha ativa. Peça ao seu Personal ou crie no app.", fontSize = 13.sp, textAlign = TextAlign.Center) }
        items(plans.orEmpty()) { p ->
            Chip(
                onClick = { if (!busy) onPick(p) },
                label = { Text(p.name, maxLines = 2, overflow = TextOverflow.Ellipsis) },
                secondaryLabel = { Text(if (p.suggested) "Sugerida hoje · ${p.exercises} exerc." else "${p.exercises} exercícios") },
                colors = if (p.suggested) ChipDefaults.primaryChipColors() else ChipDefaults.secondaryChipColors(),
                modifier = Modifier.fillMaxWidth(),
            )
        }
        item { Chip(onClick = onSignOut, label = { Text("Desconectar") }, colors = ChipDefaults.childChipColors()) }
    }
}

// ── Série ─────────────────────────────────────────────────────────
@Composable
private fun ExerciseScreen(w: Workout, onChange: (Workout) -> Unit, onDone: () -> Unit, onMenu: () -> Unit) {
    val ex = w.current
    val set = w.currentSet
    // Campo que a coroa/bisel ajusta: carga ou repetições (cardio: só minutos).
    var editLoad by remember(w.exIdx) { mutableStateOf(!ex.cardio) }
    val focus = remember { FocusRequester() }
    val view = LocalView.current
    var acc by remember { mutableFloatStateOf(0f) }

    fun bump(dir: Int) {
        view.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
        onChange(
            w.updateSet { s ->
                if (editLoad && !ex.cardio) s.copy(load = max(0.0, Math.round((s.load + dir * ex.step) / ex.step) * ex.step))
                else s.copy(reps = (s.reps + dir).coerceIn(0, 999))
            },
        )
    }
    LaunchedEffect(Unit) { focus.requestFocus() }

    Column(
        Modifier
            .fillMaxSize()
            .onRotaryScrollEvent { e ->
                acc += e.verticalScrollPixels
                while (acc >= 48f) { bump(1); acc -= 48f }
                while (acc <= -48f) { bump(-1); acc += 48f }
                true
            }
            .focusRequester(focus)
            .focusable()
            .padding(horizontal = 14.dp, vertical = 18.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Text(
            "${w.exIdx + 1}/${w.exercises.size} · Série ${w.setIdx + 1} de ${ex.sets.size}" + (ex.target?.let { " · $it" } ?: ""),
            fontSize = 11.sp,
            color = Cinza,
        )
        Text(ex.name, fontWeight = FontWeight.Bold, fontSize = 15.sp, maxLines = 2, overflow = TextOverflow.Ellipsis, textAlign = TextAlign.Center)
        Spacer(Modifier.height(6.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
            if (!ex.cardio) ValueBox(fmtLoad(set.load), "kg", selected = editLoad) { editLoad = true }
            ValueBox(set.reps.toString(), if (ex.cardio) "min" else "reps", selected = !editLoad || ex.cardio) { editLoad = false }
        }
        Spacer(Modifier.height(8.dp))
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
            Button(onClick = { bump(-1) }, colors = ButtonDefaults.secondaryButtonColors(), modifier = Modifier.size(36.dp)) { Text("−", fontSize = 18.sp) }
            Button(onClick = onDone, modifier = Modifier.size(52.dp)) { Text("✓", fontSize = 24.sp, fontWeight = FontWeight.Bold) }
            Button(onClick = { bump(1) }, colors = ButtonDefaults.secondaryButtonColors(), modifier = Modifier.size(36.dp)) { Text("+", fontSize = 18.sp) }
        }
        Spacer(Modifier.height(4.dp))
        Text("⋯ mais", fontSize = 12.sp, color = Cinza, modifier = Modifier.clickable(onClick = onMenu).padding(6.dp))
    }
}

@Composable
private fun ValueBox(value: String, unit: String, selected: Boolean, onClick: () -> Unit) {
    Column(
        Modifier
            .width(68.dp)
            .border(BorderStroke(2.dp, if (selected) Verde else Color(0xFF3C4043)), RoundedCornerShape(14.dp))
            .background(if (selected) Verde.copy(alpha = 0.18f) else Color.Transparent, RoundedCornerShape(14.dp))
            .clickable(onClick = onClick)
            .padding(vertical = 4.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(value, fontSize = 22.sp, fontWeight = FontWeight.Bold)
        Text(unit, fontSize = 11.sp, color = Cinza)
    }
}

// ── Descanso ──────────────────────────────────────────────────────
@Composable
private fun RestScreen(w: Workout, onAdd: () -> Unit, onEnd: (vibrated: Boolean) -> Unit) {
    var now by remember { mutableLongStateOf(System.currentTimeMillis()) }
    // Duração total para o anel: o que faltava quando o descanso começou (ou ganhou +15 s).
    val total = remember(w.restEndsAt) { max(1000L, w.restEndsAt - System.currentTimeMillis()) }
    LaunchedEffect(w.restEndsAt) {
        while (true) {
            now = System.currentTimeMillis()
            if (now >= w.restEndsAt) {
                onEnd(true)
                return@LaunchedEffect
            }
            delay(250)
        }
    }
    val left = max(0L, w.restEndsAt - now)
    val secs = ((left + 999) / 1000).toInt()
    val next = w.current
    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        CircularProgressIndicator(
            progress = (left.toFloat() / max(total, left).toFloat()).coerceIn(0f, 1f),
            modifier = Modifier.fillMaxSize().padding(4.dp),
            strokeWidth = 6.dp,
            indicatorColor = Amarelo,
        )
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text("Descanso", fontSize = 12.sp, color = Cinza)
            Text("%d:%02d".format(secs / 60, secs % 60), fontSize = 40.sp, fontWeight = FontWeight.Bold)
            Text(
                "Próx.: ${next.name} · ${w.setIdx + 1}/${next.sets.size}",
                fontSize = 11.sp,
                color = Cinza,
                maxLines = 2,
                textAlign = TextAlign.Center,
                modifier = Modifier.padding(horizontal = 24.dp),
            )
            Spacer(Modifier.height(6.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(onClick = onAdd, colors = ButtonDefaults.secondaryButtonColors(), modifier = Modifier.size(42.dp)) { Text("+15", fontSize = 13.sp) }
                Button(onClick = { onEnd(false) }, modifier = Modifier.size(42.dp)) { Text("▶", fontSize = 16.sp) }
            }
        }
    }
}

// ── Mais opções ───────────────────────────────────────────────────
@Composable
private fun MenuScreen(w: Workout, onBack: () -> Unit, onSkipSet: () -> Unit, onGoTo: (Int) -> Unit, onFinish: () -> Unit, onDiscard: () -> Unit) {
    var confirmDiscard by remember { mutableStateOf(false) }
    ScalingLazyColumn(Modifier.fillMaxSize()) {
        item { ListHeader { Text(w.planName, maxLines = 2, textAlign = TextAlign.Center) } }
        item { Chip(onClick = onBack, label = { Text("Voltar à série") }, colors = ChipDefaults.primaryChipColors(), modifier = Modifier.fillMaxWidth()) }
        item { Chip(onClick = onSkipSet, label = { Text("Pular esta série") }, colors = ChipDefaults.secondaryChipColors(), modifier = Modifier.fillMaxWidth()) }
        item { Chip(onClick = onFinish, label = { Text("Terminar treino") }, secondaryLabel = { Text("${w.doneSets} de ${w.totalSets} séries") }, colors = ChipDefaults.secondaryChipColors(), modifier = Modifier.fillMaxWidth()) }
        item { ListHeader { Text("Exercícios", fontSize = 12.sp) } }
        items(w.exercises.size) { i ->
            val e = w.exercises[i]
            val done = e.sets.count { it.done != null }
            Chip(
                onClick = { onGoTo(i) },
                label = { Text(e.name, maxLines = 2, overflow = TextOverflow.Ellipsis) },
                secondaryLabel = { Text(if (done == e.sets.size) "Concluído ✓" else "$done/${e.sets.size} séries") },
                colors = if (i == w.exIdx) ChipDefaults.primaryChipColors() else ChipDefaults.secondaryChipColors(),
                modifier = Modifier.fillMaxWidth(),
            )
        }
        item {
            Chip(
                onClick = { if (confirmDiscard) onDiscard() else confirmDiscard = true },
                label = { Text(if (confirmDiscard) "Toque de novo p/ descartar" else "Descartar treino", color = Vermelho) },
                colors = ChipDefaults.childChipColors(),
                modifier = Modifier.fillMaxWidth(),
            )
        }
    }
}

// ── Fim ───────────────────────────────────────────────────────────
@Composable
private fun FinishScreen(w: Workout, busy: Boolean, onSave: () -> Unit, onContinue: () -> Unit) {
    val left = w.totalSets - w.exercises.sumOf { e -> e.sets.count { it.done != null } }
    Centered {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text("Fim do treino 🏁", fontWeight = FontWeight.Bold)
            Text("${w.doneSets} séries feitas" + if (left > 0) " · $left sem marcar" else "", fontSize = 12.sp, color = Cinza, textAlign = TextAlign.Center)
            Spacer(Modifier.height(8.dp))
            if (busy) CircularProgressIndicator()
            else {
                Chip(onClick = onSave, label = { Text("Salvar treino") }, colors = ChipDefaults.primaryChipColors(), enabled = w.doneSets > 0)
                Spacer(Modifier.height(4.dp))
                if (left > 0) Chip(onClick = onContinue, label = { Text("Continuar") }, colors = ChipDefaults.secondaryChipColors())
            }
        }
    }
}

@Composable
private fun MessageScreen(title: String, text: String, onOk: () -> Unit) {
    Centered {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(title, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center)
            Spacer(Modifier.height(4.dp))
            Text(text, fontSize = 13.sp, textAlign = TextAlign.Center, color = Cinza)
            Spacer(Modifier.height(8.dp))
            Chip(onClick = onOk, label = { Text("Ok") }, colors = ChipDefaults.primaryChipColors())
        }
    }
}
