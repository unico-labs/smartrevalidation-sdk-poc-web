import {
  UnicoCheckBuilder,
  UnicoConfig,
  UnicoThemeBuilder,
  SDKEnvironmentTypes,
} from 'unico-webframe';

const environments: Record<string, unknown> = {
  DEV: SDKEnvironmentTypes.DEV,
  UAT: SDKEnvironmentTypes.UAT,
  PROD: SDKEnvironmentTypes.PROD,
};

export const credentials = {
  sdkKey: import.meta.env.VITE_SDK_KEY ?? '',
  hostname: import.meta.env.VITE_SDK_HOSTNAME || window.location.hostname,
  silentAuthApiKey: import.meta.env.VITE_SILENT_AUTH_API_KEY ?? '',
  selfieApiKey: import.meta.env.VITE_SELFIE_API_KEY ?? '',
};

export const unicoConfig = new UnicoConfig()
  .setHostname(credentials.hostname)
  .setHostKey(credentials.sdkKey);

const theme = new UnicoThemeBuilder()
  .setColorSilhouetteSuccess('#0384fc')
  .setColorSilhouetteError('#D50000')
  .setColorSilhouetteNeutral('#fcfcfc')
  .setBackgroundColor('#f3f8fb')
  .setColorText('#0384fc')
  .setBackgroundColorComponents('#0384fc')
  .setColorTextComponents('#f3f8fb')
  .setBackgroundColorButtons('#0384fc')
  .setColorTextButtons('#f3f8fb')
  .setBackgroundColorBoxMessage('#ffffff')
  .setColorTextBoxMessage('#333333')
  .build();

// Instância única: o equivalente web do UnicoSDK.initializeSDK do AppDelegate (iOS).
export const unicoCamera = new UnicoCheckBuilder()
  .setModelsPath('/models')
  .setEnvironment(
    environments[(import.meta.env.VITE_SDK_ENVIRONMENT || 'UAT').toUpperCase()] ??
      SDKEnvironmentTypes.UAT,
  )
  .setTheme(theme)
  .build();
