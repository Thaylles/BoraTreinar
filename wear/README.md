# BoraTreinar no relógio (Wear OS)

App nativo (Kotlin + Compose for Wear OS) para Galaxy Watch 4+ e outros relógios com Wear OS 3+.

- **Conectar:** o relógio mostra um código de 6 números; a pessoa digita em Perfil → Relógio (app ou site).
  O servidor (`src/lib/watch-server.ts`) cria uma sessão própria do relógio; ele renova sozinho no login do Supabase.
- **Treinar:** fichas ativas (a sugerida primeiro) → série a série com carga e repetições da última vez,
  coroa/bisel ajusta o valor selecionado (2,5 kg em máquina, 1 kg em peso livre), ✓ marca a série,
  descanso com vibração no fim. O treino fica salvo no relógio a cada toque.
- **Salvar:** `POST /api/relogio/treino` (o mesmo `save_workout_session` do site/app). Sem internet, fica
  guardado no relógio e sobe na próxima vez que abrir as fichas.

Rotas do site: `src/app/api/relogio/{parear,fichas,ficha,treino}`.

## Compilar

```bash
cd wear
echo "sdk.dir=/caminho/do/android-sdk" > local.properties
./gradlew assembleRelease   # com BT_KEYSTORE/BT_KEYSTORE_PASSWORD para assinar com a chave do app
```

O fluxo "App Android (APK)" do GitHub Actions compila o relógio junto e publica
`BoraTreinar-relogio-<versão>-<n>.apk` na Release (link fixo: `/api/app/baixar-relogio`).

## Ver as telas sem relógio

`./gradlew :app:testDebugUnitTest` desenha as telas do treino no tamanho do Galaxy Watch4
(40 mm e 44 mm) com Robolectric e salva as imagens em `app/build/telas/`.
