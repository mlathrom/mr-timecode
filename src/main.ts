import { createApp } from 'vue';
import App from './App.vue';
import { APP_NAME } from './config';
import { hydrate, startAutosave } from './store/persistence';
import './styles.css';

document.title = APP_NAME;

hydrate();
startAutosave();

createApp(App).mount('#app');
