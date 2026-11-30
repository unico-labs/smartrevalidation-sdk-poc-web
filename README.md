<p align="center">
  <a href="https://unico.io">
    <img width="350" src="https://unico.io/wp-content/uploads/2024/05/idcloud-horizontal-color.svg">
  </a>
</p>

<h1 align="center">Smart Revalidation (SilentAuth) — SDK Web POC (React)</h1>

<div align="center">

### POC de teste ponta a ponta da autenticação silenciosa de device (SilentAuth) via SDK Web, com fallback de selfie

![REACT](https://img.shields.io/badge/React-grey?logo=react)
</div>

---

## 🎯 O que esta POC faz

1. O app chama `unicoCamera.initializeSDK(config)` ao abrir a página e, no botão **Testar SilentAuth**, `unicoCamera.startSilentValidation(externalUserId)`. A SDK coleta os dados do device **em background** — sem abrir a câmera nem exigir captura do usuário.
2. Em caso de sucesso, o app chama `POST /processes/v1` (apiKey do **SilentAuth**) usando o **mesmo `externalUserId`**, junto com os dados do `subject` (documento/nome).
3. O app lê `silentAuth.result` da resposta:

| Resultado | O que acontece |
| --- | --- |
| `yes` | Fim do fluxo — pop-up "Device validado" com o ID do processo |
| `inconclusive` | Fim do fluxo — pop-up "Validação inconclusiva" com o ID do processo |
| `no` | **Fallback de biometria:** abre a câmera de selfie e, na captura, cria um novo processo (apiKey de **selfie**) enviando o `encrypted` como `imageBase64`. O pop-up final mostra o `unicoId.result` (`yes`/`no`/`inconclusive`) e o ID desse processo |

O botão **"Criar processo com Selfie"** roda só a captura de selfie + criação do processo, de forma independente do SilentAuth. Os logs de cada etapa aparecem no painel da tela.

> ⚠️ O `externalUserId` usado na validação e no `POST /processes/v1` precisa ser **idêntico, char a char**. Qualquer diferença faz a busca falhar silenciosamente (retorno inconclusivo, sem erro).
>
> ⚠️ **Host da página**: a SDK Web valida o host **real** da página contra os hosts registrados na SDK Key e exige contexto seguro — em HTTP puro, só `localhost` funciona; qualquer outro host exige **HTTPS**.

---

## 💻 Compatibilidade

- **Node:** 18 ou superior
- **React:** 18 · **Vite:** 5
- **SDK:** `unico-webframe` 3.28.2 (`startSilentValidation` está disponível a partir da 3.28.0)

---

## ⚙️ Configuração antes de rodar

Este repositório **não contém nenhuma credencial real**. Copie `.env.local.example` para `.env.local` (ignorado pelo git) e preencha:

| Variável | O que é |
| --- | --- |
| `VITE_SDK_KEY` | Sua **SDK Key Web**, com a capability SilentAuth habilitada e o host da página registrado |
| `VITE_SDK_HOSTNAME` | Opcional — hostname registrado na SDK Key. Padrão: `window.location.hostname` |
| `VITE_SDK_ENVIRONMENT` | Opcional — `DEV`, `UAT` ou `PROD`. Padrão `UAT` |
| `VITE_SILENT_AUTH_API_KEY` | **API Key** com a capability SilentAuth habilitada |
| `VITE_SELFIE_API_KEY` | **API Key** usada na criação do processo com selfie |
| `VITE_API_TARGET` | Opcional — alvo do proxy `/api`. Padrão `https://api.id.uat.unico.app` |

O **access token (Bearer)** não é hardcoded — cole-o no campo "Bearer token" da tela, já que costuma ter validade curta.

Em uma integração real o `POST /processes/v1` é feito pelo backend do cliente; nesta POC o proxy de dev do Vite (`/api`) faz esse papel e evita CORS.

---

## 📦 Instalação e execução

```bash
npm install
npm run dev
```

Para a captura de selfie (fallback), os modelos da SDK ficam em `public/models`.

---

## 🤔 Dúvidas

Para dúvidas de integração, consulte a [documentação oficial](https://developer.unico.io/) ou abra um chamado na plataforma de Suporte da Unico.
