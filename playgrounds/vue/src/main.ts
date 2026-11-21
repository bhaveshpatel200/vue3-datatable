import { createApp } from 'vue';
import type { Component } from 'vue';
import '@bhplugin/vue3-datatable/style.css';
import App from './App.vue';

// ESLint reads this file with plain TypeScript, which can't see into .vue files; vue-tsc checks them.
createApp(App as Component).mount('#app');
