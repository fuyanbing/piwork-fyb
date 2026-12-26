import { createApp } from "vue";
import { createPinia } from "pinia";
import "@fontsource-variable/geist/index.css";
import "@fontsource-variable/geist-mono/index.css";
import "./theme.css";
import "element-plus/es/components/dialog/style/css";
import "element-plus/es/components/drawer/style/css";
import "element-plus/es/components/overlay/style/css";
import "element-plus/es/components/message/style/css";
import "element-plus/es/components/message-box/style/css";
import "element-plus/es/components/popover/style/css";
import "element-plus/es/components/switch/style/css";
import "element-plus/theme-chalk/dark/css-vars.css";
import "./styles.css";
import App from "./App.vue";
import { router } from "./router";
import { ElMessage } from "element-plus";
import { t } from "./i18n";
const app = createApp(App);
app.use(createPinia());
app.use(router);
app.config.errorHandler = (err) =>
  ElMessage.error(
    err instanceof Error ? err.message : t("chat.failedExecuteAction"),
  );
app.mount("#app");
