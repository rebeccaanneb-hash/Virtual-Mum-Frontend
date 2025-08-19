import { createApp } from "vue";
import App from "./App.vue";

const app = createApp(App);

// 👇 Tell Vue that <model-viewer> is a native custom element
app.config.compilerOptions.isCustomElement = (tag) => tag === "model-viewer";

app.mount("#app");