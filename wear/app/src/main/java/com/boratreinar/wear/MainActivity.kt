package com.boratreinar.wear

import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.os.VibratorManager
import android.provider.Settings
import android.view.HapticFeedbackConstants
import android.view.WindowManager
import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.activity.compose.setContent
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.ContentTransform
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FastOutLinearInEasing
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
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
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.scale
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.rotary.onRotaryScrollEvent
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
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
import androidx.wear.compose.material.CompactButton
import androidx.wear.compose.material.CompactChip
import androidx.wear.compose.material.Icon
import androidx.wear.compose.material.ListHeader
import androidx.wear.compose.material.MaterialTheme
import androidx.wear.compose.material.Text
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.max
import kotlin.math.sin

private val Verde = Color(0xFF009C3B)
private val VerdeClaro = Color(0xFF2BD46A)
private val Amarelo = Color(0xFFFFDF00)
private val Anil = Color(0xFF002776)
private val Cinza = Color(0xFF9AA0A6)
private val Trilho = Color(0xFF2A2D31)
private val Contorno = Color(0xFF3C4043)
private val Vermelho = Color(0xFFE5484D)

/** "Remover animações" ligado no relógio: sem pulsos nem confete, só cortes rápidos. */
private val LocalCalm = staticCompositionLocalOf { false }

/** Telas do app (sem biblioteca de navegação: o estado é pequeno e fica salvo no relógio). */
private sealed interface Screen {
    data object Loading : Screen
    data object Pair : Screen
    data object Plans : Screen
    data object Exercise : Screen
    data object Rest : Screen
    data object Swap : Screen
    data object Skip : Screen
    data object Menu : Screen
    data object Finish : Screen
    data class Message(val title: String, val text: String, val ok: Boolean) : Screen
}

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val store = Store(this)
        val api = Api(store)
        val calm = Settings.Global.getFloat(contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f
        setContent {
            CompositionLocalProvider(LocalCalm provides calm) {
                MaterialTheme(colors = Colors(primary = Verde, onPrimary = Color.White, secondary = Amarelo, onSecondary = Anil)) {
                    App(store, api, keepScreenOn = { on ->
                        if (on) window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                        else window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
                    }, vibrate = ::vibrate)
                }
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

/** Telas do treino seguem a mesma ordem; voltar para trás desliza ao contrário. */
private fun depth(s: Screen) = when (s) {
    Screen.Loading, Screen.Pair -> 0
    Screen.Plans -> 1
    Screen.Exercise -> 2
    Screen.Rest -> 3
    Screen.Swap, Screen.Skip, Screen.Menu -> 4
    Screen.Finish -> 5
    is Screen.Message -> 6
}

@Composable
private fun App(store: Store, api: Api, keepScreenOn: (Boolean) -> Unit, vibrate: () -> Unit) {
    val scope = rememberCoroutineScope()
    val calm = LocalCalm.current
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
    LaunchedEffect(screen) {
        keepScreenOn(screen in setOf(Screen.Exercise, Screen.Rest, Screen.Menu, Screen.Swap, Screen.Skip))
    }

    /** Depois de marcar/pular: próxima série pendente, descanso se houver, ou fim do treino. */
    fun advance(marked: Workout, rest: Int) {
        val next = marked.nextPending()
        if (next == null) {
            save(marked.copy(restEndsAt = 0))
            screen = Screen.Finish
            return
        }
        save(marked.moveTo(next).copy(restEndsAt = if (rest > 0) System.currentTimeMillis() + rest * 1000L else 0))
        screen = if (rest > 0) Screen.Rest else Screen.Exercise
    }

    fun finishSet(done: Boolean) {
        val w = workout ?: return
        advance(w.updateSet { it.copy(done = done) }, if (done) w.current.rest else 0)
    }

    fun upload() {
        val w = workout ?: return
        busy = true
        scope.launch {
            val payload = w.toPayload()
            screen = try {
                api.saveWorkout(payload)
                save(null)
                Screen.Message("Treino salvo!", "${w.doneSets} séries registradas no BoraTreinar.", ok = true)
            } catch (e: ApiException) {
                Screen.Message("Não salvou", e.message ?: "Tente de novo.", ok = false)
            } catch (e: Exception) {
                store.addPending(payload)
                save(null)
                Screen.Message("Guardado no relógio", "Sem conexão agora: o treino sobe sozinho quando a internet voltar.", ok = true)
            }
            busy = false
        }
    }

    fun backToPlans() {
        screen = Screen.Plans
        loadPlans()
    }

    AnimatedContent(
        targetState = screen,
        transitionSpec = { screenTransition(initialState, targetState, calm) },
        label = "tela",
    ) { s ->
        val active = s == screen
        when (s) {
            Screen.Loading -> Centered { CircularProgressIndicator() }
            Screen.Pair -> PairScreen(api, store) {
                plans = null
                backToPlans()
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
                if (active) BackHandler { screen = Screen.Menu }
                ExerciseScreen(
                    w,
                    onChange = { save(it) },
                    onDone = { if (screen == Screen.Exercise) finishSet(true) },
                    onSwap = { screen = Screen.Swap },
                    onSkip = { screen = Screen.Skip },
                    onMenu = { screen = Screen.Menu },
                )
            } ?: NoWorkout(active) { backToPlans() }
            Screen.Rest -> workout?.let { w ->
                if (active) BackHandler { screen = Screen.Menu }
                RestScreen(
                    w,
                    active = active,
                    onAdd = { save(w.copy(restEndsAt = max(w.restEndsAt, System.currentTimeMillis()) + 15_000)) },
                    onEnd = { vibrated ->
                        if (screen == Screen.Rest) {
                            if (vibrated) vibrate()
                            save(w.copy(restEndsAt = 0))
                            screen = Screen.Exercise
                        }
                    },
                )
            } ?: NoWorkout(active) { backToPlans() }
            Screen.Swap -> workout?.let { w ->
                if (active) BackHandler { screen = Screen.Exercise }
                SwapScreen(
                    w,
                    onSwap = { opt ->
                        save(w.swapTo(opt))
                        screen = Screen.Exercise
                    },
                    onGoTo = { ei ->
                        val si = w.exercises[ei].sets.indexOfFirst { it.done == null }.coerceAtLeast(0)
                        save(w.copy(exIdx = ei, setIdx = si, restEndsAt = 0))
                        screen = Screen.Exercise
                    },
                )
            } ?: NoWorkout(active) { backToPlans() }
            Screen.Skip -> workout?.let { w ->
                if (active) BackHandler { screen = Screen.Exercise }
                SkipScreen(
                    w,
                    onSkipExercise = { advance(w.skipExercise(), 0) },
                    onSkipSet = { finishSet(false) },
                    onBack = { screen = Screen.Exercise },
                )
            } ?: NoWorkout(active) { backToPlans() }
            Screen.Menu -> workout?.let { w ->
                if (active) BackHandler { screen = Screen.Exercise }
                MenuScreen(
                    w,
                    onBack = { screen = Screen.Exercise },
                    onGoTo = { ei ->
                        val si = w.exercises[ei].sets.indexOfFirst { it.done == null }.coerceAtLeast(0)
                        save(w.copy(exIdx = ei, setIdx = si, restEndsAt = 0))
                        screen = Screen.Exercise
                    },
                    onFinish = { screen = Screen.Finish },
                    onDiscard = {
                        save(null)
                        backToPlans()
                    },
                )
            } ?: NoWorkout(active) { backToPlans() }
            Screen.Finish -> workout?.let { w ->
                if (active) BackHandler { screen = Screen.Exercise }
                FinishScreen(w, busy, onSave = { upload() }, onContinue = {
                    val next = w.nextPending()
                    if (next != null) save(w.moveTo(next))
                    screen = Screen.Exercise
                })
            } ?: NoWorkout(active) { backToPlans() }
            is Screen.Message -> {
                if (active) BackHandler { backToPlans() }
                MessageScreen(s.title, s.text, s.ok) { backToPlans() }
            }
        }
    }
}

/** Avançar no treino desliza para a esquerda; voltar, para a direita. Telas de fora do treino só esmaecem. */
private fun screenTransition(from: Screen, to: Screen, calm: Boolean): ContentTransform {
    if (calm) return fadeIn(snap()) togetherWith fadeOut(snap())
    val forward = depth(to) >= depth(from)
    val sign = if (forward) 1 else -1
    val enter = fadeIn(tween(220, delayMillis = 60)) +
        scaleIn(tween(260, delayMillis = 60), initialScale = 0.92f) +
        slideInHorizontally(tween(260, delayMillis = 60)) { sign * it / 6 }
    val exit = fadeOut(tween(90)) + slideOutHorizontally(tween(150, easing = FastOutLinearInEasing)) { -sign * it / 8 }
    return enter togetherWith exit
}

/** Treino sumiu (descartado ou salvo) com esta tela ainda aberta: volta às fichas. */
@Composable
private fun NoWorkout(active: Boolean, go: () -> Unit) {
    if (active) LaunchedEffect(Unit) { go() }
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
            Text("BoraTreinar", fontWeight = FontWeight.Bold, color = Amarelo)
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
                    Waiting("Esperando o celular")
                }
            }
        }
    }
}

/** Texto que "respira" enquanto espera algo de fora. */
@Composable
private fun Waiting(text: String) {
    val calm = LocalCalm.current
    val alpha = if (calm) 1f else {
        val t = rememberInfiniteTransition(label = "espera")
        t.animateFloat(0.45f, 1f, infiniteRepeatable(tween(900), RepeatMode.Reverse), label = "alfa").value
    }
    Text(text, fontSize = 12.sp, color = Cinza, modifier = Modifier.graphicsLayer { this.alpha = alpha })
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
        item {
            ListHeader {
                Text(
                    if (name != null) "Bora, ${name.substringBefore(' ')}!" else "Suas fichas",
                    textAlign = TextAlign.Center,
                    color = Amarelo,
                    fontWeight = FontWeight.Bold,
                )
            }
        }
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
                icon = if (p.suggested) ({ Icon(BtIcons.Play, contentDescription = null, modifier = Modifier.size(20.dp)) }) else null,
                colors = if (p.suggested) ChipDefaults.primaryChipColors() else ChipDefaults.secondaryChipColors(),
                modifier = Modifier.fillMaxWidth(),
            )
        }
        item { Chip(onClick = onSignOut, label = { Text("Desconectar") }, colors = ChipDefaults.childChipColors()) }
    }
}

// ── Série ─────────────────────────────────────────────────────────
@Composable
private fun ExerciseScreen(
    w: Workout,
    onChange: (Workout) -> Unit,
    onDone: () -> Unit,
    onSwap: () -> Unit,
    onSkip: () -> Unit,
    onMenu: () -> Unit,
) {
    val calm = LocalCalm.current
    val ex = w.current
    val set = w.currentSet
    // Campo que a coroa/bisel ajusta: carga ou repetições (cardio: só minutos).
    var editLoad by remember(w.exIdx, ex.equipmentId) { mutableStateOf(!ex.cardio) }
    val focus = remember { FocusRequester() }
    val view = LocalView.current
    var acc by remember { mutableFloatStateOf(0f) }
    val scope = rememberCoroutineScope()
    // Momento da série feita: anel verde e faíscas saindo do ✓ antes de ir para o descanso.
    val burst = remember { Animatable(0f) }
    var sending by remember(w.exIdx, w.setIdx, ex.equipmentId) { mutableStateOf(false) }

    fun bump(dir: Int) {
        if (sending) return
        view.performHapticFeedback(HapticFeedbackConstants.CLOCK_TICK)
        onChange(
            w.updateSet { s ->
                if (editLoad && !ex.cardio) s.copy(load = max(0.0, Math.round((s.load + dir * ex.step) / ex.step) * ex.step))
                else s.copy(reps = (s.reps + dir).coerceIn(0, 999))
            },
        )
    }

    fun done() {
        if (sending) return
        sending = true
        view.performHapticFeedback(HapticFeedbackConstants.CONFIRM)
        if (calm) return onDone()
        scope.launch {
            burst.snapTo(0f)
            launch { burst.animateTo(1f, tween(520, easing = LinearEasing)) }
            delay(300)
            onDone()
        }
    }
    LaunchedEffect(Unit) { focus.requestFocus() }

    Box(
        Modifier
            .fillMaxSize()
            .onRotaryScrollEvent { e ->
                acc += e.verticalScrollPixels
                while (acc >= 48f) { bump(1); acc -= 48f }
                while (acc <= -48f) { bump(-1); acc += 48f }
                true
            }
            .focusRequester(focus)
            .focusable(),
        contentAlignment = Alignment.Center,
    ) {
        WorkoutArc(w.doneSets, w.totalSets)
        Column(
            Modifier.fillMaxSize().padding(top = 14.dp, bottom = 6.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                if (ex.replaces != null) {
                    Icon(BtIcons.Swap, contentDescription = "Trocado", tint = Amarelo, modifier = Modifier.size(12.dp))
                    Spacer(Modifier.width(3.dp))
                }
                Text("${w.exIdx + 1}/${w.exercises.size}", fontSize = 11.sp, color = Cinza)
                Spacer(Modifier.width(6.dp))
                SetDots(ex.sets, w.setIdx)
            }
            Spacer(Modifier.height(2.dp))
            AnimatedContent(
                targetState = w.exIdx to ex.equipmentId,
                transitionSpec = {
                    if (calm) fadeIn(snap()) togetherWith fadeOut(snap())
                    else {
                        val sign = if (targetState.first >= initialState.first) 1 else -1
                        (slideInHorizontally(tween(280)) { sign * it / 2 } + fadeIn(tween(200, delayMillis = 60))) togetherWith
                            (slideOutHorizontally(tween(200)) { -sign * it / 2 } + fadeOut(tween(120)))
                    }
                },
                label = "nome",
            ) { _ ->
                Text(
                    ex.name,
                    fontWeight = FontWeight.Bold,
                    fontSize = 14.sp,
                    lineHeight = 16.sp,
                    maxLines = 2,
                    overflow = TextOverflow.Ellipsis,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.widthIn(max = 136.dp),
                )
            }
            Spacer(Modifier.height(5.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(3.dp), verticalAlignment = Alignment.CenterVertically) {
                RoundIcon(BtIcons.Minus, "Diminuir", 30.dp) { bump(-1) }
                if (!ex.cardio) ValueBox(set.load, fmtLoad(set.load), "kg", selected = editLoad) { editLoad = true }
                ValueBox(
                    set.reps.toDouble(),
                    set.reps.toString(),
                    ex.target?.let { if (ex.cardio) it else "$it reps" } ?: if (ex.cardio) "min" else "reps",
                    selected = !editLoad || ex.cardio,
                ) { editLoad = false }
                RoundIcon(BtIcons.Plus, "Aumentar", 30.dp) { bump(1) }
            }
            Spacer(Modifier.height(7.dp))
            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
                RoundIcon(BtIcons.Swap, "Trocar exercício", 38.dp, tint = Amarelo, onClick = onSwap)
                Box(
                    Modifier.drawBehind {
                        val p = burst.value
                        if (p <= 0f || p >= 1f) return@drawBehind
                        val r0 = size.minDimension / 2
                        // Anel que se abre e some.
                        drawCircle(
                            color = VerdeClaro.copy(alpha = (1f - p) * 0.9f),
                            radius = r0 + p * 46.dp.toPx(),
                            style = Stroke(width = (1f - p) * 5.dp.toPx() + 1f),
                        )
                        // Faíscas verde e amarelo.
                        for (i in 0 until 10) {
                            val a = (i / 10f) * 2f * PI.toFloat() - PI.toFloat() / 2
                            val d = r0 + 6.dp.toPx() + p * 52.dp.toPx()
                            drawCircle(
                                color = (if (i % 2 == 0) Amarelo else VerdeClaro).copy(alpha = 1f - p),
                                radius = (1f - p) * 3.dp.toPx() + 0.5f,
                                center = center + Offset(cos(a) * d, sin(a) * d),
                            )
                        }
                    },
                ) {
                    val press by animateFloatAsState(
                        if (sending && !calm) 0.88f else 1f,
                        spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessMedium),
                        label = "aperto",
                    )
                    Button(onClick = ::done, modifier = Modifier.size(54.dp).scale(press)) {
                        Icon(BtIcons.Check, contentDescription = "Série feita", modifier = Modifier.size(30.dp))
                    }
                }
                RoundIcon(BtIcons.Skip, "Pular", 38.dp, onClick = onSkip)
            }
            Spacer(Modifier.height(4.dp))
            CompactButton(onClick = onMenu, colors = ButtonDefaults.secondaryButtonColors()) {
                Icon(BtIcons.More, contentDescription = "Mais opções", modifier = Modifier.size(18.dp))
            }
        }
    }
}

/** Progresso do treino inteiro na borda da tela (aberto embaixo, onde fica o botão de opções). */
@Composable
private fun WorkoutArc(done: Int, total: Int) {
    val calm = LocalCalm.current
    val target = if (total > 0) done.toFloat() / total else 0f
    val progress by animateFloatAsState(target, if (calm) snap() else tween(700), label = "progresso")
    CircularProgressIndicator(
        progress = progress,
        modifier = Modifier.fillMaxSize().padding(2.dp),
        startAngle = 125f,
        endAngle = 55f,
        indicatorColor = Verde,
        trackColor = Trilho,
        strokeWidth = 4.dp,
    )
}

/** Uma bolinha por série: feita (verde), pulada (vazada), atual (amarela, pulsando), a fazer (apagada). */
@Composable
private fun SetDots(sets: List<WSet>, current: Int) {
    val calm = LocalCalm.current
    val pulse = if (calm) 1f else {
        val t = rememberInfiniteTransition(label = "série atual")
        t.animateFloat(1f, 1.4f, infiniteRepeatable(tween(700), RepeatMode.Reverse), label = "pulso").value
    }
    Row(horizontalArrangement = Arrangement.spacedBy(3.dp), verticalAlignment = Alignment.CenterVertically) {
        sets.take(10).forEachIndexed { i, s ->
            val isCurrent = i == current && s.done == null
            val color by animateColorAsState(
                when {
                    s.done == true -> VerdeClaro
                    isCurrent -> Amarelo
                    else -> Contorno
                },
                tween(300),
                label = "bolinha",
            )
            val base = Modifier.size(6.dp).scale(if (isCurrent) pulse else 1f)
            Box(
                if (s.done == false) base.border(1.dp, Cinza, CircleShape) else base.background(color, CircleShape),
            )
        }
    }
}

@Composable
private fun RoundIcon(icon: ImageVector, label: String, size: Dp, tint: Color = Color.White, onClick: () -> Unit) {
    Button(onClick = onClick, colors = ButtonDefaults.secondaryButtonColors(), modifier = Modifier.size(size)) {
        Icon(icon, contentDescription = label, tint = tint, modifier = Modifier.size(size * 0.5f))
    }
}

@Composable
private fun ValueBox(value: Double, text: String, unit: String, selected: Boolean, onClick: () -> Unit) {
    val calm = LocalCalm.current
    val border by animateColorAsState(if (selected) Verde else Contorno, tween(200), label = "borda")
    val fill by animateColorAsState(if (selected) Verde.copy(alpha = 0.2f) else Color.Transparent, tween(200), label = "fundo")
    Column(
        Modifier
            .width(56.dp)
            .border(BorderStroke(2.dp, border), RoundedCornerShape(14.dp))
            .background(fill, RoundedCornerShape(14.dp))
            .clickable(onClick = onClick)
            .padding(vertical = 3.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        // O número rola para cima quando sobe e para baixo quando desce.
        AnimatedContent(
            targetState = value to text,
            transitionSpec = {
                if (calm) fadeIn(snap()) togetherWith fadeOut(snap())
                else {
                    val up = targetState.first >= initialState.first
                    (slideInVertically(tween(150)) { if (up) it else -it } + fadeIn(tween(150))) togetherWith
                        (slideOutVertically(tween(150)) { if (up) -it else it } + fadeOut(tween(100)))
                }
            },
            label = "valor",
        ) { (_, t) ->
            Text(t, fontSize = 21.sp, fontWeight = FontWeight.Bold, maxLines = 1)
        }
        Text(unit, fontSize = 10.sp, color = Cinza, maxLines = 1)
    }
}

// ── Descanso ──────────────────────────────────────────────────────
@Composable
private fun RestScreen(w: Workout, active: Boolean, onAdd: () -> Unit, onEnd: (vibrated: Boolean) -> Unit) {
    val calm = LocalCalm.current
    var now by remember { mutableLongStateOf(System.currentTimeMillis()) }
    // Duração total para o anel: o que faltava quando o descanso começou (ou ganhou +15 s).
    val total = remember(w.restEndsAt) { max(1000L, w.restEndsAt - System.currentTimeMillis()) }
    LaunchedEffect(w.restEndsAt, active) {
        if (!active || w.restEndsAt == 0L) return@LaunchedEffect
        while (true) {
            now = System.currentTimeMillis()
            if (now >= w.restEndsAt) {
                onEnd(true)
                return@LaunchedEffect
            }
            delay(100)
        }
    }
    val left = max(0L, w.restEndsAt - now)
    val secs = ((left + 999) / 1000).toInt()
    val next = w.current
    // Anel entra cheio e vai esvaziando; nos últimos 5 s passa do amarelo para o verde.
    val appear = remember { Animatable(if (calm) 1f else 0f) }
    LaunchedEffect(Unit) { appear.animateTo(1f, tween(500)) }
    val ring = lerp(Verde, Amarelo, (left / 5000f).coerceIn(0f, 1f))
    // Contagem final: cada segundo dá um pulinho.
    val tick = remember { Animatable(1f) }
    LaunchedEffect(secs) {
        if (!calm && secs in 1..3) {
            tick.snapTo(1.18f)
            tick.animateTo(1f, spring(dampingRatio = Spring.DampingRatioMediumBouncy))
        }
    }
    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        CircularProgressIndicator(
            progress = (left.toFloat() / max(total, left).toFloat()).coerceIn(0f, 1f) * appear.value,
            modifier = Modifier.fillMaxSize().padding(4.dp),
            strokeWidth = 6.dp,
            indicatorColor = ring,
            trackColor = Trilho,
        )
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text("Descanso", fontSize = 12.sp, color = Cinza)
            Text(
                "%d:%02d".format(secs / 60, secs % 60),
                fontSize = 40.sp,
                fontWeight = FontWeight.Bold,
                color = if (secs <= 3) ring else Color.White,
                modifier = Modifier.scale(tick.value),
            )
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
                Button(onClick = { onEnd(false) }, modifier = Modifier.size(42.dp)) {
                    Icon(BtIcons.Play, contentDescription = "Pular descanso", modifier = Modifier.size(22.dp))
                }
            }
        }
    }
}

// ── Trocar ────────────────────────────────────────────────────────
@Composable
private fun SwapScreen(w: Workout, onSwap: (WExercise) -> Unit, onGoTo: (Int) -> Unit) {
    val ex = w.current
    val orig = ex.original
    val options = orig.options.filter { it.equipmentId != ex.equipmentId }
    val others = w.exercises.indices.filter { it != w.exIdx && w.exercises[it].pendingSets > 0 }
    ScalingLazyColumn(Modifier.fillMaxSize()) {
        item { ListHeader { Text("Trocar exercício", fontWeight = FontWeight.Bold, color = Amarelo) } }
        if (ex.replaces != null) {
            item {
                Chip(
                    onClick = { onSwap(orig) },
                    label = { Text("Voltar ao da ficha") },
                    secondaryLabel = { Text(orig.name, maxLines = 1, overflow = TextOverflow.Ellipsis) },
                    icon = { Icon(BtIcons.Undo, contentDescription = null, modifier = Modifier.size(20.dp)) },
                    colors = ChipDefaults.primaryChipColors(),
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        }
        if (options.isNotEmpty()) {
            item { Text(if (orig.optionsFromPersonal) "Indicado pelo Personal" else "Mesmo músculo", fontSize = 12.sp, color = Cinza) }
            items(options) { o ->
                Chip(
                    onClick = { onSwap(o) },
                    label = { Text(o.name, maxLines = 2, overflow = TextOverflow.Ellipsis) },
                    secondaryLabel = { Text(setSummary(o)) },
                    icon = { Icon(BtIcons.Swap, contentDescription = null, tint = Amarelo, modifier = Modifier.size(20.dp)) },
                    colors = ChipDefaults.secondaryChipColors(),
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        }
        if (others.isNotEmpty()) {
            item { Text("Fazer outro agora", fontSize = 12.sp, color = Cinza, modifier = Modifier.padding(top = 4.dp)) }
            items(others) { i ->
                val e = w.exercises[i]
                Chip(
                    onClick = { onGoTo(i) },
                    label = { Text(e.name, maxLines = 2, overflow = TextOverflow.Ellipsis) },
                    secondaryLabel = { Text("${i + 1}º · faltam ${e.pendingSets} séries") },
                    colors = ChipDefaults.secondaryChipColors(),
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        }
        if (options.isEmpty() && others.isEmpty() && ex.replaces == null) {
            item { Text("Esta ficha não tem outro exercício para trocar.", fontSize = 13.sp, textAlign = TextAlign.Center) }
        }
    }
}

/** "40 kg × 10" ou "20 min": por onde a primeira série começa. */
private fun setSummary(e: WExercise): String {
    val s = e.sets.firstOrNull() ?: return "${e.sets.size} séries"
    return if (e.cardio) "${s.reps} min" else if (s.load > 0) "${fmtLoad(s.load)} kg × ${s.reps}" else "${s.reps} reps"
}

// ── Pular ─────────────────────────────────────────────────────────
@Composable
private fun SkipScreen(w: Workout, onSkipExercise: () -> Unit, onSkipSet: () -> Unit, onBack: () -> Unit) {
    val ex = w.current
    ScalingLazyColumn(Modifier.fillMaxSize()) {
        item { ListHeader { Text("Pular", fontWeight = FontWeight.Bold) } }
        item {
            Chip(
                onClick = onSkipExercise,
                label = { Text("Pular exercício") },
                secondaryLabel = { Text(if (ex.pendingSets == 1) "1 série fica de fora" else "${ex.pendingSets} séries ficam de fora") },
                icon = { Icon(BtIcons.Skip, contentDescription = null, modifier = Modifier.size(20.dp)) },
                colors = ChipDefaults.primaryChipColors(),
                modifier = Modifier.fillMaxWidth(),
            )
        }
        if (ex.pendingSets > 1) {
            item {
                Chip(
                    onClick = onSkipSet,
                    label = { Text("Só esta série") },
                    secondaryLabel = { Text("Série ${w.setIdx + 1} de ${ex.sets.size}") },
                    colors = ChipDefaults.secondaryChipColors(),
                    modifier = Modifier.fillMaxWidth(),
                )
            }
        }
        item { CompactChip(onClick = onBack, label = { Text("Voltar") }, colors = ChipDefaults.childChipColors()) }
    }
}

// ── Mais opções ───────────────────────────────────────────────────
@Composable
private fun MenuScreen(w: Workout, onBack: () -> Unit, onGoTo: (Int) -> Unit, onFinish: () -> Unit, onDiscard: () -> Unit) {
    var confirmDiscard by remember { mutableStateOf(false) }
    ScalingLazyColumn(Modifier.fillMaxSize()) {
        item { ListHeader { Text(w.planName, maxLines = 2, textAlign = TextAlign.Center) } }
        item { Chip(onClick = onBack, label = { Text("Voltar à série") }, colors = ChipDefaults.primaryChipColors(), modifier = Modifier.fillMaxWidth()) }
        item {
            Chip(
                onClick = onFinish,
                label = { Text("Terminar treino") },
                secondaryLabel = { Text("${w.doneSets} de ${w.totalSets} séries") },
                icon = { Icon(BtIcons.Flag, contentDescription = null, modifier = Modifier.size(20.dp)) },
                colors = ChipDefaults.secondaryChipColors(),
                modifier = Modifier.fillMaxWidth(),
            )
        }
        item { ListHeader { Text("Exercícios", fontSize = 12.sp) } }
        items(w.exercises.size) { i ->
            val e = w.exercises[i]
            val marked = e.sets.count { it.done != null }
            Chip(
                onClick = { onGoTo(i) },
                label = { Text(e.name, maxLines = 2, overflow = TextOverflow.Ellipsis) },
                secondaryLabel = { Text(if (marked == e.sets.size) "Concluído" else "$marked/${e.sets.size} séries") },
                icon = if (marked == e.sets.size) ({ Icon(BtIcons.Check, contentDescription = null, tint = VerdeClaro, modifier = Modifier.size(20.dp)) }) else null,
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
    val calm = LocalCalm.current
    val view = LocalView.current
    val left = w.totalSets - w.exercises.sumOf { e -> e.sets.count { it.done != null } }
    val complete = left == 0 && w.doneSets > 0
    // Chegada: o anel enche até o que foi feito, o número conta e, se fechou tudo, solta confete.
    val fill = remember { Animatable(if (calm) 1f else 0f) }
    LaunchedEffect(Unit) {
        if (complete) view.performHapticFeedback(HapticFeedbackConstants.CONFIRM)
        fill.animateTo(1f, tween(900))
    }
    val ratio = if (w.totalSets > 0) w.doneSets.toFloat() / w.totalSets else 0f
    Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
        CircularProgressIndicator(
            progress = ratio * fill.value,
            modifier = Modifier.fillMaxSize().padding(4.dp),
            strokeWidth = 6.dp,
            indicatorColor = Verde,
            trackColor = Trilho,
        )
        if (complete && !calm) Confetti()
        Column(horizontalAlignment = Alignment.CenterHorizontally, modifier = Modifier.padding(horizontal = 20.dp)) {
            Icon(BtIcons.Flag, contentDescription = null, tint = Amarelo, modifier = Modifier.size(22.dp))
            Text(if (complete) "Treino fechado!" else "Fim do treino", fontWeight = FontWeight.Bold)
            Row(verticalAlignment = Alignment.Bottom) {
                Text("${(w.doneSets * fill.value).toInt()}", fontSize = 30.sp, fontWeight = FontWeight.Bold, color = VerdeClaro)
                Text(" séries", fontSize = 13.sp, color = Cinza, modifier = Modifier.padding(bottom = 5.dp))
            }
            if (left > 0) Text("$left sem marcar", fontSize = 11.sp, color = Cinza)
            Spacer(Modifier.height(6.dp))
            if (busy) CircularProgressIndicator(modifier = Modifier.size(32.dp))
            else {
                Chip(onClick = onSave, label = { Text("Salvar treino") }, colors = ChipDefaults.primaryChipColors(), enabled = w.doneSets > 0)
                if (left > 0) {
                    Spacer(Modifier.height(4.dp))
                    CompactChip(onClick = onContinue, label = { Text("Continuar") }, colors = ChipDefaults.secondaryChipColors())
                }
            }
        }
    }
}

/** Confete verde e amarelo que estoura do centro e cai, uma vez só. */
@Composable
private fun Confetti() {
    val t = remember { Animatable(0f) }
    LaunchedEffect(Unit) { t.animateTo(1f, tween(1600, easing = LinearEasing)) }
    val pieces = remember {
        val rnd = java.util.Random(7)
        List(26) {
            Triple(rnd.nextFloat() * 2f * PI.toFloat(), 0.45f + rnd.nextFloat() * 0.55f, it % 3)
        }
    }
    Canvas(Modifier.fillMaxSize()) {
        val p = t.value
        if (p >= 1f) return@Canvas
        val reach = size.minDimension * 0.48f
        pieces.forEach { (angle, speed, kind) ->
            val travel = reach * speed * (1f - (1f - p) * (1f - p))
            val fall = p * p * reach * 0.35f
            val c = when (kind) {
                0 -> Amarelo
                1 -> VerdeClaro
                else -> Color.White
            }.copy(alpha = (1f - p).coerceIn(0f, 1f))
            drawCircle(c, radius = 2.5.dp.toPx(), center = center + Offset(cos(angle) * travel, sin(angle) * travel + fall))
        }
    }
}

@Composable
private fun MessageScreen(title: String, text: String, ok: Boolean, onOk: () -> Unit) {
    Centered {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Icon(
                if (ok) BtIcons.Check else BtIcons.Undo,
                contentDescription = null,
                tint = if (ok) VerdeClaro else Vermelho,
                modifier = Modifier.size(26.dp),
            )
            Text(title, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center)
            Spacer(Modifier.height(4.dp))
            Text(text, fontSize = 13.sp, textAlign = TextAlign.Center, color = Cinza)
            Spacer(Modifier.height(8.dp))
            Chip(onClick = onOk, label = { Text("Ok") }, colors = ChipDefaults.primaryChipColors())
        }
    }
}
