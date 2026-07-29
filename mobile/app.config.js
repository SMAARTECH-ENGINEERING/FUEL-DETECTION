module.exports = {
  expo: {
    name: 'Fuel Theft Detection',
    slug: 'fuel-theft-detection',
    scheme: 'fueltheftdetection',
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'automatic',
    ios: {
      supportsTablet: true,
      bundleIdentifier: 'com.sepl.fueltheftdetection',
      config: {
        // react-native-maps uses Apple Maps by default on iOS — no API key
        // needed there. Nothing to configure for this platform.
      },
    },
    android: {
      package: 'com.sepl.fueltheftdetection',
      adaptiveIcon: {
        backgroundColor: '#E6F4FE',
        foregroundImage: './assets/android-icon-foreground.png',
        backgroundImage: './assets/android-icon-background.png',
        monochromeImage: './assets/android-icon-monochrome.png',
      },
      config: {
        googleMaps: {
          // react-native-maps has no non-Google option on Android — without
          // a real key here, maps render as a blank/grey surface (not a
          // crash). See README "Known items" for where to get one.
          apiKey: process.env.EXPO_PUBLIC_ANDROID_MAPS_API_KEY || undefined,
        },
      },
    },
    web: {
      favicon: './assets/favicon.png',
    },
    plugins: [
      'expo-secure-store',
      'expo-sharing',
      'expo-font',
      '@react-native-community/datetimepicker',
      [
        'expo-image-picker',
        {
          photosPermission: 'Allow the app to access your photos to attach a vehicle photo.',
          cameraPermission: 'Allow the app to use the camera to take a vehicle photo.',
        },
      ],
      [
        'expo-notifications',
        {
          // Local-only notifications (see README) — default icon/sound/color
          // are fine since there's no push-specific branding requirement.
        },
      ],
    ],
  },
};
