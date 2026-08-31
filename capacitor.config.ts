const config = {
  appId: "app.residualstream.lab",
  appName: "残差流",
  webDir: "dist",
  backgroundColor: "#1a1824",
  ios: {
    contentInset: "never",
    scheme: "ResidualStream",
  },
  plugins: {
    SplashScreen: {
      launchAutoHide: true,
      backgroundColor: "#1a1824",
      showSpinner: false,
    },
    StatusBar: {
      style: "LIGHT",
      backgroundColor: "#1a1824",
    },
    Keyboard: {
      resize: "body",
    },
  },
};

export default config;
