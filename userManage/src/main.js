import Vue from 'vue'
import App from './App.vue'
import router from './router'
import './assets/styles.css'
import pinyin from 'pinyin-pro';


Vue.config.productionTip = false

new Vue({
  router,
  render: h => h(App)
}).$mount('#app')
